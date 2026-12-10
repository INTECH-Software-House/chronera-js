import { localDate } from "../../core/local-date.js";
import { getIsoDayOfWeek } from "../../core/iso-week.js";
import { calculateSuriyayatraBuddhistHolidayDates } from "../../core/thai-suriyayatra.js";
import { addDays, getAbsoluteDay } from "../../operations/convenience.js";

import type { FixedHolidayRule, HolidayRule, PublicHoliday } from "../types.js";

export interface ThaiLunarHolidayDef {
  readonly makhaBucha: [month: number, day: number];
  readonly visakhaBucha: [month: number, day: number];
  readonly asarnhaBucha: [month: number, day: number];
  readonly khaoPhansa: [month: number, day: number];
  readonly royalPloughing?: [month: number, day: number];
}

/**
 * Astronomical and Royal Gazette verified Thai Buddhist lunar and royal ceremony dates (2020-2035).
 * Years outside this table automatically fall back to `calculateSuriyayatraBuddhistHolidayDates(year)`.
 */
export const THAI_LUNAR_HOLIDAYS_TABLE: Record<number, ThaiLunarHolidayDef> = {
  2020: {
    makhaBucha: [2, 8],
    visakhaBucha: [5, 6],
    asarnhaBucha: [7, 5],
    khaoPhansa: [7, 6],
    royalPloughing: [5, 11],
  },
  2021: {
    makhaBucha: [2, 26],
    visakhaBucha: [5, 26],
    asarnhaBucha: [7, 24],
    khaoPhansa: [7, 25],
    royalPloughing: [5, 10],
  },
  2022: {
    makhaBucha: [2, 16],
    visakhaBucha: [5, 15],
    asarnhaBucha: [7, 13],
    khaoPhansa: [7, 14],
    royalPloughing: [5, 13],
  },
  2023: {
    makhaBucha: [3, 6],
    visakhaBucha: [6, 3],
    asarnhaBucha: [8, 1],
    khaoPhansa: [8, 2],
    royalPloughing: [5, 17],
  },
  2024: {
    makhaBucha: [2, 24],
    visakhaBucha: [5, 22],
    asarnhaBucha: [7, 20],
    khaoPhansa: [7, 21],
    royalPloughing: [5, 10],
  },
  2025: {
    makhaBucha: [2, 12],
    visakhaBucha: [5, 11],
    asarnhaBucha: [7, 10],
    khaoPhansa: [7, 11],
    royalPloughing: [5, 9],
  },
  2026: {
    makhaBucha: [3, 3],
    visakhaBucha: [5, 31],
    asarnhaBucha: [7, 29],
    khaoPhansa: [7, 30],
    royalPloughing: [5, 11],
  },
  2027: {
    makhaBucha: [2, 21],
    visakhaBucha: [5, 20],
    asarnhaBucha: [7, 18],
    khaoPhansa: [7, 19],
    royalPloughing: [5, 10],
  },
  2028: {
    makhaBucha: [2, 10],
    visakhaBucha: [5, 8],
    asarnhaBucha: [7, 6],
    khaoPhansa: [7, 7],
    royalPloughing: [5, 8],
  },
  2029: {
    makhaBucha: [2, 27],
    visakhaBucha: [5, 27],
    asarnhaBucha: [7, 25],
    khaoPhansa: [7, 26],
    royalPloughing: [5, 11],
  },
  2030: {
    makhaBucha: [2, 17],
    visakhaBucha: [5, 16],
    asarnhaBucha: [7, 15],
    khaoPhansa: [7, 16],
    royalPloughing: [5, 10],
  },
  2031: {
    makhaBucha: [3, 8],
    visakhaBucha: [6, 5],
    asarnhaBucha: [8, 3],
    khaoPhansa: [8, 4],
    royalPloughing: [5, 9],
  },
  2032: {
    makhaBucha: [2, 26],
    visakhaBucha: [5, 24],
    asarnhaBucha: [7, 22],
    khaoPhansa: [7, 23],
    royalPloughing: [5, 10],
  },
  2033: {
    makhaBucha: [2, 14],
    visakhaBucha: [5, 13],
    asarnhaBucha: [7, 11],
    khaoPhansa: [7, 12],
    royalPloughing: [5, 10],
  },
  2034: {
    makhaBucha: [3, 4],
    visakhaBucha: [6, 1],
    asarnhaBucha: [7, 30],
    khaoPhansa: [7, 31],
    royalPloughing: [5, 11],
  },
  2035: {
    makhaBucha: [2, 22],
    visakhaBucha: [5, 21],
    asarnhaBucha: [7, 20],
    khaoPhansa: [7, 21],
    royalPloughing: [5, 10],
  },
};

/**
 * Resolves Thai Buddhist lunar holiday dates for ANY Gregorian year:
 * returns Royal Gazette verified entries for 2020–2035 and dynamically computes
 * Suriyayatra lunisolar dates for earlier or future years (e.g. 2036–2100+).
 */
export function resolveThaiLunarHolidaysForYear(
  year: number,
): ThaiLunarHolidayDef {
  return (
    THAI_LUNAR_HOLIDAYS_TABLE[year] ??
    calculateSuriyayatraBuddhistHolidayDates(year)
  );
}

export function evaluateThaiLunarHoliday(
  id: string,
  name: string,
  nameEn: string,
  month: number,
  day: number,
  year: number,
  country: string,
  includeObserved = true,
): readonly PublicHoliday[] {
  const originalDate = localDate(year, month, day);
  const results: PublicHoliday[] = [
    {
      id,
      date: originalDate,
      name,
      nameEn,
      country,
      isObserved: false,
    },
  ];

  if (includeObserved) {
    const abs = getAbsoluteDay(originalDate);
    const dow = getIsoDayOfWeek(abs); // 6 = Sat, 7 = Sun
    if (dow === 6 || dow === 7) {
      results.push({
        id: `${id}-observed`,
        date: addDays(originalDate, dow === 6 ? 2 : 1),
        name: `${name} (ชดเชย / Observed)`,
        nameEn: `${nameEn} (Observed)`,
        country,
        isObserved: true,
        originalDate,
      });
    }
  }

  return results;
}

type ThaiSharedFixedSpec = readonly [
  slug: string,
  month: number,
  day: number,
  name: string,
  nameEn: string,
  observed?: "weekend-to-monday" | "none",
  validFromYear?: number,
];

const THAI_FIXED_SPECS: readonly ThaiSharedFixedSpec[] = [
  ["new-year", 1, 1, "วันขึ้นปีใหม่", "New Year's Day"],
  ["chakri", 4, 6, "วันจักรี", "Chakri Memorial Day"],
  ["songkran-1", 4, 13, "วันสงกรานต์", "Songkran Festival Day 1"],
  ["songkran-2", 4, 14, "วันสงกรานต์", "Songkran Festival Day 2"],
  ["songkran-3", 4, 15, "วันสงกรานต์", "Songkran Festival Day 3"],
  ["labour", 5, 1, "วันแรงงานแห่งชาติ", "National Labour Day"],
  [
    "coronation",
    5,
    4,
    "วันฉัตรมงคล",
    "Coronation Day",
    "weekend-to-monday",
    2019,
  ],
  [
    "queen-birthday",
    6,
    3,
    "วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าสุทิดาฯ",
    "HM Queen Suthida's Birthday",
    "weekend-to-monday",
    2019,
  ],
  [
    "king-birthday",
    7,
    28,
    "วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว",
    "HM King Maha Vajiralongkorn's Birthday",
    "weekend-to-monday",
    2017,
  ],
  [
    "queen-mother-birthday",
    8,
    12,
    "วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง / วันแม่แห่งชาติ",
    "HM Queen Sirikit The Queen Mother's Birthday / National Mother's Day",
  ],
  [
    "king-memorial",
    10,
    13,
    "วันนวมินทรมหาราช",
    "King Bhumibol Adulyadej Memorial Day",
    "weekend-to-monday",
    2017,
  ],
  ["chulalongkorn", 10, 23, "วันปิยมหาราช", "Chulalongkorn Day"],
  [
    "king-father-birthday",
    12,
    5,
    "วันคล้ายวันพระบรมราชสมภพ ร.9 / วันพ่อแห่งชาติ",
    "King Bhumibol Adulyadej's Birthday / National Father's Day",
  ],
  ["constitution", 12, 10, "วันรัฐธรรมนูญ", "Constitution Day"],
  ["new-year-eve", 12, 31, "วันสิ้นปี", "New Year's Eve", "none"],
];

export function buildThaiSharedFixedRules(
  idPrefix: string,
): FixedHolidayRule[] {
  return THAI_FIXED_SPECS.map(
    ([slug, month, day, name, nameEn, observed, validFromYear]) => ({
      type: "fixed" as const,
      id: `${idPrefix}-${slug}`,
      month,
      day,
      name,
      nameEn,
      observed: observed ?? "weekend-to-monday",
      ...(validFromYear !== undefined ? { validFromYear } : {}),
    }),
  );
}

export function createThaiLunarRule(
  key: keyof ThaiLunarHolidayDef,
  id: string,
  name: string,
  nameEn: string,
  country: string,
): HolidayRule {
  return {
    type: "custom",
    id,
    name,
    nameEn,
    evaluate(
      year: number,
      includeObserved?: boolean,
    ): readonly PublicHoliday[] {
      const pair = resolveThaiLunarHolidaysForYear(year)[key];
      if (!pair) return [];
      return evaluateThaiLunarHoliday(
        id,
        name,
        nameEn,
        pair[0],
        pair[1],
        year,
        country,
        includeObserved ?? true,
      );
    },
  };
}
