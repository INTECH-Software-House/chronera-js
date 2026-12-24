import { gregorianFieldsFromAbsoluteDay } from "./absolute-day.js";
import { fromJulianDayNumber } from "./julian-day.js";
import { localDate } from "./local-date.js";
import { ChroneraError } from "../errors/errors.js";

import type { LocalDate } from "../public-types.js";

/**
 * Standard East Asian civil time-zone meridians for astronomical lunisolar calendars:
 * - `8`: UTC+8 — China (GB/T 33661), Hong Kong, Taiwan, Singapore, Malaysia, Indonesia
 * - `7`: UTC+7 — Vietnam (Âm lịch / Tết Nguyên Đán)
 * - `9`: UTC+9 — South Korea (음력 / Seollal / Chuseok)
 */
export type EastAsianLunarOffsetHours = 7 | 8 | 9;

export interface EastAsianLunarMonthInfo {
  readonly month: number; // 1..12
  readonly isLeap: boolean;
  readonly startJdn: number;
  readonly startDate: LocalDate;
  readonly lengthDays: number; // 29 or 30
}

const RAD = Math.PI / 180;
const LUNAR_YEAR_CACHE = new Map<string, readonly EastAsianLunarMonthInfo[]>();
const MAX_CACHE_ENTRIES = 128;

function jdnToLocalDate(jdn: number): LocalDate {
  const f = gregorianFieldsFromAbsoluteDay(fromJulianDayNumber(jdn));
  return localDate(f.year, f.month, f.day);
}

/**
 * Meeus *Astronomical Algorithms* Ch. 25 — Apparent geocentric solar ecliptic longitude (degrees 0..360).
 */
function apparentSolarLongitude(jde: number): number {
  const T = (jde - 2451545.0) / 36525.0;
  const T2 = T * T;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T2;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T2) * RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T2) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * RAD;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega);
  return ((lambda % 360) + 360) % 360;
}

/**
 * Espenak & Meeus polynomial approximation of Delta-T (TT - UT) in days for 1900–2150+.
 */
function deltaTDays(year: number): number {
  let dtSec: number;
  if (year < 1920) {
    const t = year - 1900;
    dtSec =
      -2.79 +
      1.494119 * t -
      0.0598939 * t * t +
      0.0061966 * t ** 3 -
      0.000197 * t ** 4;
  } else if (year < 1941) {
    const t = year - 1920;
    dtSec = 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * t ** 3;
  } else if (year < 1961) {
    const t = year - 1950;
    dtSec = 29.07 + 0.407 * t - (t * t) / 233 + t ** 3 / 2547;
  } else if (year < 1986) {
    const t = year - 1975;
    dtSec = 45.45 + 1.067 * t - (t * t) / 260 - t ** 3 / 718;
  } else if (year < 2005) {
    const t = year - 2000;
    dtSec =
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t ** 3 +
      0.000651814 * t ** 4 +
      0.00002373599 * t ** 5;
  } else if (year < 2050) {
    const t = year - 2000;
    dtSec = 62.92 + 0.32217 * t + 0.005589 * t * t;
  } else {
    const t = (year - 1820) / 100;
    dtSec = -20 + 32 * t * t - 0.5628 * (2150 - year);
  }
  return dtSec / 86400;
}

/**
 * Meeus *Astronomical Algorithms* Ch. 49 — True New Moon JDE for lunation `k` (`k = 0` near Jan 2000).
 */
function trueNewMoonJde(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const jde =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * RAD;
  const Mp =
    (201.5643 +
      385.81693528 * k +
      0.0107582 * T2 +
      0.00001238 * T3 -
      0.000000058 * T4) *
    RAD;
  const F =
    (160.7108 +
      390.67050284 * k -
      0.0016118 * T2 -
      0.00000227 * T3 +
      0.000000011 * T4) *
    RAD;
  const Om =
    (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * RAD;

  const corr =
    -0.4072 * Math.sin(Mp) +
    0.17241 * E * Math.sin(M) +
    0.01608 * Math.sin(2 * Mp) +
    0.01039 * Math.sin(2 * F) +
    0.00739 * E * Math.sin(Mp - M) -
    0.00514 * E * Math.sin(Mp + M) +
    0.00208 * E * E * Math.sin(2 * M) -
    0.00111 * Math.sin(Mp - 2 * F) -
    0.00057 * Math.sin(Mp + 2 * F) +
    0.00056 * E * Math.sin(2 * Mp + M) -
    0.00042 * Math.sin(3 * Mp) +
    0.00042 * E * Math.sin(M + 2 * F) +
    0.00038 * E * Math.sin(M - 2 * F) -
    0.00024 * E * Math.sin(2 * Mp - M) -
    0.00017 * Math.sin(Om) -
    0.00007 * Math.sin(Mp + 2 * M) +
    0.00004 * Math.sin(2 * Mp - 2 * F) +
    0.00004 * Math.sin(3 * M) +
    0.00003 * Math.sin(Mp + M - 2 * F) +
    0.00003 * Math.sin(2 * Mp + 2 * F) -
    0.00003 * Math.sin(Mp + M + 2 * F) +
    0.00003 * Math.sin(Mp - M + 2 * F) -
    0.00002 * Math.sin(Mp - M - 2 * F) -
    0.00002 * Math.sin(3 * Mp + M) +
    0.00002 * Math.sin(4 * Mp);

  const A1 = (299.77 + 0.107408 * k - 0.009173 * T2) * RAD;
  const A2 = (251.88 + 0.016321 * k) * RAD;
  const A3 = (251.83 + 26.651886 * k) * RAD;
  const A4 = (349.42 + 36.412478 * k) * RAD;
  const A5 = (84.66 + 18.206239 * k) * RAD;
  const A6 = (141.74 + 53.303771 * k) * RAD;
  const A7 = (207.14 + 2.453732 * k) * RAD;
  const A8 = (154.84 + 7.30686 * k) * RAD;
  const A9 = (34.52 + 27.261239 * k) * RAD;
  const A10 = (207.19 + 0.121824 * k) * RAD;
  const A11 = (291.34 + 1.844379 * k) * RAD;
  const A12 = (161.72 + 24.198154 * k) * RAD;
  const A13 = (239.56 + 25.513099 * k) * RAD;
  const A14 = (331.55 + 3.592518 * k) * RAD;

  const extra =
    0.000325 * Math.sin(A1) +
    0.000165 * Math.sin(A2) +
    0.000164 * Math.sin(A3) +
    0.000126 * Math.sin(A4) +
    0.00011 * Math.sin(A5) +
    0.000062 * Math.sin(A6) +
    0.00006 * Math.sin(A7) +
    0.000056 * Math.sin(A8) +
    0.000047 * Math.sin(A9) +
    0.000042 * Math.sin(A10) +
    0.00004 * Math.sin(A11) +
    0.000037 * Math.sin(A12) +
    0.000035 * Math.sin(A13) +
    0.000023 * Math.sin(A14);

  return jde + corr + extra;
}

function jdeToLocalJdn(
  jde: number,
  yearApprox: number,
  utcOffsetHours: EastAsianLunarOffsetHours,
): number {
  const jdUt = jde - deltaTDays(yearApprox);
  return Math.floor(jdUt + 0.5 + utcOffsetHours / 24);
}

function findSolarTermJde(
  targetLongitudeDeg: number,
  roughJde: number,
): number {
  let jde = roughJde;
  for (let i = 0; i < 6; i++) {
    let diff = apparentSolarLongitude(jde) - targetLongitudeDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    jde -= (diff / 360) * 365.2422;
  }
  return jde;
}

function majorSolarTermIndex(
  jdn: number,
  yearApprox: number,
  utcOffsetHours: EastAsianLunarOffsetHours,
): number {
  const jde = jdn - 0.5 - utcOffsetHours / 24 + deltaTDays(yearApprox);
  return Math.floor(apparentSolarLongitude(jde) / 30);
}

function findLunarMonth11(
  year: number,
  utcOffsetHours: EastAsianLunarOffsetHours,
): { readonly k: number; readonly jdn: number } {
  const wsRough = 2451545 + (year - 2000) * 365.2422 + 355;
  const wsJde = findSolarTermJde(270, wsRough);
  const wsJdn = jdeToLocalJdn(wsJde, year, utcOffsetHours);
  let k = Math.floor((wsJde - 2451550.09766) / 29.530588861) + 1;
  while (jdeToLocalJdn(trueNewMoonJde(k), year, utcOffsetHours) > wsJdn) {
    k--;
  }
  return { k, jdn: jdeToLocalJdn(trueNewMoonJde(k), year, utcOffsetHours) };
}

/**
 * Computes all lunar months (12 regular + optional leap month via the no-major-solar-term rule)
 * spanning the Sui cycle ending at Month 11 of `gregorianYear`.
 */
export function getEastAsianLunarYearMonths(
  gregorianYear: number,
  utcOffsetHours: EastAsianLunarOffsetHours = 8,
): readonly EastAsianLunarMonthInfo[] {
  const cacheKey = `${gregorianYear}:${utcOffsetHours}`;
  const cached = LUNAR_YEAR_CACHE.get(cacheKey);
  if (cached) return cached;

  const m11Prev = findLunarMonth11(gregorianYear - 1, utcOffsetHours);
  const m11Curr = findLunarMonth11(gregorianYear, utcOffsetHours);
  const numMonths = m11Curr.k - m11Prev.k;

  const starts: number[] = [];
  for (let i = 0; i <= numMonths; i++) {
    starts.push(
      jdeToLocalJdn(
        trueNewMoonJde(m11Prev.k + i),
        gregorianYear,
        utcOffsetHours,
      ),
    );
  }

  let leapIdx = -1;
  if (numMonths === 13) {
    for (let i = 1; i < 13; i++) {
      const s0 = majorSolarTermIndex(starts[i]!, gregorianYear, utcOffsetHours);
      const s1 = majorSolarTermIndex(
        starts[i + 1]!,
        gregorianYear,
        utcOffsetHours,
      );
      if (s0 === s1) {
        leapIdx = i;
        break;
      }
    }
  }

  const months: EastAsianLunarMonthInfo[] = [];
  let mNum = 11;
  for (let i = 0; i < numMonths; i++) {
    const startJdn = starts[i]!;
    const lengthDays = starts[i + 1]! - startJdn;
    const isLeap = i === leapIdx;
    if (isLeap) {
      const prevMonth = months[months.length - 1]!.month;
      months.push({
        month: prevMonth,
        isLeap: true,
        startJdn,
        startDate: jdnToLocalDate(startJdn),
        lengthDays,
      });
    } else {
      months.push({
        month: mNum,
        isLeap: false,
        startJdn,
        startDate: jdnToLocalDate(startJdn),
        lengthDays,
      });
      mNum = (mNum % 12) + 1;
    }
  }

  if (LUNAR_YEAR_CACHE.size >= MAX_CACHE_ENTRIES) {
    LUNAR_YEAR_CACHE.clear();
  }
  LUNAR_YEAR_CACHE.set(cacheKey, months);
  return months;
}

/**
 * Resolves a regular (non-leap) East Asian lunisolar `(lunarMonth, lunarDay)` falling within
 * `gregorianYear` at the given meridian (`UTC+8` default, `UTC+7` Vietnam, `UTC+9` South Korea).
 */
export function getEastAsianLunarDate(
  gregorianYear: number,
  lunarMonth: number,
  lunarDay: number,
  utcOffsetHours: EastAsianLunarOffsetHours = 8,
): LocalDate | null {
  if (
    !Number.isInteger(lunarMonth) ||
    lunarMonth < 1 ||
    lunarMonth > 12 ||
    !Number.isInteger(lunarDay) ||
    lunarDay < 1 ||
    lunarDay > 30
  ) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Invalid East Asian lunar month/day: (${lunarMonth}, ${lunarDay}).`,
    );
  }

  for (const suiYear of [gregorianYear, gregorianYear + 1]) {
    const months = getEastAsianLunarYearMonths(suiYear, utcOffsetHours);
    for (const m of months) {
      if (!m.isLeap && m.month === lunarMonth) {
        const clampedDay = Math.min(lunarDay, m.lengthDays);
        const ld = jdnToLocalDate(m.startJdn + (clampedDay - 1));
        if (ld.year === gregorianYear) {
          return ld;
        }
      }
    }
  }
  return null;
}

/**
 * Computes the civil `LocalDate` when the Sun reaches apparent ecliptic longitude `longitudeDegrees`
 * in `gregorianYear` (e.g., `15°` = Qingming / 清明節 / Ching Ming, `270°` = Winter Solstice / 冬至).
 */
export function getEastAsianSolarTermDate(
  gregorianYear: number,
  longitudeDegrees: number,
  utcOffsetHours: EastAsianLunarOffsetHours = 8,
): LocalDate {
  if (!Number.isFinite(longitudeDegrees)) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Invalid solar term longitude: ${longitudeDegrees}.`,
    );
  }
  const normLon = ((longitudeDegrees % 360) + 360) % 360;
  // Vernal equinox (0 deg) is near March 20 (~day 79 of year); Jan 1 is ~280 deg
  const daysFromVernal = (normLon / 360) * 365.2422;
  const dayOfYearApprox = (79 + daysFromVernal) % 365.2422;
  const jan1Jde = 2451545.0 + (gregorianYear - 2000) * 365.2422;
  const roughJde = jan1Jde + dayOfYearApprox;
  const exactJde = findSolarTermJde(normLon, roughJde);
  const jdn = jdeToLocalJdn(exactJde, gregorianYear, utcOffsetHours);
  return jdnToLocalDate(jdn);
}
