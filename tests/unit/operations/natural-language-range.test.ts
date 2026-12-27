import { describe, expect, it } from "vitest";
import { localDate } from "../../../src/core/local-date.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  parseNaturalDateRange,
  safeParseNaturalDateRange,
} from "../../../src/operations/natural-language-range.js";

describe("Natural Language Date Range Parser (EN & TH)", () => {
  const ref = localDate(2026, 10, 29); // Thursday, Oct 29, 2026 (2569 BE)

  it("parses quarters, half-years, named months, and full years in CE and Thai BE", () => {
    expect(
      parseNaturalDateRange("Q1 2026", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 3, 31),
      dayCount: 90,
    });
    expect(
      parseNaturalDateRange("2026 Q4", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 1),
      end: localDate(2026, 12, 31),
      dayCount: 92,
    });
    expect(parseNaturalDateRange("Q2", { referenceDate: ref })).toMatchObject({
      start: localDate(2026, 4, 1),
      end: localDate(2026, 6, 30),
    });
    expect(
      parseNaturalDateRange("ไตรมาส 2 ปี 2569", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 4, 1),
      end: localDate(2026, 6, 30),
    });
    expect(
      parseNaturalDateRange("H1 2026", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 6, 30),
    });
    expect(
      parseNaturalDateRange("H2 2569", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 7, 1),
      end: localDate(2026, 12, 31),
    });
    expect(
      parseNaturalDateRange("Feb 2024", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2024, 2, 1),
      end: localDate(2024, 2, 29),
      dayCount: 29,
    });
    expect(
      parseNaturalDateRange("ม.ค. 2569", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 1, 31),
    });
    expect(
      parseNaturalDateRange("ปี 2569", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 12, 31),
      dayCount: 365,
    });
  });

  it("parses relative weeks, months, quarters, years, single days, and MTD/QTD/YTD in EN & TH", () => {
    expect(
      parseNaturalDateRange("today", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: ref,
      dayCount: 1,
    });
    expect(
      parseNaturalDateRange("เมื่อวาน", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 28),
      end: localDate(2026, 10, 28),
    });
    expect(
      parseNaturalDateRange("พรุ่งนี้", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 30),
      end: localDate(2026, 10, 30),
    });
    expect(parseNaturalDateRange("mtd", { referenceDate: ref })).toMatchObject({
      start: localDate(2026, 10, 1),
      end: ref,
      dayCount: 29,
    });
    expect(parseNaturalDateRange("qtd", { referenceDate: ref })).toMatchObject({
      start: localDate(2026, 10, 1),
      end: ref,
    });
    expect(parseNaturalDateRange("ytd", { referenceDate: ref })).toMatchObject({
      start: localDate(2026, 1, 1),
      end: ref,
    });

    // Weeks: Oct 29, 2026 is Thursday -> Mon Oct 26..Sun Nov 1 (weekStartsOn=1), Sun Oct 25..Sat Oct 31 (weekStartsOn=7)
    expect(
      parseNaturalDateRange("this week", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 26),
      end: localDate(2026, 11, 1),
      dayCount: 7,
    });
    expect(
      parseNaturalDateRange("สัปดาห์นี้", {
        referenceDate: ref,
        weekStartsOn: 7,
      }),
    ).toMatchObject({
      start: localDate(2026, 10, 25),
      end: localDate(2026, 10, 31),
    });
    expect(
      parseNaturalDateRange("last week", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 19),
      end: localDate(2026, 10, 25),
    });
    expect(
      parseNaturalDateRange("สัปดาห์หน้า", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 11, 2),
      end: localDate(2026, 11, 8),
    });

    expect(
      parseNaturalDateRange("เดือนนี้", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 1),
      end: localDate(2026, 10, 31),
    });
    expect(
      parseNaturalDateRange("เดือนที่แล้ว", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 9, 1),
      end: localDate(2026, 9, 30),
    });
    expect(
      parseNaturalDateRange("next month", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 11, 1),
      end: localDate(2026, 11, 30),
    });

    expect(
      parseNaturalDateRange("this quarter", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 1),
      end: localDate(2026, 12, 31),
    });
    expect(
      parseNaturalDateRange("last quarter", {
        referenceDate: localDate(2026, 2, 10),
      }),
    ).toMatchObject({
      start: localDate(2025, 10, 1),
      end: localDate(2025, 12, 31),
    });
    expect(
      parseNaturalDateRange("next quarter", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2027, 1, 1),
      end: localDate(2027, 3, 31),
    });

    expect(
      parseNaturalDateRange("this year", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 12, 31),
    });
    expect(
      parseNaturalDateRange("ปีที่แล้ว", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2025, 1, 1),
      end: localDate(2025, 12, 31),
    });
    expect(
      parseNaturalDateRange("ปีหน้า", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2027, 1, 1),
      end: localDate(2027, 12, 31),
    });
  });

  it("parses EN & TH rolling windows and explicit ranges", () => {
    expect(
      parseNaturalDateRange("last 14 days", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 16),
      end: ref,
      dayCount: 14,
    });
    expect(
      parseNaturalDateRange("next 7 days", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 11, 4),
      dayCount: 7,
    });
    expect(
      parseNaturalDateRange("past 2 weeks", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 16),
      end: ref,
      dayCount: 14,
    });
    expect(
      parseNaturalDateRange("next 2 weeks", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 11, 11),
      dayCount: 14,
    });
    expect(
      parseNaturalDateRange("last 3 months", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 7, 30),
      end: ref,
    });
    expect(
      parseNaturalDateRange("next 2 months", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 12, 28),
    });

    // Thai rolling windows
    expect(
      parseNaturalDateRange("30 วันล่าสุด", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 9, 30),
      end: ref,
      dayCount: 30,
    });
    expect(
      parseNaturalDateRange("2 สัปดาห์ที่ผ่านมา", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 10, 16),
      end: ref,
    });
    expect(
      parseNaturalDateRange("2 เดือนย้อนหลัง", { referenceDate: ref }),
    ).toMatchObject({
      start: localDate(2026, 8, 30),
      end: ref,
    });
    expect(
      parseNaturalDateRange("อีก 7 วัน", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 11, 4),
    });
    expect(
      parseNaturalDateRange("2 สัปดาห์ข้างหน้า", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 11, 11),
    });
    expect(
      parseNaturalDateRange("1 เดือนถัดไป", { referenceDate: ref }),
    ).toMatchObject({
      start: ref,
      end: localDate(2026, 11, 28),
    });

    // Explicit EN & TH ranges
    expect(
      parseNaturalDateRange("from 2026-01-10 to 2026-01-20", {
        referenceDate: ref,
      }),
    ).toMatchObject({
      start: localDate(2026, 1, 10),
      end: localDate(2026, 1, 20),
      dayCount: 11,
    });
    expect(
      parseNaturalDateRange("between yesterday and tomorrow", {
        referenceDate: ref,
      }),
    ).toMatchObject({
      start: localDate(2026, 10, 28),
      end: localDate(2026, 10, 30),
      dayCount: 3,
    });
    expect(
      parseNaturalDateRange("ตั้งแต่ 1 ม.ค. 2569 ถึง 15 ม.ค. 2569", {
        referenceDate: ref,
      }),
    ).toMatchObject({
      start: localDate(2026, 1, 1),
      end: localDate(2026, 1, 15),
      dayCount: 15,
    });
  });

  it("throws on invalid/reversed/zero ranges and returns null in safeParseNaturalDateRange", () => {
    expect(() => parseNaturalDateRange("")).toThrow(ChroneraError);
    expect(() => parseNaturalDateRange("nonsense phrase")).toThrow(
      ChroneraError,
    );
    expect(() => parseNaturalDateRange("last 0 days")).toThrow(ChroneraError);
    expect(() => parseNaturalDateRange("0 วันล่าสุด")).toThrow(ChroneraError);
    expect(() => parseNaturalDateRange("อีก 0 วัน")).toThrow(ChroneraError);
    expect(() =>
      parseNaturalDateRange("from 2026-05-10 to 2026-05-01"),
    ).toThrow(ChroneraError);

    expect(safeParseNaturalDateRange("nonsense")).toBeNull();
    expect(
      safeParseNaturalDateRange("Q1 2026", { referenceDate: ref })?.dayCount,
    ).toBe(90);
  });
});
