import { daysInGregorianMonth } from "../core/gregorian-math.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import { localDate } from "../core/local-date.js";
import { ChroneraError } from "../errors/errors.js";
import { getNowDate } from "../runtime/clock.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "../runtime/timezone.js";
import { zonedFieldsToInstant } from "./business-hours.js";
import {
  addDays,
  addMonths,
  addYears,
  diffInDays,
  endOfMonth,
  getAbsoluteDay,
  startOfMonth,
} from "./convenience.js";
import {
  primitiveToLocalDate,
  resolvePrimitiveInput,
} from "./resolve-primitive.js";
import { getThaiFiscalYear } from "./thai-fiscal.js";

import type { Instant, LocalDate, TimeZoneId } from "../public-types.js";

export type DateRangePresetId =
  | "today"
  | "yesterday"
  | "last-7-days"
  | "last-30-days"
  | "last-90-days"
  | "this-week"
  | "last-week"
  | "this-month"
  | "last-month"
  | "this-quarter"
  | "last-quarter"
  | "mtd"
  | "qtd"
  | "ytd"
  | "this-thai-fiscal-year"
  | "last-thai-fiscal-year";

export interface DateRangePresetOptions {
  /** Reference instant or civil date. Defaults to active Chronera clock (`getNowDate()`). */
  readonly now?: Instant | Date | LocalDate | string | number;
  /** Target IANA time zone for resolving "today" and SQL half-open boundaries. Defaults to `"UTC"`. */
  readonly timeZone?: TimeZoneId;
  /** First day of week (`1` = ISO Monday, `7` = Sunday). Defaults to `1`. */
  readonly weekStartsOn?: 1 | 7;
}

export interface ResolvedDateRangeWindow {
  readonly timeZone: TimeZoneId;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly startIsoDate: string;
  readonly endIsoDate: string;
  /** Inclusive start timestamp (`00:00:00.000` in `timeZone` on `startDate`). */
  readonly startInstant: Instant;
  /** Exclusive end timestamp (`00:00:00.000` in `timeZone` on `endDate + 1 day`) for exact SQL `>= start AND < end`. */
  readonly endExclusiveInstant: Instant;
  /** Inclusive number of calendar days in `[startDate, endDate]`. */
  readonly dayCount: number;
}

export interface DateRangePresetResult extends ResolvedDateRangeWindow {
  readonly preset: DateRangePresetId;
}

export type PeriodComparisonMode = "previous-period" | "previous-year";

export interface PeriodComparisonResult {
  readonly mode: PeriodComparisonMode;
  readonly timeZone: TimeZoneId;
  readonly current: ResolvedDateRangeWindow;
  readonly previous: ResolvedDateRangeWindow;
}

export interface CustomDateRangeInput {
  readonly startDate: LocalDate | Date | string;
  readonly endDate: LocalDate | Date | string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

function formatIso(d: LocalDate): string {
  return `${String(d.year).padStart(4, "0")}-${pad2(d.month)}-${pad2(d.day)}`;
}

function resolveTodayInTimeZone(
  now: Instant | Date | LocalDate | string | number | undefined,
  timeZone: TimeZoneId,
): LocalDate {
  if (now === undefined) {
    const inst = instantFromEpochMilliseconds(getNowDate().getTime());
    const z = projectInstantToZonedFields(inst, timeZone);
    return localDate(z.year, z.month, z.day);
  }
  if (typeof now === "object" && now !== null && "kind" in now) {
    if (now.kind === "local-date") {
      return now;
    }
    if (now.kind === "instant") {
      const z = projectInstantToZonedFields(now, timeZone);
      return localDate(z.year, z.month, z.day);
    }
  }
  if (typeof now === "string" && /^\d{4}-\d{2}-\d{2}$/.test(now.trim())) {
    return primitiveToLocalDate(resolvePrimitiveInput(now.trim()));
  }
  let ms: number;
  if (typeof now === "number") {
    ms = now;
  } else if (now instanceof Date) {
    ms = now.getTime();
  } else if (typeof now === "string") {
    ms = Date.parse(now);
  } else {
    ms = Number.NaN;
  }
  if (!Number.isFinite(ms)) {
    throw new ChroneraError(
      "CHRONERA_INVALID_INSTANT",
      "Invalid reference now value for date range preset.",
    );
  }
  const z = projectInstantToZonedFields(
    instantFromEpochMilliseconds(ms),
    timeZone,
  );
  return localDate(z.year, z.month, z.day);
}

function startOfWeekLocal(d: LocalDate, weekStartsOn: 1 | 7): LocalDate {
  const dow = getIsoDayOfWeek(getAbsoluteDay(d)); // 1..7 (Mon..Sun)
  const offset = weekStartsOn === 7 ? dow % 7 : dow - 1;
  return addDays(d, -offset);
}

function startOfQuarterLocal(d: LocalDate): LocalDate {
  const qStartMonth = Math.floor((d.month - 1) / 3) * 3 + 1;
  return localDate(d.year, qStartMonth, 1);
}

function endOfQuarterLocal(d: LocalDate): LocalDate {
  const qEndMonth = Math.floor((d.month - 1) / 3) * 3 + 3;
  return localDate(d.year, qEndMonth, daysInGregorianMonth(d.year, qEndMonth));
}

function buildWindow(
  startDate: LocalDate,
  endDate: LocalDate,
  timeZone: TimeZoneId,
): ResolvedDateRangeWindow {
  const dayCount = diffInDays(endDate, startDate) + 1;
  if (dayCount <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "Range endDate cannot precede startDate.",
    );
  }
  const nextAfterEnd = addDays(endDate, 1);
  const startInstant = zonedFieldsToInstant(
    startDate.year,
    startDate.month,
    startDate.day,
    0,
    timeZone,
  );
  const endExclusiveInstant = zonedFieldsToInstant(
    nextAfterEnd.year,
    nextAfterEnd.month,
    nextAfterEnd.day,
    0,
    timeZone,
  );
  return {
    timeZone,
    startDate,
    endDate,
    startIsoDate: formatIso(startDate),
    endIsoDate: formatIso(endDate),
    startInstant,
    endExclusiveInstant,
    dayCount,
  };
}

/**
 * Resolves standard dashboard, analytics, BI, and Thai fiscal date range presets
 * into exact civil bounds (`[startDate, endDate]`) and timezone-aware half-open SQL instants
 * (`[startInstant, endExclusiveInstant)`).
 */
export function getDateRangePreset(
  preset: DateRangePresetId,
  options: Readonly<DateRangePresetOptions> = {},
): DateRangePresetResult {
  const timeZone = options.timeZone ?? "UTC";
  validateTimeZone(timeZone);
  const weekStartsOn = options.weekStartsOn ?? 1;
  const today = resolveTodayInTimeZone(options.now, timeZone);

  let startDate: LocalDate;
  let endDate: LocalDate;

  switch (preset) {
    case "today":
      startDate = today;
      endDate = today;
      break;
    case "yesterday": {
      const y = addDays(today, -1);
      startDate = y;
      endDate = y;
      break;
    }
    case "last-7-days":
      startDate = addDays(today, -6);
      endDate = today;
      break;
    case "last-30-days":
      startDate = addDays(today, -29);
      endDate = today;
      break;
    case "last-90-days":
      startDate = addDays(today, -89);
      endDate = today;
      break;
    case "this-week":
      startDate = startOfWeekLocal(today, weekStartsOn);
      endDate = addDays(startDate, 6);
      break;
    case "last-week": {
      const thisWeekStart = startOfWeekLocal(today, weekStartsOn);
      startDate = addDays(thisWeekStart, -7);
      endDate = addDays(thisWeekStart, -1);
      break;
    }
    case "this-month":
      startDate = startOfMonth(today);
      endDate = endOfMonth(today);
      break;
    case "last-month": {
      const prevMonthAnchor = addMonths(startOfMonth(today), -1);
      startDate = startOfMonth(prevMonthAnchor);
      endDate = endOfMonth(prevMonthAnchor);
      break;
    }
    case "this-quarter":
      startDate = startOfQuarterLocal(today);
      endDate = endOfQuarterLocal(today);
      break;
    case "last-quarter": {
      const prevQAnchor = addMonths(startOfQuarterLocal(today), -3);
      startDate = startOfQuarterLocal(prevQAnchor);
      endDate = endOfQuarterLocal(prevQAnchor);
      break;
    }
    case "mtd":
      startDate = startOfMonth(today);
      endDate = today;
      break;
    case "qtd":
      startDate = startOfQuarterLocal(today);
      endDate = today;
      break;
    case "ytd":
      startDate = localDate(today.year, 1, 1);
      endDate = today;
      break;
    case "this-thai-fiscal-year": {
      const fy = getThaiFiscalYear(today);
      startDate = fy.startDate;
      endDate = fy.endDate;
      break;
    }
    case "last-thai-fiscal-year": {
      const fy = getThaiFiscalYear(today);
      startDate = addYears(fy.startDate, -1, "constrain");
      endDate = addYears(fy.endDate, -1, "constrain");
      break;
    }
    default:
      throw new ChroneraError(
        "CHRONERA_UNSUPPORTED_OPERATION",
        `Unknown date range preset: "${String(preset)}".`,
      );
  }

  return {
    preset,
    ...buildWindow(startDate, endDate, timeZone),
  };
}

/**
 * Computes current vs comparison (`"previous-period"` or `"previous-year"`) windows
 * for dashboard KPIs, revenue deltas, and YoY/MoM/PoP analytics queries.
 */
export function comparePeriod(
  input: DateRangePresetId | Readonly<CustomDateRangeInput>,
  mode: PeriodComparisonMode = "previous-period",
  options: Readonly<DateRangePresetOptions> = {},
): PeriodComparisonResult {
  const timeZone = options.timeZone ?? "UTC";
  validateTimeZone(timeZone);

  let presetId: DateRangePresetId | null = null;
  let current: ResolvedDateRangeWindow;

  if (typeof input === "string") {
    presetId = input;
    const resolved = getDateRangePreset(input, options);
    current = {
      timeZone: resolved.timeZone,
      startDate: resolved.startDate,
      endDate: resolved.endDate,
      startIsoDate: resolved.startIsoDate,
      endIsoDate: resolved.endIsoDate,
      startInstant: resolved.startInstant,
      endExclusiveInstant: resolved.endExclusiveInstant,
      dayCount: resolved.dayCount,
    };
  } else {
    const start = primitiveToLocalDate(resolvePrimitiveInput(input.startDate));
    const end = primitiveToLocalDate(resolvePrimitiveInput(input.endDate));
    current = buildWindow(start, end, timeZone);
  }

  let prevStart: LocalDate;
  let prevEnd: LocalDate;

  if (mode === "previous-year") {
    prevStart = addYears(current.startDate, -1, "constrain");
    prevEnd = addYears(current.endDate, -1, "constrain");
  } else if (presetId === "this-month" || presetId === "last-month") {
    const prevMonthAnchor = addMonths(startOfMonth(current.startDate), -1);
    prevStart = startOfMonth(prevMonthAnchor);
    prevEnd = endOfMonth(prevMonthAnchor);
  } else if (presetId === "this-quarter" || presetId === "last-quarter") {
    const prevQAnchor = addMonths(startOfQuarterLocal(current.startDate), -3);
    prevStart = startOfQuarterLocal(prevQAnchor);
    prevEnd = endOfQuarterLocal(prevQAnchor);
  } else if (
    presetId === "this-thai-fiscal-year" ||
    presetId === "last-thai-fiscal-year"
  ) {
    prevStart = addYears(current.startDate, -1, "constrain");
    prevEnd = addYears(current.endDate, -1, "constrain");
  } else {
    prevEnd = addDays(current.startDate, -1);
    prevStart = addDays(prevEnd, -(current.dayCount - 1));
  }

  return {
    mode,
    timeZone,
    current,
    previous: buildWindow(prevStart, prevEnd, timeZone),
  };
}
