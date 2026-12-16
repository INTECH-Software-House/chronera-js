import { describe, expect, it } from "vitest";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  buildTemporalContext,
  executeChroneraToolCall,
  getChroneraAiTools,
} from "../../../src/ai/index.js";

describe("AI Agent Temporal Grounding & Tool Calling", () => {
  it("buildTemporalContext handles defaults and explicit ISO string/Date/Instant/epoch inputs", () => {
    const fromDefault = buildTemporalContext();
    expect(fromDefault.timeZone).toBe("Asia/Bangkok");
    expect(fromDefault.buddhistYearBE).toBeGreaterThanOrEqual(2568);
    expect(fromDefault.promptText).toContain(
      "[Temporal Context (Asia/Bangkok)]",
    );

    const fromIso = buildTemporalContext({
      now: "2026-10-29T09:30:00+07:00",
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 60,
      locale: "en",
    });
    expect(fromIso.isoDate).toBe("2026-10-29");
    expect(fromIso.localTime).toBe("09:30:00");
    expect(fromIso.buddhistYearBE).toBe(2569);
    expect(fromIso.weekday).toBe("Thursday");
    expect(fromIso.isWeekend).toBe(false);
    expect(fromIso.thaiFiscalYearBE).toBe(2570);
    expect(fromIso.thaiFiscalQuarter).toBe(1);

    const ms = Date.parse("2026-12-20T12:00:00+07:00");
    const yearRollover = buildTemporalContext({
      now: ms,
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 20,
      locale: "en",
    });
    expect(yearRollover.isoDate).toBe("2026-12-20");
    expect(yearRollover.isWeekend).toBe(true);
    expect(yearRollover.upcomingHolidays.length).toBeGreaterThan(0);

    const fromDate = buildTemporalContext({
      now: new Date("2026-07-01T00:00:00Z"),
      timeZone: "UTC",
      horizonDays: 0,
      locale: "en",
    });
    expect(fromDate.isoDate).toBe("2026-07-01");
    expect(fromDate.promptText).toContain("Upcoming Holidays (0d): None");

    const fromInstant = buildTemporalContext({
      now: instantFromEpochMilliseconds(Date.parse("2026-04-13T05:00:00Z")),
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 5,
      locale: "th",
    });
    expect(fromInstant.isoDate).toBe("2026-04-13");
    expect(fromInstant.isCivilHoliday).toBe(true);
    expect(fromInstant.isCivilBusinessDay).toBe(false);
    expect(fromInstant.isBankHoliday).toBe(true);
    expect(fromInstant.isBankBusinessDay).toBe(false);
    expect(fromInstant.promptText).toContain(
      "[บริบทวันเวลาปัจจุบัน (Asia/Bangkok)]",
    );

    const thEmpty = buildTemporalContext({
      now: "2026-02-10T10:00:00+07:00",
      horizonDays: 0,
      locale: "th",
    });
    expect(thEmpty.promptText).toContain("ไม่มี");
  });

  it("buildTemporalContext rejects invalid now or invalid timeZone", () => {
    expect(() => buildTemporalContext({ now: "not-a-valid-date" })).toThrow(
      ChroneraError,
    );
    expect(() => buildTemporalContext({ now: Number.NaN })).toThrow(
      ChroneraError,
    );
    expect(() => buildTemporalContext({ timeZone: "Invalid/Zone" })).toThrow(
      ChroneraError,
    );
  });

  it("getChroneraAiTools declares 4 tools by default and 3 when includeThaiTools is false", () => {
    const allTools = getChroneraAiTools();
    expect(allTools).toHaveLength(4);
    expect(allTools.map((t) => t.function.name)).toEqual([
      "chronera_parse_date",
      "chronera_business_day",
      "chronera_find_available_slots",
      "chronera_thai_compliance",
    ]);

    const coreOnly = getChroneraAiTools({ includeThaiTools: false });
    expect(coreOnly).toHaveLength(3);
  });

  it("executeChroneraToolCall runs all 4 tools cleanly and throws on invalid ops/inputs", () => {
    const parsedBe = executeChroneraToolCall("chronera_parse_date", {
      input: "29 ต.ค. 2569",
    }) as { kind: string; value: { year: number; month: number; day: number } };
    expect(parsedBe.kind).toBe("local-date");
    expect(parsedBe.value).toMatchObject({ year: 2026, month: 10, day: 29 });

    const parsedUs = executeChroneraToolCall("chronera_parse_date", {
      input: "05/06/2026",
      dayFirst: false,
    }) as { value: { month: number; day: number } };
    expect(parsedUs.value.month).toBe(5);
    expect(parsedUs.value.day).toBe(6);

    const bizCivil = executeChroneraToolCall("chronera_business_day", {
      date: "2026-04-13",
      country: "TH",
      addDays: 1,
    }) as { isBusinessDay: boolean; shiftedDate: string };
    expect(bizCivil.isBusinessDay).toBe(false);
    expect(bizCivil.shiftedDate).toBe("2026-04-16");

    const bizBank = executeChroneraToolCall("chronera_business_day", {
      date: "2026-05-01",
      country: "TH-BOT",
    }) as { isBusinessDay: boolean; shiftedDate: string };
    expect(bizBank.isBusinessDay).toBe(false);
    expect(bizBank.shiftedDate).toBe("2026-05-01");

    const bizBankShift = executeChroneraToolCall("chronera_business_day", {
      date: "2026-05-01",
      country: "TH-BANK",
      addDays: 1,
    }) as { shiftedDate: string };
    expect(bizBankShift.shiftedDate).toBe("2026-05-05");

    expect(() =>
      executeChroneraToolCall("chronera_business_day", {
        date: "1790000000",
      }),
    ).toThrow(ChroneraError);

    const slotsTh = executeChroneraToolCall("chronera_find_available_slots", {
      start: "2026-06-15",
      end: "2026-06-15",
      durationMinutes: 60,
      timeZone: "Asia/Bangkok",
      country: "TH",
    }) as unknown[];
    expect(slotsTh.length).toBeGreaterThan(0);

    const slotsDefault = executeChroneraToolCall(
      "chronera_find_available_slots",
      {
        start: "2026-06-15",
        end: "2026-06-15",
      },
    ) as unknown[];
    expect(slotsDefault.length).toBeGreaterThan(0);

    const fy = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "fiscal_year",
      date: "2026-10-15",
    }) as { fiscalYearBE: number };
    expect(fy.fiscalYearBE).toBe(2570);

    const payday = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "payday",
      year: 2026,
      month: 5,
    }) as { actualPayday: { year: number; month: number } };
    expect(payday.actualPayday).toMatchObject({ year: 2026, month: 5 });

    const tax = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "tax_deadline",
      taxForm: "PP30",
      year: 2026,
      month: 6,
      eFiling: true,
    }) as {
      taxForm: string;
      adjustedDeadline: { year: number; month: number };
    };
    expect(tax.taxForm).toBe("PP30");
    expect(tax.adjustedDeadline.year).toBe(2026);

    const sso = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "sso_ceiling",
      year: 2026,
    }) as { maxWage: number };
    expect(sso.maxWage).toBe(17500);

    expect(() =>
      executeChroneraToolCall("chronera_thai_compliance", {
        operation: "unknown_op",
      }),
    ).toThrow(ChroneraError);

    expect(() => executeChroneraToolCall("nonexistent_tool", {})).toThrow(
      ChroneraError,
    );
  });
});
