import { describe, it, expect } from "vitest";
import { chronera, Chronera } from "../../src/chronera.js";
import {
  localTime,
  localDateTime,
  localDate,
  thailandHolidays,
} from "../../src/index.js";

describe("Chronera Fluent Wrapper - Instantiation & Conversions", () => {
  it("instantiates from string ISO date", () => {
    const c = chronera("2026-09-27");
    expect(c).toBeInstanceOf(Chronera);
    expect(c.kind).toBe("local-date");

    const ld = c.toLocalDate();
    expect(ld.year).toBe(2026);
    expect(ld.month).toBe(9);
    expect(ld.day).toBe(27);
  });

  it("instantiates from string ISO timestamp with time/Z", () => {
    const c = chronera("2026-09-27T14:30:00Z");
    expect(c.kind).toBe("instant");

    const inst = c.toInstant();
    expect(inst.epochMilliseconds).toBe(Date.parse("2026-09-27T14:30:00Z"));
  });

  it("instantiates from native Date and numbers", () => {
    const now = new Date();
    const cDate = chronera(now);
    expect(cDate.kind).toBe("instant");
    expect(cDate.toDate().getTime()).toBe(now.getTime());

    const cNum = chronera(1000000000000);
    expect(cNum.toInstant().epochMilliseconds).toBe(1000000000000);
  });

  it("instantiates without args as now", () => {
    const before = Date.now();
    const c = chronera();
    const after = Date.now();
    expect(c.kind).toBe("instant");
    expect(c.toInstant().epochMilliseconds).toBeGreaterThanOrEqual(before);
    expect(c.toInstant().epochMilliseconds).toBeLessThanOrEqual(after);
  });

  it("converts between representations: toLocalDate, toInstant, toDate, toCalendar, toZoned", () => {
    const c = chronera("2026-09-27");

    const inst = c.toInstant();
    expect(inst.kind).toBe("instant");

    const jsDate = c.toDate();
    expect(jsDate).toBeInstanceOf(Date);

    // Convert to Thai Buddhist calendar
    const cBuddhist = c.toCalendar("buddhist");
    expect(cBuddhist.value.kind).toBe("calendar-date");
    // @ts-expect-error calendar-date has year
    expect(cBuddhist.value.year).toBe(2569); // 2026 + 543

    // Convert to ZonedDateTime
    const cZoned = c.toZoned("Asia/Bangkok");
    expect(cZoned.value.kind).toBe("zoned-date-time");
    // @ts-expect-error zoned-date-time has timeZone
    expect(cZoned.value.timeZone).toBe("Asia/Bangkok");
  });
});

describe("Chronera Fluent Wrapper - Method Chaining & Arithmetic", () => {
  it("chains arithmetic immutably without mutating the source instance", () => {
    const original = chronera("2026-09-27");

    const updated = original.addDays(5).addMonths(1).subtractYears(2);

    // Original must remain untouched (Clean Architecture immutability guarantee)
    expect(original.toString()).toBe("2026-09-27");

    // 2026-09-27 + 5 days = 2026-10-02 -> + 1 month = 2026-11-02 -> - 2 years = 2024-11-02
    expect(updated.toString()).toBe("2024-11-02");
  });

  it("supports startOf / endOf calendar units", () => {
    const c = chronera("2026-09-27");

    const som = c.startOfMonth();
    expect(som.toString()).toBe("2026-09-01");

    const eom = c.endOfMonth();
    expect(eom.toString()).toBe("2026-09-30");

    const soy = c.startOfYear();
    expect(soy.toString()).toBe("2026-01-01");

    const eoy = c.endOfYear();
    expect(eoy.toString()).toBe("2026-12-31");
  });

  it("handles clock arithmetic when working with timestamps", () => {
    const c = chronera("2026-09-27T10:00:00Z");

    const updated = c.addHours(4).subtractMinutes(30).addSeconds(15);

    expect(updated.toInstant().epochMilliseconds).toBe(
      Date.parse("2026-09-27T13:30:15Z"),
    );
  });
});

describe("Chronera Fluent Wrapper - Business Days & Holidays", () => {
  it("checks weekdays, weekends, and holidays", () => {
    // 2026-09-26 is Saturday, 2026-09-27 is Sunday, 2026-09-28 is Monday
    const sat = chronera("2026-09-26");
    const sun = chronera("2026-09-27");
    const mon = chronera("2026-09-28");

    expect(sat.isWeekend()).toBe(true);
    expect(sat.isWeekday()).toBe(false);
    expect(sat.isBusinessDay("TH")).toBe(false);

    expect(sun.isWeekend()).toBe(true);
    expect(sun.isWeekday()).toBe(false);

    expect(mon.isWeekend()).toBe(false);
    expect(mon.isWeekday()).toBe(true);
    expect(mon.isBusinessDay("TH")).toBe(true);
  });

  it("adds and subtracts business days", () => {
    // Friday 2026-09-25 + 1 business day => Monday 2026-09-28
    const fri = chronera("2026-09-25");
    const nextBiz = fri.addBusinessDays(1, "TH");
    expect(nextBiz.toString()).toBe("2026-09-28");

    const prevBiz = nextBiz.subtractBusinessDays(1, "TH");
    expect(prevBiz.toString()).toBe("2026-09-25");
  });

  it("calculates diffInBusinessDays between two dates", () => {
    const start = chronera("2026-09-21"); // Monday
    const end = chronera("2026-09-28"); // Next Monday (5 business days)
    expect(end.diffInBusinessDays(start, "TH")).toBe(5);
    expect(start.diffInBusinessDays(end, "TH")).toBe(-5);
  });
});

describe("Chronera Fluent Wrapper - Comparisons & Queries", () => {
  it("compares dates with isBefore, isAfter, isEqual, isSameDay, isBetween", () => {
    const a = chronera("2026-09-20");
    const b = chronera("2026-09-25");
    const c = chronera("2026-09-30");

    expect(a.isBefore(b)).toBe(true);
    expect(b.isAfter(a)).toBe(true);
    expect(b.isEqual("2026-09-25")).toBe(true);
    expect(b.isSameDay("2026-09-25")).toBe(true);

    expect(b.isBetween(a, c)).toBe(true);
    expect(b.diffInDays(a)).toBe(5);
    expect(a.diffInDays(b)).toBe(-5);
  });

  it("inspects daysInMonth and isLeapYear", () => {
    expect(chronera("2026-02-15").daysInMonth()).toBe(28); // 2026 non-leap
    expect(chronera("2024-02-15").daysInMonth()).toBe(29); // 2024 leap
    expect(chronera("2024-02-15").isLeapYear()).toBe(true);
    expect(chronera("2026-09-27").isLeapYear()).toBe(false);
  });
});

describe("Chronera Fluent Wrapper - Formatting & Serialization", () => {
  it("formats localized output with Buddhist calendar", () => {
    const c = chronera("2026-09-27");
    const formatted = c.format({
      locale: "th-TH",
      calendar: "buddhist",
      style: "long",
    });

    expect(formatted).toContain("2569");
    expect(formatted).toContain("กันยายน");
  });

  it("formats with custom pattern string", () => {
    const c = chronera("2026-09-27T08:30:00Z");
    const formatted = c.format("yyyy/MM/dd");
    expect(formatted).toBe("2026/09/27");
  });

  it("serializes to ISO string and string representation", () => {
    const c = chronera("2026-09-27");
    expect(c.toString()).toBe("2026-09-27");
    expect(c.toISOString()).toContain("2026-09-27");
  });

  it("supports Thai Enterprise v0.3 fluent helpers (probation, tenure, SSO ceiling, payday, business adjustment)", () => {
    const hire = chronera("2026-01-01");
    expect(hire.getProbationEndDate().day119Date).toEqual({
      kind: "local-date",
      year: 2026,
      month: 4,
      day: 29,
    });
    expect(hire.getServiceTenure("2026-12-31").years).toBe(1);
    expect(hire.getThaiSsoWageCeiling().maxWage).toBe(17_500);

    const oct2026 = chronera("2026-10-15");
    expect(oct2026.getThaiPayday({ payDay: 25 }).actualPayday).toEqual({
      kind: "local-date",
      year: 2026,
      month: 10,
      day: 22,
    });

    const mayEnd = chronera("2026-05-31");
    expect(mayEnd.adjustBusinessDate("modified-following").toString()).toBe(
      "2026-05-29",
    );
  });

  it("covers all Chronera fluent conversion, zoned arithmetic, bank business days, formatting, and Thai helper branches", () => {
    const ld = localDate(2026, 9, 27);
    const base = chronera(ld);
    expect(chronera(base)).toBe(base);

    // LocalDateTime, CalendarDate, LocalTime conversions & unsupported errors
    const ldt = chronera(localDateTime(ld, localTime(10, 30, 0, 0)));
    expect(ldt.toLocalDate()).toEqual(ld);
    expect(ldt.toInstant().epochMilliseconds).toBe(
      Date.UTC(2026, 8, 27, 10, 30, 0, 0),
    );

    const cal = base.toCalendar("buddhist");
    expect(cal.toCalendar("iso8601").toLocalDate()).toEqual(ld);
    expect(() => cal.toInstant()).toThrow();

    const timeOnly = chronera(localTime(8, 0, 0, 0));
    expect(() => timeOnly.toLocalDate()).toThrow();

    // Zoned arithmetic & IXDTF
    const zoned = base.toZoned("Asia/Bangkok", "gregory");
    expect(zoned.toZoned("UTC").toZonedDateTime().timeZone).toBe("UTC");
    expect(zoned.toZonedDateTime()).toBe(zoned.value);
    expect(zoned.toIXDTF()).toContain("[Asia/Bangkok]");
    expect(zoned.toLocalDate()).toEqual(ld);
    expect(zoned.addDays(1).toLocalDate()).toEqual(localDate(2026, 9, 28));
    expect(zoned.addMonths(1).toLocalDate()).toEqual(localDate(2026, 10, 27));
    expect(zoned.addYears(1).toLocalDate()).toEqual(localDate(2027, 9, 27));
    expect(
      zoned.addHours(2).addMinutes(15).addSeconds(30).subtractSeconds(30).kind,
    ).toBe("zoned-date-time");
    expect(
      zoned
        .addDuration({ days: 2 })
        .subtractDuration({ days: 1 })
        .toLocalDate(),
    ).toEqual(localDate(2026, 9, 28));
    expect(zoned.format()).toContain("[Asia/Bangkok]");
    expect(zoned.format({ locale: "en-US", dateStyle: "medium" })).toBeTypeOf(
      "string",
    );
    expect(zoned.toTemporalZonedDateTime().timeZoneId).toBe("Asia/Bangkok");

    // Local arithmetic, boundaries, instant formatting & comparison
    expect(
      base.addDuration({ days: 3 }).subtractDuration({ days: 1 }).toString(),
    ).toBe("2026-09-29");
    expect(base.startOfDay().toISOString()).toBe("2026-09-27T00:00:00.000Z");
    expect(base.endOfDay().toISOString()).toBe("2026-09-27T23:59:59.999Z");
    const instChron = chronera("2026-09-27T12:00:00Z");
    expect(
      instChron.addSeconds(30).subtractSeconds(30).isEqual(instChron),
    ).toBe(true);
    expect(instChron.isBefore(instChron.addMinutes(5))).toBe(true);
    expect(instChron.addHours(1).subtractHours(0).isAfter(instChron)).toBe(
      true,
    );
    expect(instChron.formatDayjs("YYYY-MM-DD HH:mm")).toBe("2026-09-27 12:00");
    expect(instChron.format("YYYY/MM/DD", { syntax: "dayjs" })).toBe(
      "2026/09/27",
    );
    expect(
      instChron.format({ locale: "en-US", dateStyle: "short" }),
    ).toBeTypeOf("string");
    expect(instChron.toZoned("Asia/Bangkok").kind).toBe("zoned-date-time");

    // Holidays, bank business days, resolveBusinessDaysOptions variants, & Thai fluent methods
    expect(base.isPublicHoliday(["TH", "US"])).toBeTypeOf("boolean");
    expect(base.isBusinessDay(thailandHolidays)).toBeTypeOf("boolean");
    expect(base.isBusinessDay(["TH"])).toBeTypeOf("boolean");
    expect(
      base.isBusinessDay({ holidays: "TH", weekendDays: [6, 7] }),
    ).toBeTypeOf("boolean");
    expect(chronera("2026-05-01").isBankHoliday("TH")).toBe(true);
    expect(chronera("2026-05-04").isBankBusinessDay("TH")).toBeTypeOf(
      "boolean",
    );
    expect(chronera("2026-09-25").addBankBusinessDays(1, "TH").toString()).toBe(
      "2026-09-28",
    );
    expect(
      chronera("2026-09-28").subtractBankBusinessDays(1, "TH").toString(),
    ).toBe("2026-09-25");
    expect(
      chronera("2026-09-28").diffInBankBusinessDays("2026-09-25", "TH"),
    ).toBe(1);

    expect(chronera("2026-10-15").getThaiFiscalYear().fiscalYearBE).toBe(2570);
    expect(
      chronera("2026-10-29").getThaiLunarDate().lunarMonth,
    ).toBeGreaterThanOrEqual(1);
    expect(chronera("2026-10-29").isWanPhra()).toBeTypeOf("boolean");
    expect(
      chronera("2026-10-29").formatThaiLunarDate({ thaiDigits: true }).length,
    ).toBeGreaterThan(0);
  });
});
