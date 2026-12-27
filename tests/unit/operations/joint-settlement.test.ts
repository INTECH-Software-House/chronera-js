import { describe, expect, it } from "vitest";
import { localDate } from "../../../src/core/local-date.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  addJointBusinessDays,
  adjustJointBusinessDate,
  diffInJointBusinessDays,
  getJointHolidays,
  getJointHolidaysOnDate,
  getSettlementDate,
  isJointBusinessDay,
} from "../../../src/operations/joint-settlement.js";
import { thai } from "../../../src/thai/index.js";
import {
  brazilHolidays,
  canadaHolidays,
  indonesiaHolidays,
  malaysiaHolidays,
  netherlandsHolidays,
  newZealandHolidays,
  philippinesHolidays,
  southKoreaHolidays,
  switzerlandHolidays,
  vietnamHolidays,
} from "../../../src/index.js";

describe("Multi-Market Cross-Border Joint Settlement Engine", () => {
  it("re-exports all 10 ASEAN/APAC/Global country calendars from root entrypoint", () => {
    expect(malaysiaHolidays.country).toBe("MY");
    expect(indonesiaHolidays.country).toBe("ID");
    expect(vietnamHolidays.country).toBe("VN");
    expect(philippinesHolidays.country).toBe("PH");
    expect(southKoreaHolidays.country).toBe("KR");
    expect(canadaHolidays.country).toBe("CA");
    expect(switzerlandHolidays.country).toBe("CH");
    expect(netherlandsHolidays.country).toBe("NL");
    expect(brazilHolidays.country).toBe("BR");
    expect(newZealandHolidays.country).toBe("NZ");
  });

  it("evaluates joint business days across multi-country markets & mixed weekend calendars", () => {
    // 2026-04-13 is Songkran (TH-BOT closed, US open) -> joint closed
    expect(isJointBusinessDay("2026-04-13", ["US", "TH-BOT"])).toBe(false);
    // 2026-07-03 is US Independence Day observed (US closed, TH-BOT open) -> joint closed
    expect(isJointBusinessDay("2026-07-03", ["US", "TH-BOT"])).toBe(false);
    // 2026-06-15 is open in both US and TH-BOT
    expect(isJointBusinessDay(localDate(2026, 6, 15), ["US", "TH-BOT"])).toBe(
      true,
    );
    // JS Date input works cleanly
    expect(
      isJointBusinessDay(new Date(Date.UTC(2026, 5, 15)), ["US", "TH-BANK"]),
    ).toBe(true);
    // US (Sat/Sun) + SA (Fri/Sat) -> Friday, Saturday, AND Sunday are all closed!
    expect(isJointBusinessDay("2026-06-12", ["US", "SA"])).toBe(false); // Friday
    expect(isJointBusinessDay("2026-06-13", ["US", "SA"])).toBe(false); // Saturday
    expect(isJointBusinessDay("2026-06-14", ["US", "SA"])).toBe(false); // Sunday
    expect(isJointBusinessDay("2026-06-15", ["US", "SA"])).toBe(true); // Monday
    // Explicit weekendDays override
    expect(
      isJointBusinessDay("2026-06-12", ["US", "SA"], { weekendDays: [6, 7] }),
    ).toBe(true);
    // Custom HolidayCalendar object target
    expect(isJointBusinessDay("2026-07-01", [canadaHolidays, "US"])).toBe(
      false,
    ); // Canada Day
  });

  it("returns holiday matches on a single date and annual union audit list", () => {
    const jan1 = getJointHolidaysOnDate("2026-01-01", [
      "US",
      "TH-BOT",
      "TH-BANK",
    ]);
    expect(jan1).toHaveLength(2); // deduped TH-BOT/TH-BANK
    expect(jan1.map((m) => m.calendar)).toEqual(["US", "TH-BOT"]);

    const annual = getJointHolidays(2026, ["US", "TH-BOT"]);
    expect(annual.length).toBeGreaterThan(20);
    expect(annual[0]!.isoDate).toBe("2026-01-01");
    expect(annual[0]!.calendars).toEqual(["US", "TH-BOT"]);
    expect(
      annual.some(
        (e) => e.isoDate === "2026-04-13" && e.calendars.includes("TH-BOT"),
      ),
    ).toBe(true);
    expect(
      annual.some(
        (e) => e.isoDate === "2026-07-03" && e.calendars.includes("US"),
      ),
    ).toBe(true);
  });

  it("adds, subtracts, diffs, and adjusts joint business days accurately", () => {
    expect(addJointBusinessDays("2026-04-10", 0, ["US", "TH-BOT"])).toEqual(
      localDate(2026, 4, 10),
    );
    // Apr 10 (Fri) + 1 joint business day skips Apr 11-12 (wknd) & Apr 13-15 (Songkran) -> Apr 16 (Thu)
    expect(addJointBusinessDays("2026-04-10", 1, ["US", "TH-BOT"])).toEqual(
      localDate(2026, 4, 16),
    );
    expect(addJointBusinessDays("2026-04-16", -1, ["US", "TH-BOT"])).toEqual(
      localDate(2026, 4, 10),
    );

    expect(
      diffInJointBusinessDays("2026-04-10", "2026-04-17", ["US", "TH-BOT"]),
    ).toBe(2);
    expect(
      diffInJointBusinessDays("2026-04-17", "2026-04-10", ["US", "TH-BOT"]),
    ).toBe(-2);
    expect(
      diffInJointBusinessDays("2026-04-10", "2026-04-10", ["US", "TH-BOT"]),
    ).toBe(0);

    // Adjust conventions: 2026-05-31 is Sunday (end of month)
    expect(
      adjustJointBusinessDate("2026-05-31", ["US", "TH-BOT"], "unadjusted"),
    ).toEqual(localDate(2026, 5, 31));
    expect(
      adjustJointBusinessDate("2026-05-31", ["US", "TH-BOT"], "following"),
    ).toEqual(localDate(2026, 6, 2)); // Jun 1 is Visakha Bucha substitute in TH-BOT
    expect(
      adjustJointBusinessDate(
        "2026-05-31",
        ["US", "TH-BOT"],
        "modified-following",
      ),
    ).toEqual(localDate(2026, 5, 29)); // rolls back into May
    expect(
      adjustJointBusinessDate("2026-05-31", ["US", "TH-BOT"], "preceding"),
    ).toEqual(localDate(2026, 5, 29));
    // Open day remains unchanged
    expect(
      adjustJointBusinessDate("2026-06-15", ["US", "TH-BOT"], "following"),
    ).toEqual(localDate(2026, 6, 15));
  });

  it("computes T+0 and T+2 cross-border settlement dates with full skipped-day audit trail", () => {
    const t2 = getSettlementDate("2026-04-10", 2, ["US", "TH-BOT"]);
    expect(t2.tradeIsoDate).toBe("2026-04-10");
    expect(t2.settlementIsoDate).toBe("2026-04-17");
    expect(t2.calendarDaysElapsed).toBe(7);
    expect(t2.skippedDays.map((s) => s.isoDate)).toEqual([
      "2026-04-11",
      "2026-04-12",
      "2026-04-13",
      "2026-04-14",
      "2026-04-15",
    ]);
    expect(t2.skippedDays[0]!.reason).toBe("weekend");
    expect(t2.skippedDays[2]!.reason).toBe("holiday");
    expect(t2.skippedDays[2]!.closedCalendars).toEqual(["TH-BOT"]);

    // T+0 on a holiday/weekend rolls with convention and records skipped days
    const t0 = getSettlementDate("2026-04-13", 0, ["US", "TH-BOT"], {
      convention: "following",
    });
    expect(t0.settlementIsoDate).toBe("2026-04-16");
    expect(t0.skippedDays).toHaveLength(3);

    // T+0 on an open day has zero skipped days
    const t0Open = getSettlementDate("2026-06-15", 0, ["US", "TH-BOT"]);
    expect(t0Open.settlementIsoDate).toBe("2026-06-15");
    expect(t0Open.skippedDays).toHaveLength(0);

    // Weekend + holiday combined reason (e.g. 2026-07-04 Saturday + US Independence Day)
    const july = getSettlementDate("2026-07-02", 1, ["US", "TH-BOT"]);
    expect(july.settlementIsoDate).toBe("2026-07-06");
    expect(
      july.skippedDays.some(
        (d) => d.isoDate === "2026-07-04" && d.reason === "weekend+holiday",
      ),
    ).toBe(true);

    // thai.settlement convenience defaults to TH-BOT
    const thaiSettle = thai.settlement("2026-04-10", 1);
    expect(thaiSettle.calendars).toEqual(["TH-BOT"]);
    expect(thaiSettle.settlementIsoDate).toBe("2026-04-16");
  });

  it("throws ChroneraError on invalid inputs or impossible all-closed schedules", () => {
    expect(() => isJointBusinessDay("2026-06-15", [])).toThrow(ChroneraError);
    expect(() => isJointBusinessDay(new Date("invalid"), ["US"])).toThrow(
      ChroneraError,
    );
    expect(() => addJointBusinessDays("2026-06-15", 1.5, ["US"])).toThrow(
      ChroneraError,
    );
    expect(() =>
      addJointBusinessDays("2026-06-15", 1, ["US"], {
        weekendDays: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toThrow(ChroneraError);
    expect(() => getSettlementDate("2026-06-15", -1, ["US"])).toThrow(
      ChroneraError,
    );
    expect(() =>
      getSettlementDate("2026-06-15", 1, ["US"], {
        weekendDays: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toThrow(ChroneraError);
  });
});
