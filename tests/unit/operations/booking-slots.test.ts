import { describe, it, expect } from "vitest";
import {
  getAvailableSlots,
  mergeBusyIntervals,
} from "../../../src/scheduling/index.js";

describe("Booking & Appointment Availability Engine", () => {
  it("merges overlapping and adjacent busy intervals in O(N log N)", () => {
    const merged = mergeBusyIntervals([
      { start: "2026-10-26T10:00:00Z", end: "2026-10-26T11:00:00Z" },
      { start: "2026-10-26T10:30:00Z", end: "2026-10-26T12:00:00Z" },
      { start: "2026-10-26T12:00:00Z", end: "2026-10-26T12:30:00Z" },
      { start: "2026-10-26T15:00:00Z", end: "2026-10-26T16:00:00Z" },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0]!.endMs - merged[0]!.startMs).toBe(150 * 60_000);
    expect(mergeBusyIntervals([])).toEqual([]);
  });

  it("generates bookable slots excluding Thai holidays, lunch breaks, busy meetings, and buffers", () => {
    // 2026-10-23 is Friday Chulalongkorn Day (TH holiday -> skipped)
    // 2026-10-24-25 is Sat-Sun -> skipped
    // 2026-10-26 is Monday -> morning 09:00-12:00 + afternoon 13:00-17:00
    const slots = getAvailableSlots({
      start: "2026-10-23",
      end: "2026-10-26",
      durationMinutes: 60,
      stepMinutes: 60,
      bufferBeforeMinutes: 15,
      bufferAfterMinutes: 15,
      now: "2026-10-23T00:00:00+07:00",
      schedule: {
        timeZone: "Asia/Bangkok",
        country: "TH",
        shifts: [
          { start: "09:00", end: "12:00" },
          { start: "13:00", end: "17:00" },
        ],
      },
      busy: [
        // Booked 10:00-11:00 Bangkok (+07:00 = 03:00-04:00Z)
        {
          start: "2026-10-26T10:00:00+07:00",
          end: "2026-10-26T11:00:00+07:00",
        },
      ],
    });

    // Oct 23-25 excluded; on Oct 26:
    // Morning 09:00-12:00 -> 09:00 collides with 15m prep before 10:00 busy; 11:00 collides with 15m cleanup after 11:00
    // Afternoon 13:00-17:00 -> 13:00, 14:00, 15:00, 16:00 open!
    expect(slots.every((s) => s.date.day === 26)).toBe(true);
    expect(slots.map((s) => s.startTime)).toEqual([
      "13:00",
      "14:00",
      "15:00",
      "16:00",
    ]);
  });

  it("enforces minLeadMinutes and maxSlots cap and rejects invalid inputs", () => {
    const slots = getAvailableSlots({
      start: "2026-10-26",
      end: "2026-10-26",
      durationMinutes: 30,
      minLeadMinutes: 120,
      maxSlots: 3,
      now: new Date("2026-10-26T09:00:00Z"),
      schedule: { timeZone: "UTC" },
    });
    expect(slots).toHaveLength(3);
    expect(slots[0]!.startTime).toBe("11:00");

    expect(
      getAvailableSlots({
        start: "2026-10-28",
        end: "2026-10-26",
        durationMinutes: 30,
        schedule: {},
      }),
    ).toEqual([]);

    expect(() =>
      getAvailableSlots({
        start: "2026-10-26",
        end: "2026-10-27",
        durationMinutes: 0,
        schedule: {},
      }),
    ).toThrow();
    expect(() =>
      getAvailableSlots({
        start: "2026-10-26",
        end: "2026-10-27",
        durationMinutes: 30,
        stepMinutes: -5,
        schedule: {},
      }),
    ).toThrow();
    expect(() =>
      getAvailableSlots({
        start: "2026-10-26",
        end: "2026-10-27",
        durationMinutes: 30,
        bufferBeforeMinutes: -1,
        schedule: {},
      }),
    ).toThrow();

    // Additional Date, Instant, LocalDate, maxSlots: 0, and invalid input branches
    expect(
      getAvailableSlots({
        start: new Date("2026-10-26T00:00:00Z"),
        end: { kind: "local-date", year: 2026, month: 10, day: 26 },
        durationMinutes: 60,
        maxSlots: 0,
        schedule: { timeZone: "UTC" },
      }),
    ).toEqual([]);

    const epochSlots = getAvailableSlots({
      start: Date.parse("2026-10-26T09:00:00Z"),
      end: {
        kind: "instant",
        epochMilliseconds: Date.parse("2026-10-26T11:00:00Z"),
      },
      durationMinutes: 60,
      now: Date.parse("2026-10-26T08:00:00Z"),
      schedule: { timeZone: "UTC" },
    });
    expect(epochSlots).toHaveLength(2);

    expect(() =>
      mergeBusyIntervals([{ start: Number.NaN, end: "2026-10-26T11:00:00Z" }]),
    ).toThrow();
    expect(() =>
      mergeBusyIntervals([
        { start: new Date("invalid"), end: "2026-10-26T11:00:00Z" },
      ]),
    ).toThrow();
    expect(() =>
      mergeBusyIntervals([{ start: {} as never, end: "2026-10-26T11:00:00Z" }]),
    ).toThrow();
  });
});
