import { describe, expect, it } from "vitest";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { localDate } from "../../../src/core/local-date.js";
import { localDateTime } from "../../../src/core/local-date-time.js";
import { localTime } from "../../../src/core/local-time.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  findTeamAvailableSlots,
  getAvailableSlots,
} from "../../../src/operations/booking-slots.js";
import {
  expandIcsEvents,
  generateICS,
  icsToBusyIntervals,
  parseICS,
} from "../../../src/operations/icalendar.js";

describe("Multi-Resource Team Booking & RFC 5545 ICS Free-Busy Engine", () => {
  describe("findTeamAvailableSlots", () => {
    it("computes collective ('all') overlap across independent timezones, shifts, and busy blocks", () => {
      // 2026-06-15 (Monday):
      // Bangkok (+07): 09:00-18:00 ICT = 02:00-11:00 UTC
      // London (+01 BST): 09:00-17:00 BST = 08:00-16:00 UTC
      // Natural overlap = 08:00-11:00 UTC (15:00-18:00 ICT)
      const slots = findTeamAvailableSlots({
        start: "2026-06-15",
        end: "2026-06-15",
        durationMinutes: 60,
        mode: "all",
        displayTimeZone: "Asia/Bangkok",
        now: "2026-06-15T00:00:00Z",
        resources: [
          {
            id: "bkk-lead",
            schedule: {
              timeZone: "Asia/Bangkok",
              country: "TH",
              shifts: [{ start: "09:00", end: "18:00" }],
            },
          },
          {
            id: "ldn-architect",
            schedule: {
              timeZone: "Europe/London",
              country: "GB",
              shifts: [{ start: "09:00", end: "17:00" }],
            },
            // Busy 09:00-10:00 UTC (= 16:00-17:00 ICT)
            busy: [
              {
                start: "2026-06-15T09:00:00Z",
                end: "2026-06-15T10:00:00Z",
              },
            ],
          },
        ],
      });

      expect(slots.map((s) => `${s.startTime}-${s.endTime}`)).toEqual([
        "15:00-16:00",
        "17:00-18:00",
      ]);
      expect(slots[0]!.availableResourceIds).toEqual([
        "bkk-lead",
        "ldn-architect",
      ]);
    });

    it("returns empty array in 'all' mode when one resource has a holiday or no overlap exists", () => {
      // 2026-04-13 Songkran in TH -> bkk-lead closed -> 0 collective slots
      const closed = findTeamAvailableSlots({
        start: "2026-04-13",
        end: "2026-04-13",
        durationMinutes: 60,
        mode: "all",
        now: "2026-04-13T00:00:00Z",
        resources: [
          { id: "th", schedule: { timeZone: "Asia/Bangkok", country: "TH" } },
          { id: "us", schedule: { timeZone: "UTC", country: "US" } },
        ],
      });
      expect(closed).toEqual([]);
    });

    it("computes round-robin ('any') pooled slots listing exact availableResourceIds per slot", () => {
      const slots = findTeamAvailableSlots({
        start: "2026-06-15",
        end: "2026-06-15",
        durationMinutes: 60,
        mode: "any",
        displayTimeZone: "UTC",
        now: "2026-06-15T00:00:00Z",
        resources: [
          {
            id: "agent-a",
            schedule: {
              timeZone: "UTC",
              shifts: [{ start: "09:00", end: "11:00" }],
            },
            busy: [
              { start: "2026-06-15T09:00:00Z", end: "2026-06-15T10:00:00Z" },
            ],
          },
          {
            id: "agent-b",
            schedule: {
              timeZone: "UTC",
              shifts: [{ start: "09:00", end: "11:00" }],
            },
            bufferAfterMinutes: 0,
            bufferBeforeMinutes: 0,
          },
        ],
      });

      expect(slots).toHaveLength(2);
      expect(slots[0]!.startTime).toBe("09:00");
      expect(slots[0]!.availableResourceIds).toEqual(["agent-b"]);
      expect(slots[1]!.startTime).toBe("10:00");
      expect(slots[1]!.availableResourceIds).toEqual(["agent-a", "agent-b"]);
    });

    it("validates options and respects maxSlots / inverted windows", () => {
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          resources: [],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 0,
          resources: [{ id: "a", schedule: {} }],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          stepMinutes: 0,
          resources: [{ id: "a", schedule: {} }],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          minLeadMinutes: -5,
          resources: [{ id: "a", schedule: {} }],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          resources: [
            { id: "dup", schedule: {} },
            { id: "dup", schedule: {} },
          ],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          resources: [{ id: "  ", schedule: {} }],
        }),
      ).toThrow(ChroneraError);
      expect(() =>
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          resources: [{ id: "a", schedule: {}, bufferBeforeMinutes: -1 }],
        }),
      ).toThrow(ChroneraError);

      // Inverted window or maxSlots=0 -> []
      expect(
        findTeamAvailableSlots({
          start: "2026-06-16",
          end: "2026-06-15",
          durationMinutes: 30,
          resources: [{ id: "a", schedule: {} }],
        }),
      ).toEqual([]);
      expect(
        findTeamAvailableSlots({
          start: "2026-06-15",
          end: "2026-06-15",
          durationMinutes: 30,
          now: "2026-06-20T00:00:00Z",
          resources: [{ id: "a", schedule: {} }],
        }),
      ).toEqual([]);
    });
  });

  describe("RFC 5545 ICS EXDATE, VALARM, TRANSP, TZID & Recurrence Expansion", () => {
    it("round-trips EXDATE, VALARM (without clobbering VEVENT DESCRIPTION), TRANSP, and TZID", () => {
      const start = instantFromEpochMilliseconds(
        Date.UTC(2026, 5, 15, 2, 0, 0), // 09:00 Asia/Bangkok
      );
      const end = instantFromEpochMilliseconds(
        Date.UTC(2026, 5, 15, 3, 0, 0), // 10:00 Asia/Bangkok
      );
      const skipped = instantFromEpochMilliseconds(
        Date.UTC(2026, 5, 16, 2, 0, 0), // 09:00 Asia/Bangkok next day
      );

      const ics = generateICS({
        uid: "standup-1@chronera",
        title: "Daily Standup",
        description: "Core engineering sync.",
        start,
        end,
        timeZone: "Asia/Bangkok",
        transp: "OPAQUE",
        recurrence: { freq: "DAILY", count: 4 },
        exdates: [skipped],
        alarms: [
          {
            action: "DISPLAY",
            triggerMinutesBefore: 15,
            description:
              "Alarm description must not overwrite event description",
          },
        ],
      });

      expect(ics).toContain("TRANSP:OPAQUE\r\n");
      expect(ics).toContain("EXDATE;TZID=Asia/Bangkok:20260616T090000\r\n");
      expect(ics).toContain("BEGIN:VALARM\r\n");
      expect(ics).toContain("TRIGGER:-PT15M\r\n");

      const parsed = parseICS(ics);
      expect(parsed.events).toHaveLength(1);
      const ev = parsed.events[0]!;
      expect(ev.description).toBe("Core engineering sync.");
      expect(ev.timeZone).toBe("Asia/Bangkok");
      expect(ev.start.epochMilliseconds).toBe(start.epochMilliseconds);
      expect(ev.end?.epochMilliseconds).toBe(end.epochMilliseconds);
      expect(ev.transp).toBe("OPAQUE");
      expect(ev.exdates).toHaveLength(1);
      expect(ev.exdates![0]!.epochMilliseconds).toBe(skipped.epochMilliseconds);
      expect(ev.alarms).toHaveLength(1);
      expect(ev.alarms![0]!.trigger).toBe("-PT15M");

      expect(() =>
        generateICS({
          title: "Bad alarm",
          start,
          alarms: [{ triggerMinutesBefore: -5 }],
        }),
      ).toThrow(ChroneraError);
    });

    it("expands recurring ICS events honoring EXDATE, CANCELLED, TRANSPARENT and plugs directly into getAvailableSlots", () => {
      const ics = generateICS([
        {
          uid: "daily-standup",
          title: "Daily Standup",
          start: localDateTime(localDate(2026, 6, 15), localTime(9, 0, 0)),
          durationMinutes: 60,
          recurrence: "FREQ=DAILY;COUNT=3",
          // Exclude June 16 occurrence
          exdates: [localDateTime(localDate(2026, 6, 16), localTime(9, 0, 0))],
        },
        {
          uid: "free-reminder",
          title: "Reminder (Free)",
          start: localDateTime(localDate(2026, 6, 15), localTime(10, 0, 0)),
          durationMinutes: 60,
          transp: "TRANSPARENT",
        },
        {
          uid: "cancelled-event",
          title: "Cancelled Sync",
          start: localDateTime(localDate(2026, 6, 15), localTime(11, 0, 0)),
          durationMinutes: 60,
          status: "CANCELLED",
        },
      ]);

      // expandIcsEvents default includes transparent, excludes cancelled
      const allExpanded = expandIcsEvents(ics, {
        start: "2026-06-15",
        end: "2026-06-17",
      });
      // Daily standup (Jun 15 & Jun 17, Jun 16 excluded) + Free reminder = 3 occurrences
      expect(allExpanded).toHaveLength(3);

      // icsToBusyIntervals excludes BOTH cancelled and transparent -> only 2 busy blocks!
      const busy = icsToBusyIntervals(ics, {
        start: localDate(2026, 6, 15),
        end: localDate(2026, 6, 17),
      });
      expect(busy).toHaveLength(2);

      // Plug straight into getAvailableSlots for Jun 15-16 (09:00-11:00 UTC)
      const slots = getAvailableSlots({
        start: "2026-06-15",
        end: "2026-06-16",
        durationMinutes: 60,
        now: "2026-06-15T00:00:00Z",
        schedule: {
          timeZone: "UTC",
          shifts: [{ start: "09:00", end: "11:00" }],
        },
        busy,
      });

      // Jun 15: 09:00 blocked by standup, 10:00 FREE (transparent reminder ignored)
      // Jun 16: 09:00 FREE (EXDATE excluded standup), 10:00 FREE
      expect(
        slots.map((s) => `${s.date.day}:${s.startTime}-${s.endTime}`),
      ).toEqual(["15:10:00-11:00", "16:09:00-10:00", "16:10:00-11:00"]);

      // Also verify window boundary variants (Date, Instant, epoch ms, inverted)
      expect(
        expandIcsEvents(ics, {
          start: new Date(Date.UTC(2026, 5, 18)),
          end: new Date(Date.UTC(2026, 5, 15)),
        }),
      ).toEqual([]);
      expect(
        expandIcsEvents(ics, {
          start: Date.UTC(2026, 5, 15, 0, 0, 0),
          end: instantFromEpochMilliseconds(Date.UTC(2026, 5, 15, 23, 59, 59)),
          includeCancelled: true,
        }),
      ).toHaveLength(3);
    });

    it("keeps a weekly busy interval at the same New York time after spring-forward and honors EXDATE", () => {
      const ics = generateICS({
        uid: "staff-standup",
        title: "Staff standup",
        start: new Date("2026-03-01T14:00:00Z"),
        durationMinutes: 30,
        timeZone: "America/New_York",
        recurrence: { freq: "WEEKLY", count: 3 },
        exdates: [new Date("2026-03-08T13:00:00Z")],
      });

      const busy = icsToBusyIntervals(ics, {
        start: "2026-03-01",
        end: "2026-03-31",
      });

      expect(busy).toEqual([
        {
          start: instantFromEpochMilliseconds(Date.UTC(2026, 2, 1, 14)),
          end: instantFromEpochMilliseconds(Date.UTC(2026, 2, 1, 14, 30)),
        },
        {
          start: instantFromEpochMilliseconds(Date.UTC(2026, 2, 15, 13)),
          end: instantFromEpochMilliseconds(Date.UTC(2026, 2, 15, 13, 30)),
        },
      ]);
    });

    it("uses the local weekday after fall-back and checks UNTIL in UTC", () => {
      const ics = generateICS({
        uid: "saturday-shift",
        title: "Saturday shift",
        start: new Date("2026-10-25T03:30:00Z"), // Saturday 20:30 in Los Angeles
        durationMinutes: 30,
        timeZone: "America/Los_Angeles",
        recurrence: "FREQ=WEEKLY;BYDAY=SA;UNTIL=20261108T043000Z",
      });

      const occurrences = expandIcsEvents(parseICS(ics), {
        start: "2026-10-24",
        end: "2026-11-30",
      });

      expect(occurrences.map(({ start }) => start.epochMilliseconds)).toEqual([
        Date.UTC(2026, 9, 25, 3, 30),
        Date.UTC(2026, 10, 1, 3, 30),
        Date.UTC(2026, 10, 8, 4, 30),
      ]);
    });

    it.each([
      ["Europe/Paris", "2026-10-24T00:30:00Z", "2026-10-25T00:30:00Z"],
      ["Australia/Lord_Howe", "2026-04-03T14:45:00Z", "2026-04-04T14:45:00Z"],
    ])(
      "uses the first occurrence of a repeated local time in %s",
      (timeZone, first, fold) => {
        const foldMs = Date.parse(fold);
        const input = {
          uid: "early-shift",
          title: "Early shift",
          start: new Date(first),
          durationMinutes: 10,
          timeZone,
          recurrence: { freq: "DAILY", count: 3 } as const,
        };
        const window = {
          start: foldMs - 10 * 60_000,
          end: foldMs + 10 * 60_000,
        };

        const recurring = expandIcsEvents(generateICS(input), window);
        expect(recurring.map(({ start }) => start.epochMilliseconds)).toEqual([
          foldMs,
        ]);

        const excluded = parseICS(
          generateICS({ ...input, exdates: [new Date(fold)] }),
        );
        expect(excluded.events[0]?.exdates?.[0]?.epochMilliseconds).toBe(
          foldMs,
        );
        expect(expandIcsEvents(excluded, window)).toEqual([]);

        const explicit = parseICS(
          generateICS({
            ...input,
            start: new Date(fold),
            recurrence: undefined,
          }),
        );
        expect(explicit.events[0]?.start.epochMilliseconds).toBe(foldMs);
      },
    );

    it("skips a generated time in a spring gap without counting it toward COUNT", () => {
      const ics = generateICS({
        uid: "early-shift",
        title: "Early shift",
        start: new Date("2026-03-07T07:30:00Z"), // 02:30 in New York
        durationMinutes: 15,
        timeZone: "America/New_York",
        recurrence: { freq: "DAILY", count: 3 },
      });

      const occurrences = expandIcsEvents(ics, {
        start: "2026-03-07",
        end: "2026-03-12",
      });
      expect(occurrences.map(({ start }) => start.epochMilliseconds)).toEqual([
        Date.UTC(2026, 2, 7, 7, 30),
        Date.UTC(2026, 2, 9, 6, 30),
        Date.UTC(2026, 2, 10, 6, 30),
      ]);
    });

    it.each([false, true])(
      "preserves UTC and date-only recurrence (allDay = %s)",
      (allDay) => {
        const ics = generateICS({
          uid: "weekly-event",
          title: "Weekly event",
          start: new Date("2026-03-01T14:00:00Z"),
          allDay,
          recurrence: { freq: "WEEKLY", count: 3 },
        });

        const occurrences = expandIcsEvents(ics, {
          start: "2026-03-01",
          end: "2026-03-31",
        });

        const hour = allDay ? 0 : 14;
        expect(occurrences.map(({ start }) => start.epochMilliseconds)).toEqual(
          [
            Date.UTC(2026, 2, 1, hour),
            Date.UTC(2026, 2, 8, hour),
            Date.UTC(2026, 2, 15, hour),
          ],
        );
      },
    );

    it("resolves negative-offset fall-back fold (America/New_York 01:30) to earlier EDT instant for events and EXDATE", () => {
      // 2026-11-01 01:30 occurs twice in New York: 05:30Z (EDT -04:00) and 06:30Z (EST -05:00)
      const ics = generateICS({
        uid: "ny-fold",
        title: "Nightly Backup",
        start: new Date("2026-10-31T05:30:00Z"), // Oct 31 01:30 EDT
        durationMinutes: 15,
        timeZone: "America/New_York",
        recurrence: { freq: "DAILY", count: 3 },
      });

      const occurrences = expandIcsEvents(ics, {
        start: "2026-10-31",
        end: "2026-11-03",
      });
      expect(occurrences.map(({ start }) => start.epochMilliseconds)).toEqual([
        Date.UTC(2026, 9, 31, 5, 30), // Oct 31 01:30 EDT
        Date.UTC(2026, 10, 1, 5, 30), // Nov 1 01:30 EDT (first occurrence of fold)
        Date.UTC(2026, 10, 2, 6, 30), // Nov 2 01:30 EST
      ]);

      // EXDATE on the fold instant cleanly cancels Nov 1
      const withExdate = generateICS({
        uid: "ny-fold",
        title: "Nightly Backup",
        start: new Date("2026-10-31T05:30:00Z"),
        durationMinutes: 15,
        timeZone: "America/New_York",
        recurrence: { freq: "DAILY", count: 3 },
        exdates: [new Date("2026-11-01T05:30:00Z")],
      });
      expect(
        expandIcsEvents(withExdate, {
          start: "2026-10-31",
          end: "2026-11-03",
        }).map(({ start }) => start.epochMilliseconds),
      ).toEqual([Date.UTC(2026, 9, 31, 5, 30), Date.UTC(2026, 10, 2, 6, 30)]);
    });

    it("handles extreme UTC+14 Pacific/Kiritimati monthly & yearly cutoffs without clipping", () => {
      // 2026-04-01 02:00 +14:00 = 2026-03-31T12:00:00Z (civil month/day ahead of UTC window end!)
      const monthlyIcs = generateICS({
        uid: "kiritimati-monthly",
        title: "Line Islands Monthly",
        start: new Date("2026-02-28T12:00:00Z"), // 2026-03-01 02:00 +14:00
        durationMinutes: 30,
        timeZone: "Pacific/Kiritimati",
        recurrence: { freq: "MONTHLY", count: 2 },
      });
      expect(
        expandIcsEvents(monthlyIcs, {
          start: "2026-02-28",
          end: "2026-03-31",
        }).map(({ start }) => start.epochMilliseconds),
      ).toEqual([
        Date.UTC(2026, 1, 28, 12, 0),
        Date.UTC(2026, 2, 31, 12, 0), // 2026-04-01 02:00 +14:00 included inside Mar 31 UTC window
      ]);

      // Yearly: 2027-01-01 02:00 +14:00 = 2026-12-31T12:00:00Z
      const yearlyIcs = generateICS({
        uid: "kiritimati-yearly",
        title: "Line Islands Yearly",
        start: new Date("2025-12-31T12:00:00Z"), // 2026-01-01 02:00 +14:00
        durationMinutes: 30,
        timeZone: "Pacific/Kiritimati",
        recurrence: { freq: "YEARLY", count: 2 },
      });
      expect(
        expandIcsEvents(yearlyIcs, {
          start: "2025-12-31",
          end: "2026-12-31",
        }).map(({ start }) => start.epochMilliseconds),
      ).toEqual([Date.UTC(2025, 11, 31, 12, 0), Date.UTC(2026, 11, 31, 12, 0)]);
    });

    it("skips spring-forward gaps on MONTHLY and YEARLY rules without consuming COUNT", () => {
      // 8th of every month at 02:30 America/New_York: 2026-03-08 02:30 does not exist -> skipped!
      const monthly = generateICS({
        uid: "ny-monthly-gap",
        title: "Monthly 02:30 Job",
        start: new Date("2026-02-08T07:30:00Z"), // Feb 8 02:30 EST
        durationMinutes: 15,
        timeZone: "America/New_York",
        recurrence: { freq: "MONTHLY", count: 3 },
      });
      expect(
        expandIcsEvents(monthly, {
          start: "2026-02-01",
          end: "2026-06-01",
        }).map(({ start }) => start.epochMilliseconds),
      ).toEqual([
        Date.UTC(2026, 1, 8, 7, 30), // Feb 8 02:30 EST
        Date.UTC(2026, 3, 8, 6, 30), // Apr 8 02:30 EDT (Mar 8 skipped, not counted)
        Date.UTC(2026, 4, 8, 6, 30), // May 8 02:30 EDT
      ]);
    });
  });
});
