import { describe, it, expect } from "vitest";
import {
  nano,
  parseIsoDate,
  safeParseIsoDate,
  addDays,
  subtractDays,
  addMonths,
  addYears,
  diffInDays,
  startOfMonth,
  endOfMonth,
  isBefore,
  isAfter,
  isSameDay,
  isWeekend,
  formatDurationClock,
  localDate,
  instantFromEpochMilliseconds,
} from "../../../src/nano/index.js";

describe("@intech-software/chronera/nano", () => {
  it("parses strict ISO dates and rejects rollover dates cleanly", () => {
    const d = parseIsoDate("2026-10-29");
    expect(d).toEqual(localDate(2026, 10, 29));
    expect(safeParseIsoDate("2026-02-30").success).toBe(false);
    expect(() => parseIsoDate("0000-01-01")).toThrow();
    expect(() => parseIsoDate("bad-date")).toThrow();
    expect(() => parseIsoDate(123 as unknown as string)).toThrow();
  });

  it("supports fluent immutable chains and standalone functional helpers", () => {
    const base = nano("2026-01-31");
    expect(nano(base)).toBe(base);
    expect(base.year).toBe(2026);
    expect(base.month).toBe(1);
    expect(base.day).toBe(31);
    expect(base.daysInMonth()).toBe(31);
    expect(base.isLeapYear()).toBe(false);

    // Month clamping & arithmetic
    const feb = base.addMonths(1);
    expect(feb.toString()).toBe("2026-02-28");
    expect(base.toString()).toBe("2026-01-31");
    expect(base.addYears(1).toString()).toBe("2027-01-31");
    expect(base.addDays(2).subtractDays(1).toString()).toBe("2026-02-01");
    expect(base.startOfMonth().toString()).toBe("2026-01-01");
    expect(base.endOfMonth().toString()).toBe("2026-01-31");

    // Time arithmetic & serialization
    const ts = nano(Date.UTC(2026, 9, 29, 10, 0, 0));
    expect(ts.addHours(2).addMinutes(30).unix()).toBe(
      Math.floor(Date.UTC(2026, 9, 29, 12, 30, 0) / 1000),
    );
    expect(ts.toDate()).toBeInstanceOf(Date);
    expect(ts.toISOString()).toContain("2026-10-29");
    expect(ts.toInstant().epochMilliseconds).toBe(ts.valueOf());

    // Comparisons & localized display
    expect(base.isBefore("2026-02-01")).toBe(true);
    expect(feb.isAfter(base)).toBe(true);
    expect(base.isSameDay("2026-01-31")).toBe(true);
    expect(nano("2026-10-31").isWeekend()).toBe(true);
    expect(base.diffInDays("2026-01-01")).toBe(30);
    expect(base.format("en-US")).toBeTypeOf("string");
    expect(base.format("en-US", { year: "numeric" })).toContain("2026");

    // Relative time helpers & standalone exports
    const r0 = Date.UTC(2026, 9, 29, 12, 0, 0);
    expect(nano(r0 - 20_000).fromNow("en-US", r0)).toContain("seconds");
    expect(nano(r0 - 120_000).fromNow("en-US", r0)).toContain("minutes");
    expect(nano(r0 - 7_200_000).fromNow("en-US", r0)).toContain("hours");
    expect(nano(r0 - 3 * 86_400_000).fromNow("en-US", r0)).toContain("days");
    expect(nano(r0 - 60 * 86_400_000).fromNow("en-US", r0)).toContain("months");
    expect(nano(r0 - 400 * 86_400_000).fromNow("en-US", r0)).toContain("year");

    const d = parseIsoDate("2026-10-29");
    expect(subtractDays(addDays(d, 5), 2)).toEqual(localDate(2026, 11, 1));
    expect(addMonths(d, 1)).toEqual(localDate(2026, 11, 29));
    expect(addYears(d, 1)).toEqual(localDate(2027, 10, 29));
    expect(diffInDays(d, startOfMonth(d))).toBe(28);
    expect(isBefore(startOfMonth(d), endOfMonth(d))).toBe(true);
    expect(isAfter(endOfMonth(d), startOfMonth(d))).toBe(true);
    expect(isSameDay(d, d)).toBe(true);
    expect(isWeekend(localDate(2026, 10, 31))).toBe(true);
    expect(formatDurationClock(125_000)).toBe("02:05");

    // Extra input types (Date, Instant, null/undefined, ISO string) + errors
    expect(nano(new Date(0)).unix()).toBe(0);
    expect(nano(instantFromEpochMilliseconds(0)).unix()).toBe(0);
    expect(nano().toInstant().kind).toBe("instant");
    expect(nano("2026-10-29T12:00:00Z").isDateOnly).toBe(false);
    expect(() => nano("invalid-str")).toThrow();
    expect(() => nano(new Date("invalid"))).toThrow();
    expect(() => nano({} as unknown as string)).toThrow();
  });
});
