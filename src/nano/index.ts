import {
  absoluteDayFromGregorianFields,
  gregorianFieldsFromAbsoluteDay,
} from "../core/absolute-day.js";
import {
  daysInGregorianMonth,
  isGregorianLeapYear,
} from "../core/gregorian-math.js";
import {
  instantFromDate,
  instantFromEpochMilliseconds,
  instantFromEpochSeconds,
} from "../core/instant.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { localDate } from "../core/local-date.js";
import { ChroneraError } from "../errors/errors.js";
import {
  formatDurationClock,
  type DurationClockOptions,
} from "../format/format-duration-clock.js";

import type { Instant, LocalDate, SafeParseResult } from "../public-types.js";

const pad2 = (n: number): string => String(n).padStart(2, "0");
const pad4 = (n: number): string => String(n).padStart(4, "0");

/**
 * Strict, zero-rollover ISO `YYYY-MM-DD` parser with ultra-lightweight footprint (`@intech-software/chronera/nano`).
 */
export function parseIsoDate(input: string): LocalDate {
  if (typeof input !== "string") {
    throw new ChroneraError(
      "CHRONERA_PARSE_FAILED",
      `Expected ISO date string; received ${typeof input}.`,
    );
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (!m) {
    throw new ChroneraError(
      "CHRONERA_PARSE_FAILED",
      `Invalid ISO date "${input}". Expected YYYY-MM-DD.`,
    );
  }
  const year = Number.parseInt(m[1]!, 10);
  const month = Number.parseInt(m[2]!, 10);
  const day = Number.parseInt(m[3]!, 10);
  if (year === 0) {
    throw new ChroneraError(
      "CHRONERA_INVALID_DATE",
      "Year zero is not accepted in this civil-date API.",
    );
  }
  return localDate(year, month, day);
}

/**
 * Non-throwing strict ISO `YYYY-MM-DD` parser (`@intech-software/chronera/nano`).
 */
export function safeParseIsoDate(input: string): SafeParseResult<LocalDate> {
  try {
    return { success: true, value: parseIsoDate(input) };
  } catch (err) {
    if (err instanceof ChroneraError) {
      return {
        success: false,
        error: { code: err.code, message: err.message },
      };
    }
    throw err;
  }
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const abs = absoluteDayFromGregorianFields(date.year, date.month, date.day);
  const next = gregorianFieldsFromAbsoluteDay(abs + Math.trunc(days));
  return localDate(next.year, next.month, next.day);
}

export function subtractDays(date: LocalDate, days: number): LocalDate {
  return addDays(date, -days);
}

export function addMonths(date: LocalDate, months: number): LocalDate {
  const total = date.year * 12 + (date.month - 1) + Math.trunc(months);
  const nextYear = Math.floor(total / 12);
  const nextMonth = (((total % 12) + 12) % 12) + 1;
  const maxDay = daysInGregorianMonth(nextYear, nextMonth);
  return localDate(nextYear, nextMonth, Math.min(date.day, maxDay));
}

export function addYears(date: LocalDate, years: number): LocalDate {
  const nextYear = date.year + Math.trunc(years);
  const maxDay = daysInGregorianMonth(nextYear, date.month);
  return localDate(nextYear, date.month, Math.min(date.day, maxDay));
}

export function diffInDays(left: LocalDate, right: LocalDate): number {
  return (
    absoluteDayFromGregorianFields(left.year, left.month, left.day) -
    absoluteDayFromGregorianFields(right.year, right.month, right.day)
  );
}

export function startOfMonth(date: LocalDate): LocalDate {
  return localDate(date.year, date.month, 1);
}

export function endOfMonth(date: LocalDate): LocalDate {
  return localDate(
    date.year,
    date.month,
    daysInGregorianMonth(date.year, date.month),
  );
}

export function isBefore(a: LocalDate, b: LocalDate): boolean {
  return diffInDays(a, b) < 0;
}

export function isAfter(a: LocalDate, b: LocalDate): boolean {
  return diffInDays(a, b) > 0;
}

export function isSameDay(a: LocalDate, b: LocalDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export function isWeekend(date: LocalDate): boolean {
  const dow = getIsoDayOfWeek(
    absoluteDayFromGregorianFields(date.year, date.month, date.day),
  );
  return dow === 6 || dow === 7;
}

export type NanoInput =
  NanoDate | LocalDate | Instant | Date | string | number | null | undefined;

function toEpochMsFromInput(input: NanoInput): {
  readonly ld: LocalDate;
  readonly ms: number;
  readonly isDateOnly: boolean;
} {
  if (input === null || input === undefined) {
    const now = new Date();
    return {
      ld: localDate(
        now.getUTCFullYear(),
        now.getUTCMonth() + 1,
        now.getUTCDate(),
      ),
      ms: now.getTime(),
      isDateOnly: false,
    };
  }
  if (input instanceof NanoDate) {
    return {
      ld: input.toLocalDate(),
      ms: input.valueOf(),
      isDateOnly: input.isDateOnly,
    };
  }
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new ChroneraError("CHRONERA_INVALID_DATE", "Invalid JS Date.");
    }
    return {
      ld: localDate(
        input.getUTCFullYear(),
        input.getUTCMonth() + 1,
        input.getUTCDate(),
      ),
      ms: input.getTime(),
      isDateOnly: false,
    };
  }
  if (typeof input === "number") {
    const inst = instantFromEpochMilliseconds(input);
    const d = new Date(inst.epochMilliseconds);
    return {
      ld: localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      ms: inst.epochMilliseconds,
      isDateOnly: false,
    };
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const ld = parseIsoDate(trimmed);
      return {
        ld,
        ms: Date.UTC(ld.year, ld.month - 1, ld.day),
        isDateOnly: true,
      };
    }
    const parsedMs = Date.parse(trimmed);
    if (!Number.isFinite(parsedMs)) {
      throw new ChroneraError(
        "CHRONERA_PARSE_FAILED",
        `Invalid date/time string: "${input}".`,
      );
    }
    const d = new Date(parsedMs);
    return {
      ld: localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      ms: parsedMs,
      isDateOnly: false,
    };
  }
  if (typeof input === "object" && "kind" in input) {
    if (input.kind === "local-date") {
      return {
        ld: input,
        ms: Date.UTC(input.year, input.month - 1, input.day),
        isDateOnly: true,
      };
    }
    if (input.kind === "instant") {
      const d = new Date(input.epochMilliseconds);
      return {
        ld: localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
        ms: input.epochMilliseconds,
        isDateOnly: false,
      };
    }
  }
  throw new ChroneraError(
    "CHRONERA_INVALID_DATE",
    "Unsupported input for nano().",
  );
}

/**
 * Ultra-lightweight, immutable fluent wrapper (`@intech-software/chronera/nano`).
 */
export class NanoDate {
  readonly #ld: LocalDate;
  readonly #ms: number;
  readonly isDateOnly: boolean;

  constructor(ld: LocalDate, ms: number, isDateOnly: boolean) {
    this.#ld = ld;
    this.#ms = ms;
    this.isDateOnly = isDateOnly;
  }

  get year(): number {
    return this.#ld.year;
  }
  get month(): number {
    return this.#ld.month;
  }
  get day(): number {
    return this.#ld.day;
  }

  addDays(amount: number): NanoDate {
    const nextLd = addDays(this.#ld, amount);
    return new NanoDate(
      nextLd,
      this.isDateOnly
        ? Date.UTC(nextLd.year, nextLd.month - 1, nextLd.day)
        : this.#ms + Math.trunc(amount) * 86_400_000,
      this.isDateOnly,
    );
  }

  subtractDays(amount: number): NanoDate {
    return this.addDays(-amount);
  }

  addMonths(amount: number): NanoDate {
    const nextLd = addMonths(this.#ld, amount);
    return new NanoDate(
      nextLd,
      Date.UTC(nextLd.year, nextLd.month - 1, nextLd.day),
      this.isDateOnly,
    );
  }

  addYears(amount: number): NanoDate {
    const nextLd = addYears(this.#ld, amount);
    return new NanoDate(
      nextLd,
      Date.UTC(nextLd.year, nextLd.month - 1, nextLd.day),
      this.isDateOnly,
    );
  }

  addHours(hours: number): NanoDate {
    const nextMs = this.#ms + Math.trunc(hours) * 3_600_000;
    const d = new Date(nextMs);
    return new NanoDate(
      localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      nextMs,
      false,
    );
  }

  addMinutes(minutes: number): NanoDate {
    const nextMs = this.#ms + Math.trunc(minutes) * 60_000;
    const d = new Date(nextMs);
    return new NanoDate(
      localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      nextMs,
      false,
    );
  }

  startOfMonth(): NanoDate {
    const next = startOfMonth(this.#ld);
    return new NanoDate(next, Date.UTC(next.year, next.month - 1, 1), true);
  }

  endOfMonth(): NanoDate {
    const next = endOfMonth(this.#ld);
    return new NanoDate(
      next,
      Date.UTC(next.year, next.month - 1, next.day),
      true,
    );
  }

  diffInDays(other: NanoInput): number {
    return diffInDays(this.#ld, toEpochMsFromInput(other).ld);
  }

  isBefore(other: NanoInput): boolean {
    const o = toEpochMsFromInput(other);
    return this.isDateOnly && o.isDateOnly
      ? isBefore(this.#ld, o.ld)
      : this.#ms < o.ms;
  }

  isAfter(other: NanoInput): boolean {
    const o = toEpochMsFromInput(other);
    return this.isDateOnly && o.isDateOnly
      ? isAfter(this.#ld, o.ld)
      : this.#ms > o.ms;
  }

  isSameDay(other: NanoInput): boolean {
    return isSameDay(this.#ld, toEpochMsFromInput(other).ld);
  }

  isWeekend(): boolean {
    return isWeekend(this.#ld);
  }

  isLeapYear(): boolean {
    return isGregorianLeapYear(this.#ld.year);
  }

  daysInMonth(): number {
    return daysInGregorianMonth(this.#ld.year, this.#ld.month);
  }

  format(
    locale: string = "en-US",
    options?: Intl.DateTimeFormatOptions,
  ): string {
    const fmtOpts: Intl.DateTimeFormatOptions = options
      ? { timeZone: "UTC", ...options }
      : { dateStyle: "medium", timeZone: "UTC" };
    return new Intl.DateTimeFormat(locale, fmtOpts).format(new Date(this.#ms));
  }

  fromNow(locale: string = "en-US", relativeTo?: NanoInput): string {
    const refMs =
      relativeTo !== undefined ? toEpochMsFromInput(relativeTo).ms : Date.now();
    const diffSec = Math.round((this.#ms - refMs) / 1000);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const abs = Math.abs(diffSec);
    if (abs < 60) return rtf.format(diffSec, "second");
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
    if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), "day");
    if (abs < 31536000) {
      return rtf.format(Math.round(diffSec / 2592000), "month");
    }
    return rtf.format(Math.round(diffSec / 31536000), "year");
  }

  toLocalDate(): LocalDate {
    return this.#ld;
  }

  toInstant(): Instant {
    return instantFromEpochMilliseconds(this.#ms);
  }

  toDate(): Date {
    return new Date(this.#ms);
  }

  toISOString(): string {
    return new Date(this.#ms).toISOString();
  }

  toString(): string {
    return this.isDateOnly
      ? `${pad4(this.#ld.year)}-${pad2(this.#ld.month)}-${pad2(this.#ld.day)}`
      : this.toISOString();
  }

  valueOf(): number {
    return this.#ms;
  }

  unix(): number {
    return Math.floor(this.#ms / 1000);
  }
}

/**
 * Ultra-lightweight immutable date/time helper entrypoint (`< 4.5 kB` Brotli, zero holidays/calendars baggage).
 */
export function nano(input?: NanoInput): NanoDate {
  if (input instanceof NanoDate) return input;
  const resolved = toEpochMsFromInput(input);
  return new NanoDate(resolved.ld, resolved.ms, resolved.isDateOnly);
}

export {
  localDate,
  instantFromDate,
  instantFromEpochMilliseconds,
  instantFromEpochSeconds,
  isGregorianLeapYear,
  daysInGregorianMonth,
  formatDurationClock,
};
export type { DurationClockOptions };
