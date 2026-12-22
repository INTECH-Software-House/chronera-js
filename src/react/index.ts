import { useCallback, useEffect, useMemo, useState } from "react";
import { chronera, type Chronera } from "../chronera.js";
import { timeAgo, type TimeAgoOptions } from "../operations/relative-time.js";
import {
  generateMonthGrid,
  type MonthGridOptions,
  type MonthGridResult,
} from "../operations/calendar-grid.js";
import { isBusinessHour } from "../operations/business-hours.js";
import { isWeekend } from "../operations/business-days.js";
import { isPublicHoliday } from "../operations/holidays.js";
import {
  diffInDays,
  isAfter,
  isBefore,
  isSameDay,
} from "../operations/convenience.js";
import {
  getDateRangePreset,
  type DateRangePresetId,
} from "../operations/date-range-presets.js";
import {
  formatDurationClock,
  type DurationClockOptions,
} from "../format/format-duration-clock.js";
import {
  primitiveToInstant,
  primitiveToLocalDate,
  resolvePrimitiveInput,
} from "../operations/resolve-primitive.js";
import { getNowDate } from "../runtime/clock.js";

import type { HolidayTarget } from "../holidays/types.js";
import type {
  DateOrCalendarDate,
  Instant,
  LocalDate,
  TimeZoneId,
} from "../public-types.js";

export interface UseNowOptions {
  /** Refresh interval in milliseconds. Default: 1000 */
  readonly intervalMs?: number;
  /** Whether the timer is actively running. Default: true */
  readonly enabled?: boolean;
}

/**
 * React hook that returns an auto-updating reactive Chronera instance.
 *
 * @example
 * ```tsx
 * function Clock() {
 *   const now = useNow();
 *   return <div>{now.format("HH:mm:ss")}</div>;
 * }
 * ```
 */
export function useNow(options: UseNowOptions = {}): Chronera {
  const { intervalMs = 1000, enabled = true } = options;
  const [current, setCurrent] = useState<Chronera>(() => chronera());

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      setCurrent(chronera());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [enabled, intervalMs]);

  return current;
}

export interface UseTimeAgoOptions extends TimeAgoOptions {
  /** Optional custom refresh interval in milliseconds. If omitted, uses smart auto-scaling. */
  readonly intervalMs?: number;
}

/**
 * React hook that returns an auto-refreshing humanized relative time string (e.g., "3 นาทีที่แล้ว", "just now").
 * Automatically scales refresh intervals (seconds -> minutes -> hours) to prevent wasteful re-renders.
 *
 * @example
 * ```tsx
 * function Comment({ timestamp }: { timestamp: string }) {
 *   const relativeTime = useTimeAgo(timestamp, { locale: "th" });
 *   return <span>{relativeTime}</span>;
 * }
 * ```
 */
export function useTimeAgo(
  date:
    | Chronera
    | DateOrCalendarDate
    | Instant
    | Date
    | string
    | number
    | null
    | undefined,
  options: UseTimeAgoOptions = {},
): string {
  const { intervalMs, ...timeAgoOpts } = options;
  const [text, setText] = useState<string>(() => {
    if (date === null || date === undefined) return "";
    return timeAgo(date, timeAgoOpts);
  });

  useEffect(() => {
    if (date === null || date === undefined) {
      setText("");
      return;
    }

    const update = () => {
      setText(timeAgo(date, timeAgoOpts));
    };

    update();

    let effectiveInterval = intervalMs;
    if (!effectiveInterval) {
      try {
        const targetMs =
          typeof date === "number"
            ? date
            : typeof date === "string"
              ? new Date(date).getTime()
              : date instanceof Date
                ? date.getTime()
                : "toInstant" in date && typeof date.toInstant === "function"
                  ? date.toInstant().epochMilliseconds
                  : Date.now();

        const diffSec = Math.abs(Math.floor((Date.now() - targetMs) / 1000));
        if (diffSec < 60) {
          effectiveInterval = 2000;
        } else if (diffSec < 3600) {
          effectiveInterval = 30000;
        } else {
          effectiveInterval = 60000;
        }
      } catch {
        effectiveInterval = 10000;
      }
    }

    const timer = setInterval(update, effectiveInterval);
    return () => clearInterval(timer);
  }, [date, intervalMs, timeAgoOpts.locale, timeAgoOpts.compact]);

  return text;
}

export interface UseCalendarGridOptions extends MonthGridOptions {
  readonly year: number;
  readonly month: number;
}

/**
 * React hook that returns a memoized calendar month grid with cell states.
 *
 * @example
 * ```tsx
 * function DatePicker({ year, month }: { year: number; month: number }) {
 *   const grid = useCalendarGrid({ year, month, weekStartsOn: "sunday" });
 *   return <div>{grid.weeks.map(...)}</div>;
 * }
 * ```
 */
export function useCalendarGrid(
  options: UseCalendarGridOptions,
): MonthGridResult {
  const { year, month, ...gridOptions } = options;

  return useMemo(() => {
    return generateMonthGrid(year, month, gridOptions);
  }, [
    year,
    month,
    gridOptions.weekStartsOn,
    gridOptions.includePaddingDays,
    gridOptions.fixedSixWeeks,
  ]);
}

export interface UseCountdownOptions {
  readonly intervalMs?: number;
  readonly onFinish?: () => void;
}

export interface CountdownResult {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly milliseconds: number;
  readonly isExpired: boolean;
  readonly totalSeconds: number;
}

/**
 * React hook that provides an auto-updating countdown timer to a target date.
 */
export function useCountdown(
  targetDate: Chronera | DateOrCalendarDate | Instant | Date | string | number,
  options: UseCountdownOptions = {},
): CountdownResult {
  const { intervalMs = 1000, onFinish } = options;

  const targetEpoch = useMemo(() => {
    if (typeof targetDate === "number") return targetDate;
    if (typeof targetDate === "string") return new Date(targetDate).getTime();
    if (targetDate instanceof Date) return targetDate.getTime();
    if (
      "toInstant" in targetDate &&
      typeof targetDate.toInstant === "function"
    ) {
      return targetDate.toInstant().epochMilliseconds;
    }
    return primitiveToInstant(resolvePrimitiveInput(targetDate))
      .epochMilliseconds;
  }, [targetDate]);

  const calculate = (): CountdownResult => {
    const diff = targetEpoch - Date.now();
    if (diff <= 0) {
      return {
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
        isExpired: true,
        totalSeconds: 0,
      };
    }
    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const milliseconds = diff % 1000;

    return {
      days,
      hours,
      minutes,
      seconds,
      milliseconds,
      isExpired: false,
      totalSeconds: totalSec,
    };
  };

  const [state, setState] = useState<CountdownResult>(calculate);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = calculate();
      setState(next);
      if (next.isExpired) {
        clearInterval(timer);
        onFinish?.();
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [targetEpoch, intervalMs, onFinish]);

  return state;
}

/**
 * React hook that returns whether the current instant is within defined business hours.
 */
export function useBusinessHours(
  options: {
    readonly intervalMs?: number;
    readonly calendar?: string;
    readonly schedule?: Parameters<typeof isBusinessHour>[1];
  } = {},
): { readonly isOpen: boolean } {
  const { intervalMs = 60000, schedule } = options;
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      return isBusinessHour(getNowDate(), schedule);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const check = () => {
      try {
        setIsOpen(isBusinessHour(getNowDate(), schedule));
      } catch {
        setIsOpen(false);
      }
    };
    check();
    const timer = setInterval(check, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, schedule]);

  return { isOpen };
}

export interface UseElapsedTimeOptions extends DurationClockOptions {
  /** Refresh interval in milliseconds. Default: 1000 */
  readonly intervalMs?: number;
  /** Whether the stopwatch timer is running. Default: true */
  readonly enabled?: boolean;
}

/**
 * React hook returning a formatted live elapsed time string (`"01:02:05"` or `"3d 4h 12m"`)
 * since `startTime` using `formatDurationClock`.
 */
export function useElapsedTime(
  startTime: Chronera | Instant | Date | string | number,
  options: UseElapsedTimeOptions = {},
): { readonly elapsedMs: number; readonly formatted: string } {
  const { intervalMs = 1000, enabled = true, ...clockOptions } = options;

  const startMs = useMemo(() => {
    if (typeof startTime === "number") return startTime;
    if (typeof startTime === "string") return new Date(startTime).getTime();
    if (startTime instanceof Date) return startTime.getTime();
    if ("toInstant" in startTime && typeof startTime.toInstant === "function") {
      return startTime.toInstant().epochMilliseconds;
    }
    return primitiveToInstant(resolvePrimitiveInput(startTime))
      .epochMilliseconds;
  }, [startTime]);

  const compute = () => {
    const elapsedMs = Math.max(0, Date.now() - startMs);
    return {
      elapsedMs,
      formatted: formatDurationClock(elapsedMs, clockOptions),
    };
  };

  const [state, setState] = useState(compute);

  useEffect(() => {
    setState(compute());
    if (!enabled) return;
    const timer = setInterval(() => {
      setState(compute());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [startMs, enabled, intervalMs, clockOptions.format, clockOptions.locale]);

  return state;
}

export type DateRangeDateInput = LocalDate | Date | string;

export interface UseDateRangeOptions {
  readonly initialStart?: DateRangeDateInput | null;
  readonly initialEnd?: DateRangeDateInput | null;
  readonly initialPreset?: DateRangePresetId;
  readonly minDate?: DateRangeDateInput;
  readonly maxDate?: DateRangeDateInput;
  readonly disableWeekends?: boolean;
  readonly disabledHolidays?: HolidayTarget | readonly HolidayTarget[];
  readonly timeZone?: TimeZoneId;
  readonly weekStartsOn?: 1 | 7;
  readonly now?: Instant | Date | LocalDate | string | number;
}

export interface UseDateRangeResult {
  readonly start: LocalDate | null;
  readonly end: LocalDate | null;
  readonly activePreset: DateRangePresetId | null;
  readonly isComplete: boolean;
  readonly dayCount: number;
  readonly selectDate: (date: DateRangeDateInput) => void;
  readonly selectPreset: (preset: DateRangePresetId) => void;
  readonly setRange: (
    start: DateRangeDateInput | null,
    end: DateRangeDateInput | null,
  ) => void;
  readonly isDisabled: (date: DateRangeDateInput) => boolean;
  readonly isInRange: (date: DateRangeDateInput) => boolean;
  readonly isStart: (date: DateRangeDateInput) => boolean;
  readonly isEnd: (date: DateRangeDateInput) => boolean;
  readonly reset: () => void;
}

function toOptLocalDate(
  input: DateRangeDateInput | null | undefined,
): LocalDate | null {
  if (input === null || input === undefined) return null;
  return primitiveToLocalDate(resolvePrimitiveInput(input));
}

/**
 * Headless React hook for date range pickers with built-in dashboard presets,
 * min/max bounds, weekend blocking, and statutory holiday validation.
 */
export function useDateRange(
  options: Readonly<UseDateRangeOptions> = {},
): UseDateRangeResult {
  const minLd = useMemo(
    () => toOptLocalDate(options.minDate),
    [options.minDate],
  );
  const maxLd = useMemo(
    () => toOptLocalDate(options.maxDate),
    [options.maxDate],
  );

  const [range, setRangeState] = useState<{
    readonly start: LocalDate | null;
    readonly end: LocalDate | null;
    readonly activePreset: DateRangePresetId | null;
  }>(() => {
    if (options.initialPreset) {
      const presetRes = getDateRangePreset(options.initialPreset, {
        ...(options.timeZone !== undefined
          ? { timeZone: options.timeZone }
          : {}),
        ...(options.weekStartsOn !== undefined
          ? { weekStartsOn: options.weekStartsOn }
          : {}),
        ...(options.now !== undefined ? { now: options.now } : {}),
      });
      return {
        start: presetRes.startDate,
        end: presetRes.endDate,
        activePreset: options.initialPreset,
      };
    }
    return {
      start: toOptLocalDate(options.initialStart),
      end: toOptLocalDate(options.initialEnd),
      activePreset: null,
    };
  });

  const isDisabled = useCallback(
    (date: DateRangeDateInput): boolean => {
      const ld = primitiveToLocalDate(resolvePrimitiveInput(date));
      if (minLd && isBefore(ld, minLd)) return true;
      if (maxLd && isAfter(ld, maxLd)) return true;
      if (options.disableWeekends && isWeekend(ld)) return true;
      if (
        options.disabledHolidays &&
        isPublicHoliday(ld, options.disabledHolidays)
      ) {
        return true;
      }
      return false;
    },
    [minLd, maxLd, options.disableWeekends, options.disabledHolidays],
  );

  const selectDate = useCallback(
    (date: DateRangeDateInput): void => {
      if (isDisabled(date)) return;
      const ld = primitiveToLocalDate(resolvePrimitiveInput(date));
      setRangeState((prev) => {
        if (!prev.start || (prev.start && prev.end)) {
          return { start: ld, end: null, activePreset: null };
        }
        if (isBefore(ld, prev.start)) {
          return { start: ld, end: prev.start, activePreset: null };
        }
        return { start: prev.start, end: ld, activePreset: null };
      });
    },
    [isDisabled],
  );

  const selectPreset = useCallback(
    (preset: DateRangePresetId): void => {
      const res = getDateRangePreset(preset, {
        ...(options.timeZone !== undefined
          ? { timeZone: options.timeZone }
          : {}),
        ...(options.weekStartsOn !== undefined
          ? { weekStartsOn: options.weekStartsOn }
          : {}),
        ...(options.now !== undefined ? { now: options.now } : {}),
      });
      setRangeState({
        start: res.startDate,
        end: res.endDate,
        activePreset: preset,
      });
    },
    [options.timeZone, options.weekStartsOn, options.now],
  );

  const setRange = useCallback(
    (
      start: DateRangeDateInput | null,
      end: DateRangeDateInput | null,
    ): void => {
      const s = toOptLocalDate(start);
      const e = toOptLocalDate(end);
      if (s && e && isAfter(s, e)) {
        setRangeState({ start: e, end: s, activePreset: null });
      } else {
        setRangeState({ start: s, end: e, activePreset: null });
      }
    },
    [],
  );

  const reset = useCallback((): void => {
    setRangeState({ start: null, end: null, activePreset: null });
  }, []);

  const isStart = useCallback(
    (date: DateRangeDateInput): boolean => {
      if (!range.start) return false;
      return isSameDay(
        primitiveToLocalDate(resolvePrimitiveInput(date)),
        range.start,
      );
    },
    [range.start],
  );

  const isEnd = useCallback(
    (date: DateRangeDateInput): boolean => {
      if (!range.end) return false;
      return isSameDay(
        primitiveToLocalDate(resolvePrimitiveInput(date)),
        range.end,
      );
    },
    [range.end],
  );

  const isInRange = useCallback(
    (date: DateRangeDateInput): boolean => {
      if (!range.start) return false;
      const ld = primitiveToLocalDate(resolvePrimitiveInput(date));
      if (!range.end) return isSameDay(ld, range.start);
      return !isBefore(ld, range.start) && !isAfter(ld, range.end);
    },
    [range.start, range.end],
  );

  const isComplete = range.start !== null && range.end !== null;
  const dayCount =
    range.start && range.end ? diffInDays(range.end, range.start) + 1 : 0;

  return {
    start: range.start,
    end: range.end,
    activePreset: range.activePreset,
    isComplete,
    dayCount,
    selectDate,
    selectPreset,
    setRange,
    isDisabled,
    isInRange,
    isStart,
    isEnd,
    reset,
  };
}
