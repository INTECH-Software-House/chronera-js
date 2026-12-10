import { gregorianFieldsFromAbsoluteDay } from "./absolute-day.js";
import { fromJulianDayNumber } from "./julian-day.js";

export interface SuriyayatraLunarPosition {
  readonly lunarMonth: number;
  readonly isLeapMonth: boolean;
  readonly isLeapMonthYear: boolean;
  readonly isExtraDayYear: boolean;
  readonly monthLength: 29 | 30;
  readonly dayInMonth: number; // 1..30
}

export interface SuriyayatraBuddhistHolidayDates {
  readonly makhaBucha: [month: number, day: number];
  readonly visakhaBucha: [month: number, day: number];
  readonly asarnhaBucha: [month: number, day: number];
  readonly khaoPhansa: [month: number, day: number];
}

// Anchored at BE 2563 (CE 2019/2020) เดือนอ้าย ขึ้น 1 ค่ำ (2019-11-27, JDN 2458815)
const ANCHOR_CE_YEAR = 2020;
const ANCHOR_MONTH1_DAY1_JDN = 2458815;

// 19-year Suriyayatra Adhikamasa remainders mod 19 on Chulasakarat year (ce - 638)
const ADHIKAMASA_REMAINDERS = new Set([1, 4, 6, 9, 12, 15, 17]);

/** Returns true if the Thai lunar year ending in the given Gregorian year has a leap 8th month (อธิกมาส — 384 days). */
export function isAdhikamasaYear(ceYear: number): boolean {
  const c = ceYear - 638;
  return ADHIKAMASA_REMAINDERS.has(((c % 19) + 19) % 19);
}

function rawAvoman(ceYear: number): number {
  const c = ceYear - 638;
  const h = Math.floor((292207 * c + 373) / 800) + 1;
  return (11 * h + 650) % 692;
}

/** Returns true if the Thai lunar year adds a 30th day to Month 7 (อธิกวาร — 355 days). */
export function isAdhikavaraYear(ceYear: number): boolean {
  if (isAdhikamasaYear(ceYear)) return false;
  return (
    rawAvoman(ceYear) < 127 ||
    (isAdhikamasaYear(ceYear - 1) && rawAvoman(ceYear - 1) < 127)
  );
}

/** Returns total days in the Thai Suriyayatra lunar year (354, 355, or 384). */
export function getThaiLunarYearLength(ceYear: number): 354 | 355 | 384 {
  if (isAdhikamasaYear(ceYear)) return 384;
  return isAdhikavaraYear(ceYear) ? 355 : 354;
}

function getSuriyayatraYearStartJdn(ceYear: number): number {
  let year = ANCHOR_CE_YEAR;
  let yearStartJdn = ANCHOR_MONTH1_DAY1_JDN;
  while (year < ceYear) {
    yearStartJdn += getThaiLunarYearLength(year);
    year++;
  }
  while (year > ceYear) {
    year--;
    yearStartJdn -= getThaiLunarYearLength(year);
  }
  return yearStartJdn;
}

/** Resolves exact Thai Suriyayatra lunar month and day-in-month for any Julian Day Number. */
export function resolveSuriyayatraPosition(
  jdn: number,
): SuriyayatraLunarPosition {
  let year = ANCHOR_CE_YEAR;
  let yearStartJdn = ANCHOR_MONTH1_DAY1_JDN;

  if (jdn >= yearStartJdn) {
    while (jdn >= yearStartJdn + getThaiLunarYearLength(year)) {
      yearStartJdn += getThaiLunarYearLength(year);
      year++;
    }
  } else {
    while (jdn < yearStartJdn) {
      year--;
      yearStartJdn -= getThaiLunarYearLength(year);
    }
  }

  const isLeapMonthYear = isAdhikamasaYear(year);
  const isExtraDayYear = isAdhikavaraYear(year);
  let remaining = jdn - yearStartJdn;

  for (let m = 1; m <= 12; m++) {
    if (m === 8 && isLeapMonthYear) {
      if (remaining < 30) {
        return {
          lunarMonth: 8,
          isLeapMonth: false,
          isLeapMonthYear,
          isExtraDayYear,
          monthLength: 30,
          dayInMonth: remaining + 1,
        };
      }
      remaining -= 30;
      if (remaining < 30) {
        return {
          lunarMonth: 8,
          isLeapMonth: true,
          isLeapMonthYear,
          isExtraDayYear,
          monthLength: 30,
          dayInMonth: remaining + 1,
        };
      }
      remaining -= 30;
      continue;
    }

    const len: 29 | 30 = m % 2 === 0 || (m === 7 && isExtraDayYear) ? 30 : 29;
    if (remaining < len) {
      return {
        lunarMonth: m,
        isLeapMonth: false,
        isLeapMonthYear,
        isExtraDayYear,
        monthLength: len,
        dayInMonth: remaining + 1,
      };
    }
    remaining -= len;
  }

  return {
    lunarMonth: 12,
    isLeapMonth: false,
    isLeapMonthYear,
    isExtraDayYear,
    monthLength: 30,
    dayInMonth: 30,
  };
}

function jdnToMonthDay(jdn: number): [month: number, day: number] {
  const { month, day } = gregorianFieldsFromAbsoluteDay(
    fromJulianDayNumber(jdn),
  );
  return [month, day];
}

/**
 * Computes Buddhist lunar statutory holiday Gregorian dates (Makha Bucha, Visakha Bucha,
 * Asarnha Bucha, and Khao Phansa) in O(1) time for ANY Gregorian year using the
 * Thai Suriyayatra lunisolar canon (handling Adhikamasa and Adhikavara shifts automatically).
 */
export function calculateSuriyayatraBuddhistHolidayDates(
  ceYear: number,
): SuriyayatraBuddhistHolidayDates {
  const yearStartJdn = getSuriyayatraYearStartJdn(ceYear);
  const isLeap = isAdhikamasaYear(ceYear);
  const extraDay = isAdhikavaraYear(ceYear) ? 1 : 0;

  // Normal year: Makha=Month 3(+73), Visakha=Month 6(+161), Asarnha=Month 8(+220+extra)
  // Adhikamasa year: Makha=Month 4(+102), Visakha=Month 7(+191), Asarnha=Second Month 8(+250)
  const makhaJdn = yearStartJdn + (isLeap ? 102 : 73);
  const visakhaJdn = yearStartJdn + (isLeap ? 191 : 161);
  const asarnhaJdn = yearStartJdn + (isLeap ? 250 : 220 + extraDay);
  const khaoPhansaJdn = asarnhaJdn + 1;

  return {
    makhaBucha: jdnToMonthDay(makhaJdn),
    visakhaBucha: jdnToMonthDay(visakhaJdn),
    asarnhaBucha: jdnToMonthDay(asarnhaJdn),
    khaoPhansa: jdnToMonthDay(khaoPhansaJdn),
  };
}
