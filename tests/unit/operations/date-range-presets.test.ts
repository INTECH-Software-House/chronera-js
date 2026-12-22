import { describe, expect, it } from "vitest";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { localDate } from "../../../src/core/local-date.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  comparePeriod,
  getDateRangePreset,
  type DateRangePresetId,
} from "../../../src/scheduling/index.js";

describe("Dashboard Date Range Presets & Period Comparison", () => {
  const ref = "2026-10-29T10:30:00+07:00"; // Thursday, Oct 29, 2026 (Q4 CE, FY 2570 BE)

  it("resolves all 16 presets accurately with exact half-open timezone SQL boundaries", () => {
    const today = getDateRangePreset("today", {
      now: ref,
      timeZone: "Asia/Bangkok",
    });
    expect(today.startIsoDate).toBe("2026-10-29");
    expect(today.endIsoDate).toBe("2026-10-29");
    expect(today.dayCount).toBe(1);
    expect(new Date(today.startInstant.epochMilliseconds).toISOString()).toBe(
      "2026-10-28T17:00:00.000Z",
    );
    expect(
      new Date(today.endExclusiveInstant.epochMilliseconds).toISOString(),
    ).toBe("2026-10-29T17:00:00.000Z");

    const yesterday = getDateRangePreset("yesterday", {
      now: ref,
      timeZone: "Asia/Bangkok",
    });
    expect(yesterday.startIsoDate).toBe("2026-10-28");
    expect(yesterday.dayCount).toBe(1);

    const last7 = getDateRangePreset("last-7-days", {
      now: ref,
      timeZone: "Asia/Bangkok",
    });
    expect(last7.startIsoDate).toBe("2026-10-23");
    expect(last7.endIsoDate).toBe("2026-10-29");
    expect(last7.dayCount).toBe(7);

    const last30 = getDateRangePreset("last-30-days", {
      now: "2026-10-29",
    });
    expect(last30.startIsoDate).toBe("2026-09-30");
    expect(last30.dayCount).toBe(30);

    const last90 = getDateRangePreset("last-90-days", {
      now: localDate(2026, 10, 29),
    });
    expect(last90.dayCount).toBe(90);

    const thisWeekMon = getDateRangePreset("this-week", {
      now: "2026-10-29",
      weekStartsOn: 1,
    });
    expect(thisWeekMon.startIsoDate).toBe("2026-10-26");
    expect(thisWeekMon.endIsoDate).toBe("2026-11-01");

    const thisWeekSun = getDateRangePreset("this-week", {
      now: "2026-10-29",
      weekStartsOn: 7,
    });
    expect(thisWeekSun.startIsoDate).toBe("2026-10-25");
    expect(thisWeekSun.endIsoDate).toBe("2026-10-31");

    const lastWeek = getDateRangePreset("last-week", { now: "2026-10-29" });
    expect(lastWeek.startIsoDate).toBe("2026-10-19");
    expect(lastWeek.endIsoDate).toBe("2026-10-25");

    const thisMonth = getDateRangePreset("this-month", { now: "2026-10-29" });
    expect(thisMonth.startIsoDate).toBe("2026-10-01");
    expect(thisMonth.endIsoDate).toBe("2026-10-31");
    expect(thisMonth.dayCount).toBe(31);

    const lastMonth = getDateRangePreset("last-month", { now: "2026-10-29" });
    expect(lastMonth.startIsoDate).toBe("2026-09-01");
    expect(lastMonth.endIsoDate).toBe("2026-09-30");
    expect(lastMonth.dayCount).toBe(30);

    const thisQuarter = getDateRangePreset("this-quarter", {
      now: "2026-10-29",
    });
    expect(thisQuarter.startIsoDate).toBe("2026-10-01");
    expect(thisQuarter.endIsoDate).toBe("2026-12-31");

    const lastQuarter = getDateRangePreset("last-quarter", {
      now: "2026-10-29",
    });
    expect(lastQuarter.startIsoDate).toBe("2026-07-01");
    expect(lastQuarter.endIsoDate).toBe("2026-09-30");

    expect(getDateRangePreset("mtd", { now: "2026-10-29" }).startIsoDate).toBe(
      "2026-10-01",
    );
    expect(getDateRangePreset("qtd", { now: "2026-10-29" }).startIsoDate).toBe(
      "2026-10-01",
    );
    expect(getDateRangePreset("ytd", { now: "2026-10-29" }).startIsoDate).toBe(
      "2026-01-01",
    );

    const thaiFy = getDateRangePreset("this-thai-fiscal-year", {
      now: "2026-10-29",
    });
    expect(thaiFy.startIsoDate).toBe("2026-10-01");
    expect(thaiFy.endIsoDate).toBe("2027-09-30");

    const lastThaiFy = getDateRangePreset("last-thai-fiscal-year", {
      now: "2026-10-29",
    });
    expect(lastThaiFy.startIsoDate).toBe("2025-10-01");
    expect(lastThaiFy.endIsoDate).toBe("2026-09-30");
  });

  it("supports default clock, Date, Instant, and epoch ms inputs and rejects invalid inputs", () => {
    expect(getDateRangePreset("today").dayCount).toBe(1);
    expect(
      getDateRangePreset("today", {
        now: new Date("2026-05-15T12:00:00Z"),
      }).startIsoDate,
    ).toBe("2026-05-15");
    expect(
      getDateRangePreset("today", {
        now: instantFromEpochMilliseconds(Date.parse("2026-05-15T12:00:00Z")),
      }).startIsoDate,
    ).toBe("2026-05-15");
    expect(
      getDateRangePreset("today", {
        now: Date.parse("2026-05-15T12:00:00Z"),
      }).startIsoDate,
    ).toBe("2026-05-15");

    expect(() =>
      getDateRangePreset("unknown-preset" as DateRangePresetId),
    ).toThrow(ChroneraError);
    expect(() => getDateRangePreset("today", { now: "bad-date" })).toThrow(
      ChroneraError,
    );
    expect(() => getDateRangePreset("today", { now: {} as never })).toThrow(
      ChroneraError,
    );
    expect(() =>
      getDateRangePreset("today", { timeZone: "Invalid/Zone" }),
    ).toThrow(ChroneraError);
  });

  it("comparePeriod computes calendar-aligned, rolling, YoY, and custom comparison windows", () => {
    const rolling = comparePeriod("last-7-days", "previous-period", {
      now: "2026-10-29",
    });
    expect(rolling.current.startIsoDate).toBe("2026-10-23");
    expect(rolling.previous.startIsoDate).toBe("2026-10-16");
    expect(rolling.previous.endIsoDate).toBe("2026-10-22");
    expect(rolling.previous.dayCount).toBe(7);

    const monthPop = comparePeriod("this-month", "previous-period", {
      now: "2026-10-29",
    });
    expect(monthPop.previous.startIsoDate).toBe("2026-09-01");
    expect(monthPop.previous.endIsoDate).toBe("2026-09-30");

    const quarterPop = comparePeriod("this-quarter", "previous-period", {
      now: "2026-10-29",
    });
    expect(quarterPop.previous.startIsoDate).toBe("2026-07-01");
    expect(quarterPop.previous.endIsoDate).toBe("2026-09-30");

    const fyPop = comparePeriod("this-thai-fiscal-year", "previous-period", {
      now: "2026-10-29",
    });
    expect(fyPop.previous.startIsoDate).toBe("2025-10-01");
    expect(fyPop.previous.endIsoDate).toBe("2026-09-30");

    const yoy = comparePeriod("last-30-days", "previous-year", {
      now: "2024-02-29",
    });
    expect(yoy.current.endIsoDate).toBe("2024-02-29");
    expect(yoy.previous.endIsoDate).toBe("2023-02-28");

    const custom = comparePeriod(
      { startDate: "2026-06-10", endDate: "2026-06-19" },
      "previous-period",
      { timeZone: "Asia/Bangkok" },
    );
    expect(custom.current.dayCount).toBe(10);
    expect(custom.previous.startIsoDate).toBe("2026-05-31");
    expect(custom.previous.endIsoDate).toBe("2026-06-09");

    expect(() =>
      comparePeriod({ startDate: "2026-06-20", endDate: "2026-06-10" }),
    ).toThrow(ChroneraError);
  });
});
