import { BoundedLRU } from "../runtime/bounded-lru.js";
import { BUILT_IN_HOLIDAYS, thailandBankHolidays } from "./countries/index.js";
import { evaluateRule } from "./rules/index.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { localDate } from "../core/local-date.js";
import { ChroneraError } from "../errors/errors.js";
import { addDays, getAbsoluteDay } from "../operations/convenience.js";

import type { LocalDate } from "../public-types.js";
import type {
  CountryCode,
  HolidayCalendar,
  PublicHoliday,
  HolidayOptions,
} from "./types.js";

export type CustomHolidayInput =
  | LocalDate
  | string
  | {
      readonly date: LocalDate | string;
      readonly name?: string;
      readonly nameEn?: string;
      readonly id?: string;
      readonly isObserved?: boolean;
    };

const holidayCache = new BoundedLRU<readonly PublicHoliday[]>(128);
const customCalendars = new Map<string, HolidayCalendar>();
const customHolidayOverrides = new Map<string, PublicHoliday[]>();
const excludedHolidayDates = new Map<string, Set<number>>();

const SPECIAL_CALENDARS: Record<string, HolidayCalendar> = {
  "TH-BOT": thailandBankHolidays,
  "TH-BANK": thailandBankHolidays,
};

function normalizeCountryCode(code: string): string {
  const upper = code.toUpperCase();
  return upper === "TH-BANK" ? "TH-BOT" : upper;
}

function toDateKey(d: LocalDate): number {
  return d.year * 10000 + d.month * 100 + d.day;
}

function parseHolidayDateInput(input: LocalDate | string): LocalDate {
  if (typeof input !== "string") return input;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (!m) {
    throw new ChroneraError(
      "CHRONERA_INVALID_DATE",
      `Invalid custom holiday date string "${input}". Expected YYYY-MM-DD.`,
    );
  }
  return localDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

/**
 * Clears all cached annual holiday lookups (optionally scoped conceptually by rebuilding).
 */
export function clearHolidayCache(): void {
  holidayCache.clear();
}

/**
 * Registers a custom or corporate holiday calendar.
 */
export function registerHolidayCalendar(calendar: HolidayCalendar): void {
  customCalendars.set(normalizeCountryCode(calendar.country), calendar);
  holidayCache.clear();
}

/**
 * Registers extra statutory, Cabinet (มติ ครม.), Bank of Thailand (ธปท.), or corporate holidays
 * for an existing calendar country code (e.g. `"TH"`, `"TH-BOT"`, `"US"`).
 * Automatically invalidates the holiday cache so `isBusinessDay`, `addBankBusinessDays`,
 * `getTaxFilingDeadline`, and `thai.payday` immediately honor the registered dates.
 */
export function registerCustomHolidays(
  country: CountryCode | string,
  holidays: readonly CustomHolidayInput[],
): void {
  const key = normalizeCountryCode(country);
  const existing = customHolidayOverrides.get(key) ?? [];

  for (const entry of holidays) {
    const isObj =
      typeof entry === "object" && entry !== null && "date" in entry;
    const d = parseHolidayDateInput(isObj ? entry.date : entry);
    const idSlug = `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
    const holidayObj: PublicHoliday = {
      id:
        (isObj && entry.id) || `custom-override-${key.toLowerCase()}-${idSlug}`,
      date: d,
      name: (isObj && entry.name) || "วันหยุดพิเศษ / Special Holiday",
      nameEn: (isObj && entry.nameEn) || "Special Holiday",
      country: key,
      isObserved: (isObj && entry.isObserved) ?? false,
    };

    const existingIdx = existing.findIndex(
      (h) => toDateKey(h.date) === toDateKey(d),
    );
    if (existingIdx >= 0) {
      existing[existingIdx] = holidayObj;
    } else {
      existing.push(holidayObj);
    }
  }

  customHolidayOverrides.set(key, existing);
  holidayCache.clear();
}

/**
 * Excludes specific dates from a country's resolved holiday calendar (e.g. cancelled holidays
 * or special working Saturdays/overrides). Automatically invalidates the holiday cache.
 */
export function excludeHolidays(
  country: CountryCode | string,
  dates: readonly (LocalDate | string)[],
): void {
  const key = normalizeCountryCode(country);
  let set = excludedHolidayDates.get(key);
  if (!set) {
    set = new Set<number>();
    excludedHolidayDates.set(key, set);
  }
  for (const input of dates) {
    set.add(toDateKey(parseHolidayDateInput(input)));
  }
  holidayCache.clear();
}

/**
 * Clears custom holiday additions and exclusions for a specific country code, or all countries if omitted.
 */
export function clearCustomHolidays(country?: CountryCode | string): void {
  if (country === undefined) {
    customHolidayOverrides.clear();
    excludedHolidayDates.clear();
  } else {
    const key = normalizeCountryCode(country);
    customHolidayOverrides.delete(key);
    excludedHolidayDates.delete(key);
  }
  holidayCache.clear();
}

/**
 * Retrieves a holiday calendar by country code.
 */
export function getHolidayCalendar(
  countryCodeOrCalendar: CountryCode | string | HolidayCalendar,
): HolidayCalendar {
  if (
    typeof countryCodeOrCalendar === "object" &&
    countryCodeOrCalendar !== null
  ) {
    return countryCodeOrCalendar;
  }

  const code = countryCodeOrCalendar.toUpperCase() as CountryCode;
  const calendar =
    customCalendars.get(normalizeCountryCode(code)) ??
    SPECIAL_CALENDARS[code] ??
    BUILT_IN_HOLIDAYS[code];

  if (!calendar) {
    throw new ChroneraError(
      "CHRONERA_INVALID_LOCALE",
      `Holiday calendar for country code "${countryCodeOrCalendar}" is not supported. Supported codes: ${Object.keys(BUILT_IN_HOLIDAYS).join(", ")}.`,
    );
  }

  return calendar;
}

/**
 * Resolves substitution holiday collisions (e.g. Songkran Apr 14 Sat + Apr 15 Sun,
 * Asarnha Bucha Sunday followed by Khao Phansa Monday, UK Christmas/Boxing Day Sat/Sun)
 * so each weekend holiday gets a distinct non-holiday, non-weekend observed date.
 */
function resolveObservedCollisions(
  rawList: readonly PublicHoliday[],
  defaultWeekendDays: readonly number[] | undefined,
): PublicHoliday[] {
  const weekendSet = new Set(defaultWeekendDays ?? [6, 7]);
  const occupied = new Set<number>();
  const primary: PublicHoliday[] = [];
  const observed: PublicHoliday[] = [];

  for (const h of rawList) {
    if (h.isObserved) {
      observed.push(h);
    } else {
      primary.push(h);
      occupied.add(toDateKey(h.date));
    }
  }

  // Process observed holidays chronologically by their original holiday date
  observed.sort((a, b) => {
    const ka = a.originalDate ? toDateKey(a.originalDate) : toDateKey(a.date);
    const kb = b.originalDate ? toDateKey(b.originalDate) : toDateKey(b.date);
    return ka - kb || toDateKey(a.date) - toDateKey(b.date);
  });

  const resolvedObserved: PublicHoliday[] = [];
  for (const h of observed) {
    let candidate = h.date;
    const step =
      h.originalDate && getAbsoluteDay(h.date) < getAbsoluteDay(h.originalDate)
        ? -1
        : 1;

    while (
      occupied.has(toDateKey(candidate)) ||
      weekendSet.has(getIsoDayOfWeek(getAbsoluteDay(candidate)))
    ) {
      candidate = addDays(candidate, step);
    }

    occupied.add(toDateKey(candidate));
    resolvedObserved.push(
      toDateKey(candidate) === toDateKey(h.date)
        ? h
        : { ...h, date: candidate },
    );
  }

  return [...primary, ...resolvedObserved];
}

function isExcluded(
  h: PublicHoliday,
  excluded: Set<number> | undefined,
): boolean {
  if (!excluded || excluded.size === 0) return false;
  if (excluded.has(toDateKey(h.date))) return true;
  return (
    h.originalDate !== undefined && excluded.has(toDateKey(h.originalDate))
  );
}

/**
 * Resolves all public holidays for a given country and Gregorian year.
 * Uses bounded LRU caching for microsecond deterministic lookups.
 */
export function resolveAnnualHolidays(
  country: CountryCode | string | HolidayCalendar,
  year: number,
  options?: HolidayOptions,
): readonly PublicHoliday[] {
  const calendar = getHolidayCalendar(country);
  const countryKey = normalizeCountryCode(calendar.country);
  const includeObserved = options?.includeObserved ?? true;
  const cacheKey = `${countryKey}:${year}:${includeObserved}`;

  let holidays = holidayCache.get(cacheKey);

  if (!holidays) {
    const excluded = excludedHolidayDates.get(countryKey);
    const rawList: PublicHoliday[] = [];

    for (const rule of calendar.rules) {
      const evaluated = evaluateRule(
        rule,
        year,
        calendar.country,
        includeObserved,
      );
      for (const h of evaluated) {
        if (!isExcluded(h, excluded)) {
          rawList.push(h);
        }
      }
    }

    const overrides = customHolidayOverrides.get(countryKey);
    if (overrides) {
      for (const customH of overrides) {
        if (customH.date.year === year && !isExcluded(customH, excluded)) {
          rawList.push(customH);
        }
      }
    }

    const resolved = includeObserved
      ? resolveObservedCollisions(rawList, calendar.defaultWeekendDays)
      : rawList;

    const list =
      excluded && excluded.size > 0
        ? resolved.filter((h) => !isExcluded(h, excluded))
        : resolved;

    // Sort chronologically by date
    list.sort((a, b) => {
      if (a.date.year !== b.date.year) return a.date.year - b.date.year;
      if (a.date.month !== b.date.month) return a.date.month - b.date.month;
      return a.date.day - b.date.day;
    });

    holidays = Object.freeze(list);
    holidayCache.set(cacheKey, holidays);
  }

  if (options?.additionalHolidays && options.additionalHolidays.length > 0) {
    const combined = [...holidays];
    for (const [idx, addDate] of options.additionalHolidays.entries()) {
      combined.push({
        id: `custom-additional-${idx + 1}`,
        date: addDate,
        name: "วันหยุดพิเศษ / Additional Holiday",
        nameEn: "Additional Holiday",
        country: calendar.country,
        isObserved: false,
      });
    }
    combined.sort((a, b) => {
      if (a.date.year !== b.date.year) return a.date.year - b.date.year;
      if (a.date.month !== b.date.month) return a.date.month - b.date.month;
      return a.date.day - b.date.day;
    });
    return Object.freeze(combined);
  }

  return holidays;
}
