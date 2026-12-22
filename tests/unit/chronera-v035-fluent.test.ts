import { describe, expect, it } from "vitest";
import {
  chronera,
  chroneraFromExcel,
  chroneraFromFlexible,
  chroneraFromUnixAuto,
} from "../../src/index.js";
import { withMockTime } from "../../src/testing/index.js";
import { ChroneraError } from "../../src/errors/errors.js";

describe("Chronera v0.3.5 Fluent Ergonomics & Factory Helpers", () => {
  it("supports startOfWeek/endOfWeek (Mon & Sun) and startOfQuarter/endOfQuarter", () => {
    const thu = chronera("2026-10-29");
    expect(thu.startOfWeek().toString()).toBe("2026-10-26");
    expect(thu.endOfWeek().toString()).toBe("2026-11-01");
    expect(thu.startOfWeek(7).toString()).toBe("2026-10-25");
    expect(thu.endOfWeek(7).toString()).toBe("2026-10-31");
    expect(thu.startOfQuarter().toString()).toBe("2026-10-01");
    expect(thu.endOfQuarter().toString()).toBe("2026-12-31");

    const feb = chronera("2024-02-15");
    expect(feb.startOfQuarter().toString()).toBe("2024-01-01");
    expect(feb.endOfQuarter().toString()).toBe("2024-03-31");
  });

  it("supports isToday/isYesterday/isTomorrow, isPast/isFuture, isSameMonth/isSameYear, clamp", () => {
    withMockTime("2026-10-29T10:00:00+07:00", () => {
      expect(chronera("2026-10-29").isToday("Asia/Bangkok")).toBe(true);
      expect(chronera("2026-10-29").isToday()).toBe(true);
      expect(chronera("2026-10-28").isYesterday("Asia/Bangkok")).toBe(true);
      expect(chronera("2026-10-30").isTomorrow("Asia/Bangkok")).toBe(true);
      expect(chronera("2026-10-20").isPast()).toBe(true);
      expect(chronera("2026-11-10").isFuture()).toBe(true);
    });

    expect(chronera("2026-10-01").isPast("2026-10-15")).toBe(true);
    expect(chronera("2026-10-20").isFuture("2026-10-15")).toBe(true);
    expect(chronera("2026-10-01").isSameMonth("2026-10-31")).toBe(true);
    expect(chronera("2026-10-01").isSameMonth("2026-11-01")).toBe(false);
    expect(chronera("2026-01-01").isSameYear("2026-12-31")).toBe(true);
    expect(chronera("2026-12-31").isSameYear("2027-01-01")).toBe(false);

    expect(
      chronera("2026-01-01").clamp("2026-03-01", "2026-06-30").toString(),
    ).toBe("2026-03-01");
    expect(
      chronera("2026-09-01").clamp("2026-03-01", "2026-06-30").toString(),
    ).toBe("2026-06-30");
    expect(
      chronera("2026-04-15").clamp("2026-03-01", "2026-06-30").toString(),
    ).toBe("2026-04-15");

    expect(() =>
      chronera("2026-04-15").clamp("2026-06-30", "2026-03-01"),
    ).toThrow(ChroneraError);
  });

  it("supports chronera.fromFlexible, fromExcel, fromUnixAuto, min, and max", () => {
    expect(chronera.fromFlexible("29 ต.ค. 2569").toString()).toBe("2026-10-29");
    expect(chroneraFromFlexible("29/10/2569").toString()).toBe("2026-10-29");
    expect(chronera.fromExcel(46324).toString()).toBe("2026-10-29");
    expect(chroneraFromExcel(46324).toString()).toBe("2026-10-29");
    expect(
      chronera.fromUnixAuto(1790000000).toInstant().epochMilliseconds,
    ).toBe(1790000000000);
    expect(chroneraFromUnixAuto(1790000000).toInstant().epochMilliseconds).toBe(
      1790000000000,
    );

    expect(
      chronera.min("2026-10-29", "2026-01-15", "2026-06-01").toString(),
    ).toBe("2026-01-15");
    expect(
      chronera.max("2026-10-29", "2026-01-15", "2026-06-01").toString(),
    ).toBe("2026-10-29");

    expect(() => chronera.min()).toThrow(ChroneraError);
    expect(() => chronera.max()).toThrow(ChroneraError);
  });
});
