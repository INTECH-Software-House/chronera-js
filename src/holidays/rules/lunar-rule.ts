import {
  getEastAsianLunarDate,
  getEastAsianSolarTermDate,
} from "../../core/chinese-lunar.js";
import { addDays } from "../../operations/convenience.js";
import { applyObservedRoll } from "./fixed-rule.js";

import type {
  CountryCode,
  LunarHolidayRule,
  PublicHoliday,
  SolarTermHolidayRule,
} from "../types.js";

/**
 * Evaluates an East Asian Lunisolar holiday rule (Chinese New Year, Tết, Seollal,
 * Chuseok, Mid-Autumn, Dragon Boat, Vesak, Buddha's Birthday, Hung Kings, Chung Yeung).
 */
export function evaluateLunarRule(
  rule: LunarHolidayRule,
  year: number,
  country: CountryCode | (string & {}),
  includeObserved = true,
): readonly PublicHoliday[] {
  if (rule.validFromYear && year < rule.validFromYear) return [];
  if (rule.validUntilYear && year > rule.validUntilYear) return [];

  const anchor = getEastAsianLunarDate(
    year,
    rule.lunarMonth,
    rule.lunarDay,
    rule.utcOffsetHours ?? 8,
  );
  if (!anchor) return [];

  const startOffset = rule.offsetDays ?? 0;
  const duration = rule.durationDays ?? 1;
  const results: PublicHoliday[] = [];

  for (let i = 0; i < duration; i++) {
    const dayDate = addDays(anchor, startOffset + i);
    const id = duration > 1 ? `${rule.id}-day-${i + 1}` : rule.id;
    const name = duration > 1 ? `${rule.name} (Day ${i + 1})` : rule.name;
    const nameEn = duration > 1 ? `${rule.nameEn} (Day ${i + 1})` : rule.nameEn;

    results.push({
      id,
      date: dayDate,
      name,
      nameEn,
      country,
      isObserved: false,
    });

    if (includeObserved && rule.observed && rule.observed !== "none") {
      const obsDate = applyObservedRoll(dayDate, rule.observed);
      if (obsDate) {
        results.push({
          id: `${id}-observed`,
          date: obsDate,
          name: `${name} (Observed)`,
          nameEn: `${nameEn} (Observed)`,
          country,
          isObserved: true,
          originalDate: dayDate,
        });
      }
    }
  }

  return results;
}

/**
 * Evaluates an East Asian Solar Term holiday rule (e.g., Qingming Festival / 清明節 at 15° solar longitude).
 */
export function evaluateSolarTermRule(
  rule: SolarTermHolidayRule,
  year: number,
  country: CountryCode | (string & {}),
  includeObserved = true,
): readonly PublicHoliday[] {
  if (rule.validFromYear && year < rule.validFromYear) return [];
  if (rule.validUntilYear && year > rule.validUntilYear) return [];

  const date = getEastAsianSolarTermDate(
    year,
    rule.longitudeDegrees,
    rule.utcOffsetHours ?? 8,
  );
  const results: PublicHoliday[] = [
    {
      id: rule.id,
      date,
      name: rule.name,
      nameEn: rule.nameEn,
      country,
      isObserved: false,
    },
  ];

  if (includeObserved && rule.observed && rule.observed !== "none") {
    const obsDate = applyObservedRoll(date, rule.observed);
    if (obsDate) {
      results.push({
        id: `${rule.id}-observed`,
        date: obsDate,
        name: `${rule.name} (Observed)`,
        nameEn: `${rule.nameEn} (Observed)`,
        country,
        isObserved: true,
        originalDate: date,
      });
    }
  }

  return results;
}
