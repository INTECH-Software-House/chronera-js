import { absoluteDayFromGregorianFields } from "../core/absolute-day.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { localDate } from "../core/local-date.js";
import { ChroneraError } from "../errors/errors.js";
import { getHolidayCalendar } from "../holidays/registry.js";
import { addDays, diffInDays } from "./convenience.js";
import { getHolidayDetailsAll, getPublicHolidays } from "./holidays.js";
import { resolveThaiLocalDate } from "./thai-fiscal.js";

import type {
  HolidayCalendar,
  HolidayTarget,
  PublicHoliday,
} from "../holidays/types.js";
import type { DateOrCalendarDate, LocalDate } from "../public-types.js";
import type { BusinessDayConvention } from "./thai-banking.js";

export type JointDateInput = DateOrCalendarDate | LocalDate | Date | string;

export interface JointBusinessDayOptions {
  /** Include observed/substituted holidays when evaluating closures. Defaults to `true`. */
  readonly includeObserved?: boolean;
  /**
   * Optional explicit ISO weekday numbers (`1=Mon..7=Sun`) treated as weekends across all calendars.
   * When omitted, a day is considered a weekend if ANY calendar in `calendars` marks that weekday as a weekend.
   */
  readonly weekendDays?: readonly number[];
}

export interface JointHolidayMatch {
  readonly calendar: string;
  readonly holiday: PublicHoliday;
}

export interface JointAnnualHolidayEntry {
  readonly date: LocalDate;
  readonly isoDate: string;
  readonly calendars: readonly string[];
  readonly holidays: readonly JointHolidayMatch[];
}

export interface SettlementSkippedDay {
  readonly date: LocalDate;
  readonly isoDate: string;
  readonly reason: "weekend" | "holiday" | "weekend+holiday";
  readonly closedCalendars: readonly string[];
  readonly holidays: readonly JointHolidayMatch[];
}

export interface SettlementDateOptions extends JointBusinessDayOptions {
  /**
   * Roll convention used when `settlementDays === 0` and `tradeDate` is a non-business day.
   * Defaults to `"following"`.
   */
  readonly convention?: BusinessDayConvention;
}

export interface SettlementDateResult {
  readonly tradeDate: LocalDate;
  readonly settlementDate: LocalDate;
  readonly tradeIsoDate: string;
  readonly settlementIsoDate: string;
  readonly settlementDays: number;
  readonly calendarDaysElapsed: number;
  readonly calendars: readonly string[];
  readonly skippedDays: readonly SettlementSkippedDay[];
}

const DEFAULT_WEEKEND_DAYS: readonly number[] = [6, 7];

function formatIso(d: LocalDate): string {
  return `${String(d.year).padStart(4, "0")}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

function resolveJointDate(input: JointDateInput): LocalDate {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new ChroneraError("CHRONERA_INVALID_DATE", "Invalid JS Date.");
    }
    return localDate(
      input.getUTCFullYear(),
      input.getUTCMonth() + 1,
      input.getUTCDate(),
    );
  }
  return resolveThaiLocalDate(input);
}

function resolveCalendars(
  calendars: readonly HolidayTarget[],
): readonly { readonly label: string; readonly cal: HolidayCalendar }[] {
  if (!Array.isArray(calendars) || calendars.length === 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "At least one holiday calendar target is required for joint business day calculations.",
    );
  }
  const seen = new Set<string>();
  const resolved: { readonly label: string; readonly cal: HolidayCalendar }[] =
    [];
  for (const target of calendars) {
    const cal = getHolidayCalendar(target);
    const label =
      typeof target === "string"
        ? target.toUpperCase() === "TH-BANK"
          ? "TH-BOT"
          : target.toUpperCase()
        : String(cal.country);
    if (!seen.has(label)) {
      seen.add(label);
      resolved.push({ label, cal });
    }
  }
  return resolved;
}

interface DayClosureInspection {
  readonly isOpen: boolean;
  readonly reason: "open" | "weekend" | "holiday" | "weekend+holiday";
  readonly closedCalendars: readonly string[];
  readonly holidays: readonly JointHolidayMatch[];
}

function inspectJointDay(
  date: LocalDate,
  resolvedCalendars: readonly {
    readonly label: string;
    readonly cal: HolidayCalendar;
  }[],
  options: Readonly<JointBusinessDayOptions> = {},
): DayClosureInspection {
  const dow = getIsoDayOfWeek(
    absoluteDayFromGregorianFields(date.year, date.month, date.day),
  );
  const includeObserved = options.includeObserved ?? true;
  const overrideWeekends = options.weekendDays;

  const closedSet = new Set<string>();
  const holidays: JointHolidayMatch[] = [];
  let hasWeekend = false;
  let hasHoliday = false;

  for (const { label, cal } of resolvedCalendars) {
    const wknd =
      overrideWeekends ?? cal.defaultWeekendDays ?? DEFAULT_WEEKEND_DAYS;
    if (wknd.includes(dow)) {
      hasWeekend = true;
      closedSet.add(label);
    }

    const matches = getHolidayDetailsAll(date, [cal], { includeObserved });
    if (matches.length > 0) {
      hasHoliday = true;
      closedSet.add(label);
      for (const h of matches) {
        holidays.push({ calendar: label, holiday: h });
      }
    }
  }

  if (!hasWeekend && !hasHoliday) {
    return {
      isOpen: true,
      reason: "open",
      closedCalendars: [],
      holidays: [],
    };
  }

  return {
    isOpen: false,
    reason:
      hasWeekend && hasHoliday
        ? "weekend+holiday"
        : hasWeekend
          ? "weekend"
          : "holiday",
    closedCalendars: [...closedSet],
    holidays,
  };
}

/**
 * Returns `true` if `date` is an open business day across EVERY calendar in `calendars`
 * (honoring each market's statutory weekend days and public/bank holidays).
 */
export function isJointBusinessDay(
  date: JointDateInput,
  calendars: readonly HolidayTarget[],
  options: Readonly<JointBusinessDayOptions> = {},
): boolean {
  const ld = resolveJointDate(date);
  const resolved = resolveCalendars(calendars);
  return inspectJointDay(ld, resolved, options).isOpen;
}

/**
 * Returns every holiday across `calendars` that falls on `date`.
 */
export function getJointHolidaysOnDate(
  date: JointDateInput,
  calendars: readonly HolidayTarget[],
  options: Readonly<Pick<JointBusinessDayOptions, "includeObserved">> = {},
): readonly JointHolidayMatch[] {
  const ld = resolveJointDate(date);
  const resolved = resolveCalendars(calendars);
  const includeObserved = options.includeObserved ?? true;
  const matches: JointHolidayMatch[] = [];

  for (const { label, cal } of resolved) {
    for (const h of getHolidayDetailsAll(ld, [cal], { includeObserved })) {
      matches.push({ calendar: label, holiday: h });
    }
  }
  return matches;
}

/**
 * Returns the chronological union of holidays across all `calendars` for a given Gregorian `year`,
 * grouped by date so multi-market treasury and FX teams can audit closures across markets.
 */
export function getJointHolidays(
  year: number,
  calendars: readonly HolidayTarget[],
  options: Readonly<Pick<JointBusinessDayOptions, "includeObserved">> = {},
): readonly JointAnnualHolidayEntry[] {
  const resolved = resolveCalendars(calendars);
  const includeObserved = options.includeObserved ?? true;
  const byIso = new Map<
    string,
    {
      readonly date: LocalDate;
      readonly calendars: Set<string>;
      readonly holidays: JointHolidayMatch[];
    }
  >();

  for (const { label, cal } of resolved) {
    const annual = getPublicHolidays(year, cal, { includeObserved });
    for (const h of annual) {
      const iso = formatIso(h.date);
      let bucket = byIso.get(iso);
      if (!bucket) {
        bucket = {
          date: h.date,
          calendars: new Set<string>(),
          holidays: [],
        };
        byIso.set(iso, bucket);
      }
      bucket.calendars.add(label);
      bucket.holidays.push({ calendar: label, holiday: h });
    }
  }

  return [...byIso.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([isoDate, entry]) => ({
      date: entry.date,
      isoDate,
      calendars: [...entry.calendars],
      holidays: entry.holidays,
    }));
}

/**
 * Adds (or subtracts when negative) `amount` joint business days where ALL markets
 * in `calendars` are simultaneously open.
 */
export function addJointBusinessDays(
  date: JointDateInput,
  amount: number,
  calendars: readonly HolidayTarget[],
  options: Readonly<JointBusinessDayOptions> = {},
): LocalDate {
  if (!Number.isInteger(amount)) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Joint business days amount must be an integer; received ${amount}.`,
    );
  }
  const resolved = resolveCalendars(calendars);
  let cursor = resolveJointDate(date);
  if (amount === 0) return cursor;

  const step = amount > 0 ? 1 : -1;
  let remaining = Math.abs(amount);
  let guard = 0;
  const maxSteps = Math.max(400, remaining * 10 + 100);

  while (remaining > 0) {
    if (++guard > maxSteps) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        "Unable to resolve joint business day within safety horizon (all days closed).",
      );
    }
    cursor = addDays(cursor, step) as LocalDate;
    if (inspectJointDay(cursor, resolved, options).isOpen) {
      remaining--;
    }
  }

  return cursor;
}

/**
 * Counts signed joint business days strictly in `(start, end]` where ALL markets
 * in `calendars` are simultaneously open.
 */
export function diffInJointBusinessDays(
  start: JointDateInput,
  end: JointDateInput,
  calendars: readonly HolidayTarget[],
  options: Readonly<JointBusinessDayOptions> = {},
): number {
  const s = resolveJointDate(start);
  const e = resolveJointDate(end);
  const resolved = resolveCalendars(calendars);
  const calendarDiff = diffInDays(e, s);
  if (calendarDiff === 0) return 0;

  const step = calendarDiff > 0 ? 1 : -1;
  const totalDays = Math.abs(calendarDiff);
  let count = 0;
  let cursor = s;

  for (let i = 0; i < totalDays; i++) {
    cursor = addDays(cursor, step) as LocalDate;
    if (inspectJointDay(cursor, resolved, options).isOpen) {
      count += step;
    }
  }

  return count;
}

/**
 * Adjusts `date` across multiple joint calendars using a financial `BusinessDayConvention`.
 */
export function adjustJointBusinessDate(
  date: JointDateInput,
  calendars: readonly HolidayTarget[],
  convention: BusinessDayConvention = "modified-following",
  options: Readonly<JointBusinessDayOptions> = {},
): LocalDate {
  const ld = resolveJointDate(date);
  const resolved = resolveCalendars(calendars);

  if (convention === "unadjusted") {
    return ld;
  }
  if (inspectJointDay(ld, resolved, options).isOpen) {
    return ld;
  }

  if (convention === "preceding") {
    return addJointBusinessDays(ld, -1, calendars, options);
  }

  const nextOpen = addJointBusinessDays(ld, 1, calendars, options);
  if (
    convention === "modified-following" &&
    (nextOpen.month !== ld.month || nextOpen.year !== ld.year)
  ) {
    return addJointBusinessDays(ld, -1, calendars, options);
  }

  return nextOpen;
}

/**
 * Resolves a cross-border financial settlement date (`T+0`, `T+1`, `T+2`, `T+3`, ...)
 * across one or more market calendars (e.g. `["US", "TH-BOT"]` or `["SG", "MY", "GB"]`),
 * returning an audit trail of every skipped weekend or market holiday along the path.
 */
export function getSettlementDate(
  tradeDate: JointDateInput,
  settlementDays: number,
  calendars: readonly HolidayTarget[],
  options: Readonly<SettlementDateOptions> = {},
): SettlementDateResult {
  if (!Number.isInteger(settlementDays) || settlementDays < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `settlementDays must be a non-negative integer; received ${settlementDays}.`,
    );
  }

  const resolved = resolveCalendars(calendars);
  const calendarLabels = resolved.map((r) => r.label);
  const start = resolveJointDate(tradeDate);
  const skippedDays: SettlementSkippedDay[] = [];

  if (settlementDays === 0) {
    const convention = options.convention ?? "following";
    const settled = adjustJointBusinessDate(
      start,
      calendars,
      convention,
      options,
    );
    const delta = diffInDays(settled, start);
    if (delta !== 0) {
      const step = delta > 0 ? 1 : -1;
      let cur = start;
      for (let i = 0; i < Math.abs(delta); i++) {
        const info = inspectJointDay(cur, resolved, options);
        if (!info.isOpen && info.reason !== "open") {
          skippedDays.push({
            date: cur,
            isoDate: formatIso(cur),
            reason: info.reason,
            closedCalendars: info.closedCalendars,
            holidays: info.holidays,
          });
        }
        cur = addDays(cur, step) as LocalDate;
      }
    }
    return {
      tradeDate: start,
      settlementDate: settled,
      tradeIsoDate: formatIso(start),
      settlementIsoDate: formatIso(settled),
      settlementDays: 0,
      calendarDaysElapsed: delta,
      calendars: calendarLabels,
      skippedDays,
    };
  }

  let cursor = start;
  let counted = 0;
  let guard = 0;
  const maxSteps = Math.max(400, settlementDays * 10 + 100);

  while (counted < settlementDays) {
    if (++guard > maxSteps) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        "Unable to resolve settlement date within safety horizon (all days closed).",
      );
    }
    cursor = addDays(cursor, 1) as LocalDate;
    const info = inspectJointDay(cursor, resolved, options);
    if (info.isOpen) {
      counted++;
    } else if (info.reason !== "open") {
      skippedDays.push({
        date: cursor,
        isoDate: formatIso(cursor),
        reason: info.reason,
        closedCalendars: info.closedCalendars,
        holidays: info.holidays,
      });
    }
  }

  return {
    tradeDate: start,
    settlementDate: cursor,
    tradeIsoDate: formatIso(start),
    settlementIsoDate: formatIso(cursor),
    settlementDays,
    calendarDaysElapsed: diffInDays(cursor, start),
    calendars: calendarLabels,
    skippedDays,
  };
}
