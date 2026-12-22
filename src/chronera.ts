import { localDate } from "./core/local-date.js";
import { instantFromEpochMilliseconds } from "./core/instant.js";
import { zonedDateTime } from "./core/zoned-date-time.js";
import {
  daysInGregorianMonth,
  formatGregorianMonthCode,
} from "./core/gregorian-math.js";
import { getIsoDayOfWeek } from "./core/iso-week.js";
import { formatDate } from "./format/format-date.js";
import { formatDateTime } from "./format/format-date-time.js";
import { formatInTimeZone } from "./operations/timezone.js";
import { convertCalendarDate } from "./operations/convert-calendar-date.js";
import {
  addDays,
  addMonths,
  addYears,
  getAbsoluteDay,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  diffInDays,
  isBefore,
  isAfter,
  isEqual,
  isSameDay,
  isBetween,
} from "./operations/convenience.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "./runtime/timezone.js";
import {
  startOfDay,
  endOfDay,
  addHours,
  addMinutes,
  addSeconds,
} from "./operations/time-convenience.js";
import {
  isWeekend,
  isWeekday,
  isBusinessDay,
  addBusinessDays,
  diffInBusinessDays,
  isBankBusinessDay,
  addBankBusinessDays,
  diffInBankBusinessDays,
} from "./operations/business-days.js";
import { isPublicHoliday, isBankHoliday } from "./operations/holidays.js";
import { timeAgo, type TimeAgoOptions } from "./operations/relative-time.js";
import { daysInMonth, isLeapYear } from "./operations/validate.js";
import { addDuration, subtractDuration } from "./operations/duration-ops.js";
import {
  createZonedDateTime,
  getZonedFields,
  withTimeZone,
  addZonedDuration,
  subtractZonedDuration,
  formatZonedDateTime,
} from "./operations/zoned-operations.js";
import { formatIXDTF, type FormatIXDTFOptions } from "./operations/ixdtf.js";
import { resolvePrimitiveInput } from "./operations/resolve-primitive.js";
import { type BusinessDaysOptions } from "./operations/business-days.js";
import { ChroneraError } from "./errors/errors.js";
import { getNowDate } from "./runtime/clock.js";
import {
  convertDayjsPattern,
  isDayjsPattern,
} from "./format/dayjs-patterns.js";
import {
  getThaiFiscalYear,
  type ThaiDateInput,
  type ThaiFiscalYearInfo,
} from "./operations/thai-fiscal.js";
import {
  getThaiLunarDate,
  isWanPhra,
  formatThaiLunarDate,
  type ThaiLunarDate,
} from "./operations/thai-lunar.js";
import {
  adjustBusinessDate as _adjustBusinessDate,
  getThaiPayday,
  type BusinessDayConvention,
  type ThaiPaydayOptions,
  type ThaiPaydayResult,
} from "./operations/thai-banking.js";
import {
  calculateProbationEndDate,
  calculateServiceTenure,
  type ProbationOptions,
  type ProbationScheduleResult,
  type ServiceTenureOptions,
  type ServiceTenureResult,
} from "./operations/thai-labour.js";
import {
  getThaiSsoWageCeiling,
  type ThaiSsoWageCeilingInfo,
} from "./operations/thai-sso.js";
import {
  toTemporalPlainDate,
  toTemporalPlainTime,
  toTemporalPlainDateTime,
  toTemporalInstant,
  toTemporalZonedDateTime,
  type AnyTemporalLike,
  type TemporalPlainDateLike,
  type TemporalPlainTimeLike,
  type TemporalPlainDateTimeLike,
  type TemporalInstantLike,
  type TemporalZonedDateTimeLike,
  type ToTemporalOptions,
} from "./operations/temporal.js";

import type { CountryCode, HolidayTarget } from "./holidays/types.js";
import type {
  CalendarDate,
  CalendarId,
  Duration,
  FormatDateOptions,
  FormatDateTimeOptions,
  Instant,
  IntervalInclusivity,
  LocalDate,
  LocalDateTime,
  LocalTime,
  TimeZoneId,
  ZonedDateTime,
} from "./public-types.js";

export interface DateLike {
  toDate?(): unknown;
  toISOString?(): unknown;
  valueOf?(): unknown;
}

export type ChroneraInput =
  | LocalDate
  | Instant
  | ZonedDateTime
  | CalendarDate
  | LocalDateTime
  | LocalTime
  | Date
  | string
  | number
  | Chronera
  | AnyTemporalLike
  | DateLike
  | null
  | undefined;

function resolveBusinessDaysOptions(
  input?:
    | CountryCode
    | string
    | HolidayTarget
    | readonly HolidayTarget[]
    | BusinessDaysOptions,
): BusinessDaysOptions | undefined {
  if (!input) return undefined;
  if (typeof input === "string") {
    return { holidays: input as CountryCode };
  }
  if (Array.isArray(input)) {
    return { holidays: input as readonly HolidayTarget[] };
  }
  if (typeof input === "object") {
    if ("rules" in input) {
      return { holidays: input as HolidayTarget };
    }
    return input as BusinessDaysOptions;
  }
  return undefined;
}

/**
 * Chronera Fluent Wrapper providing immutable, chainable ergonomics
 * over Chronera's functional domain primitives.
 */
export class Chronera {
  private readonly _value:
    | LocalDate
    | Instant
    | ZonedDateTime
    | CalendarDate
    | LocalDateTime
    | LocalTime;

  constructor(
    value:
      | LocalDate
      | Instant
      | ZonedDateTime
      | CalendarDate
      | LocalDateTime
      | LocalTime,
  ) {
    this._value = value;
    Object.freeze(this);
  }

  /**
   * Returns the underlying immutable domain value.
   */
  get value():
    | LocalDate
    | Instant
    | ZonedDateTime
    | CalendarDate
    | LocalDateTime
    | LocalTime {
    return this._value;
  }

  /**
   * The kind of the underlying domain object.
   */
  get kind(): string {
    return "kind" in this._value ? this._value.kind : "unknown";
  }

  // --- Conversions ---

  toLocalDate(): LocalDate {
    if (this._value.kind === "local-date") return this._value;
    if (this._value.kind === "calendar-date") {
      const g = convertCalendarDate(this._value, "gregory").value;
      return localDate(g.year, g.month ?? 1, g.day);
    }
    if (this._value.kind === "zoned-date-time") {
      const f = getZonedFields(this._value);
      return localDate(f.year, f.month, f.day);
    }
    if (this._value.kind === "local-date-time") {
      return this._value.date;
    }
    if (this._value.kind === "instant") {
      const d = new Date(this._value.epochMilliseconds);
      return localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
    throw new ChroneraError(
      "CHRONERA_UNSUPPORTED_OPERATION",
      `Cannot convert ${this._value.kind} to LocalDate.`,
    );
  }

  toInstant(): Instant {
    if (this._value.kind === "instant") return this._value;
    if (this._value.kind === "zoned-date-time") return this._value.instant;
    if (this._value.kind === "local-date") {
      const ms = Date.UTC(
        this._value.year,
        this._value.month - 1,
        this._value.day,
      );
      return instantFromEpochMilliseconds(ms);
    }
    if (this._value.kind === "local-date-time") {
      const ms = Date.UTC(
        this._value.date.year,
        this._value.date.month - 1,
        this._value.date.day,
        this._value.time.hour,
        this._value.time.minute,
        this._value.time.second,
        this._value.time.millisecond,
      );
      return instantFromEpochMilliseconds(ms);
    }
    throw new ChroneraError(
      "CHRONERA_UNSUPPORTED_OPERATION",
      `Cannot convert ${this._value.kind} to Instant.`,
    );
  }

  toDate(): Date {
    return new Date(this.toInstant().epochMilliseconds);
  }

  toZoned(timeZone: TimeZoneId, calendar: CalendarId = "gregory"): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(withTimeZone(this._value, timeZone));
    }
    if (this._value.kind === "local-date") {
      const zdt = createZonedDateTime(
        {
          year: this._value.year,
          month: this._value.month,
          day: this._value.day,
        },
        timeZone,
        { calendar },
      );
      return new Chronera(zdt);
    }
    const inst = this.toInstant();
    return new Chronera(zonedDateTime(inst, timeZone, calendar));
  }

  toZonedDateTime(
    timeZone: TimeZoneId = "UTC",
    calendar: CalendarId = "gregory",
  ): ZonedDateTime {
    if (this._value.kind === "zoned-date-time") {
      return this._value;
    }
    if (this._value.kind === "local-date") {
      return createZonedDateTime(
        {
          year: this._value.year,
          month: this._value.month,
          day: this._value.day,
        },
        timeZone,
        { calendar },
      );
    }
    const inst = this.toInstant();
    return zonedDateTime(inst, timeZone, calendar);
  }

  toIXDTF(options?: FormatIXDTFOptions): string {
    const zdt = this.toZonedDateTime(
      this._value.kind === "zoned-date-time" ? this._value.timeZone : "UTC",
      this._value.kind === "zoned-date-time" ? this._value.calendar : "gregory",
    );
    return formatIXDTF(zdt, options);
  }

  toCalendar(calendarId: CalendarId): Chronera {
    if (this._value.kind === "calendar-date") {
      return new Chronera(convertCalendarDate(this._value, calendarId).value);
    }
    const ld = this.toLocalDate();
    const calDate: CalendarDate = {
      kind: "calendar-date",
      calendar: "gregory",
      year: ld.year,
      monthCode: `M${String(ld.month).padStart(2, "0")}`,
      month: ld.month,
      day: ld.day,
    };
    return new Chronera(convertCalendarDate(calDate, calendarId).value);
  }

  // --- Arithmetic (Calendar & Date) ---

  addDays(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { days: amount }));
    }
    const ld = this.toLocalDate();
    return new Chronera(addDays(ld, amount));
  }

  subtractDays(amount: number): Chronera {
    return this.addDays(-amount);
  }

  addMonths(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { months: amount }));
    }
    const ld = this.toLocalDate();
    return new Chronera(addMonths(ld, amount));
  }

  subtractMonths(amount: number): Chronera {
    return this.addMonths(-amount);
  }

  addYears(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { years: amount }));
    }
    const ld = this.toLocalDate();
    return new Chronera(addYears(ld, amount));
  }

  subtractYears(amount: number): Chronera {
    return this.addYears(-amount);
  }

  addHours(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { hours: amount }));
    }
    const inst = this.toInstant();
    return new Chronera(addHours(inst, amount));
  }

  subtractHours(amount: number): Chronera {
    return this.addHours(-amount);
  }

  addMinutes(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { minutes: amount }));
    }
    const inst = this.toInstant();
    return new Chronera(addMinutes(inst, amount));
  }

  subtractMinutes(amount: number): Chronera {
    return this.addMinutes(-amount);
  }

  addSeconds(amount: number): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, { seconds: amount }));
    }
    const inst = this.toInstant();
    return new Chronera(addSeconds(inst, amount));
  }

  subtractSeconds(amount: number): Chronera {
    return this.addSeconds(-amount);
  }

  addDuration(duration: Duration): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(addZonedDuration(this._value, duration));
    }
    const ld = this.toLocalDate();
    return new Chronera(addDuration(ld, duration));
  }

  subtractDuration(duration: Duration): Chronera {
    if (this._value.kind === "zoned-date-time") {
      return new Chronera(subtractZonedDuration(this._value, duration));
    }
    const ld = this.toLocalDate();
    return new Chronera(subtractDuration(ld, duration));
  }

  startOfDay(): Chronera {
    const ld = this.toLocalDate();
    const inst = startOfDay(ld);
    return new Chronera(inst);
  }

  endOfDay(): Chronera {
    const ld = this.toLocalDate();
    const inst = endOfDay(ld);
    return new Chronera(inst);
  }

  startOfWeek(weekStartsOn: 1 | 7 = 1): Chronera {
    const ld = this.toLocalDate();
    const dow = getIsoDayOfWeek(getAbsoluteDay(ld));
    const offset = weekStartsOn === 7 ? dow % 7 : dow - 1;
    return new Chronera(addDays(ld, -offset));
  }

  endOfWeek(weekStartsOn: 1 | 7 = 1): Chronera {
    return this.startOfWeek(weekStartsOn).addDays(6);
  }

  startOfQuarter(): Chronera {
    const ld = this.toLocalDate();
    const qStartMonth = Math.floor((ld.month - 1) / 3) * 3 + 1;
    return new Chronera(localDate(ld.year, qStartMonth, 1));
  }

  endOfQuarter(): Chronera {
    const ld = this.toLocalDate();
    const qEndMonth = Math.floor((ld.month - 1) / 3) * 3 + 3;
    return new Chronera(
      localDate(ld.year, qEndMonth, daysInGregorianMonth(ld.year, qEndMonth)),
    );
  }

  startOfMonth(): Chronera {
    const ld = this.toLocalDate();
    return new Chronera(startOfMonth(ld));
  }

  endOfMonth(): Chronera {
    const ld = this.toLocalDate();
    return new Chronera(endOfMonth(ld));
  }

  startOfYear(): Chronera {
    const ld = this.toLocalDate();
    return new Chronera(startOfYear(ld));
  }

  endOfYear(): Chronera {
    const ld = this.toLocalDate();
    return new Chronera(endOfYear(ld));
  }

  // --- Business Days & Holidays ---

  isWeekend(): boolean {
    return isWeekend(this.toLocalDate());
  }

  isWeekday(): boolean {
    return isWeekday(this.toLocalDate());
  }

  isBusinessDay(
    optionsOrCountry?:
      | CountryCode
      | string
      | HolidayTarget
      | readonly HolidayTarget[]
      | BusinessDaysOptions,
  ): boolean {
    const opts = resolveBusinessDaysOptions(optionsOrCountry);
    return isBusinessDay(this.toLocalDate(), opts);
  }

  isPublicHoliday(
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): boolean {
    return isPublicHoliday(this.toLocalDate(), country);
  }

  addBusinessDays(
    amount: number,
    optionsOrCountry?:
      | CountryCode
      | string
      | HolidayTarget
      | readonly HolidayTarget[]
      | BusinessDaysOptions,
  ): Chronera {
    const ld = this.toLocalDate();
    const opts = resolveBusinessDaysOptions(optionsOrCountry);
    const res = addBusinessDays(ld, amount, opts);
    return new Chronera(res);
  }

  subtractBusinessDays(
    amount: number,
    optionsOrCountry?:
      | CountryCode
      | string
      | HolidayTarget
      | readonly HolidayTarget[]
      | BusinessDaysOptions,
  ): Chronera {
    return this.addBusinessDays(-amount, optionsOrCountry);
  }

  diffInBusinessDays(
    other: ChroneraInput,
    optionsOrCountry?:
      | CountryCode
      | string
      | HolidayTarget
      | readonly HolidayTarget[]
      | BusinessDaysOptions,
  ): number {
    const otherLd = chronera(other).toLocalDate();
    const opts = resolveBusinessDaysOptions(optionsOrCountry);
    return diffInBusinessDays(this.toLocalDate(), otherLd, opts);
  }

  isBankHoliday(
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): boolean {
    return isBankHoliday(this.toLocalDate(), country);
  }

  isBankBusinessDay(
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): boolean {
    return isBankBusinessDay(this.toLocalDate(), country);
  }

  addBankBusinessDays(
    amount: number,
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): Chronera {
    const ld = this.toLocalDate();
    const res = addBankBusinessDays(ld, amount, country);
    return new Chronera(res);
  }

  subtractBankBusinessDays(
    amount: number,
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): Chronera {
    return this.addBankBusinessDays(-amount, country);
  }

  diffInBankBusinessDays(
    other: ChroneraInput,
    country: HolidayTarget | readonly HolidayTarget[] = "TH",
  ): number {
    const thisLd = this.toLocalDate();
    const otherLd = chronera(other).toLocalDate();
    return diffInBankBusinessDays(thisLd, otherLd, country);
  }

  // --- Predicates & Comparison ---

  isBefore(other: ChroneraInput): boolean {
    const o = chronera(other);
    if (this._value.kind === "instant" || o._value.kind === "instant") {
      return (
        this.toInstant().epochMilliseconds < o.toInstant().epochMilliseconds
      );
    }
    return isBefore(this.toLocalDate(), o.toLocalDate());
  }

  isAfter(other: ChroneraInput): boolean {
    const o = chronera(other);
    if (this._value.kind === "instant" || o._value.kind === "instant") {
      return (
        this.toInstant().epochMilliseconds > o.toInstant().epochMilliseconds
      );
    }
    return isAfter(this.toLocalDate(), o.toLocalDate());
  }

  isEqual(other: ChroneraInput): boolean {
    const o = chronera(other);
    if (this._value.kind === "instant" || o._value.kind === "instant") {
      return (
        this.toInstant().epochMilliseconds === o.toInstant().epochMilliseconds
      );
    }
    return isEqual(this.toLocalDate(), o.toLocalDate());
  }

  isSameDay(other: ChroneraInput): boolean {
    const o = chronera(other);
    return isSameDay(this.toLocalDate(), o.toLocalDate());
  }

  isSameMonth(other: ChroneraInput): boolean {
    const a = this.toLocalDate();
    const b = chronera(other).toLocalDate();
    return a.year === b.year && a.month === b.month;
  }

  isSameYear(other: ChroneraInput): boolean {
    return this.toLocalDate().year === chronera(other).toLocalDate().year;
  }

  isToday(timeZone?: TimeZoneId): boolean {
    const nowInst = instantFromEpochMilliseconds(getNowDate().getTime());
    let todayLd: LocalDate;
    if (timeZone) {
      validateTimeZone(timeZone);
      const z = projectInstantToZonedFields(nowInst, timeZone);
      todayLd = localDate(z.year, z.month, z.day);
    } else {
      const now = getNowDate();
      todayLd = localDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
    }
    return isSameDay(this.toLocalDate(), todayLd);
  }

  isYesterday(timeZone?: TimeZoneId): boolean {
    return this.addDays(1).isToday(timeZone);
  }

  isTomorrow(timeZone?: TimeZoneId): boolean {
    return this.subtractDays(1).isToday(timeZone);
  }

  isPast(reference?: ChroneraInput): boolean {
    const ref = reference !== undefined ? chronera(reference) : chronera();
    return this.isBefore(ref);
  }

  isFuture(reference?: ChroneraInput): boolean {
    const ref = reference !== undefined ? chronera(reference) : chronera();
    return this.isAfter(ref);
  }

  clamp(min: ChroneraInput, max: ChroneraInput): Chronera {
    const minC = chronera(min);
    const maxC = chronera(max);
    if (minC.isAfter(maxC)) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        "clamp() min bound cannot be after max bound.",
      );
    }
    if (this.isBefore(minC)) return minC;
    if (this.isAfter(maxC)) return maxC;
    return this;
  }

  isBetween(
    start: ChroneraInput,
    end: ChroneraInput,
    inclusivity: IntervalInclusivity = "[]",
  ): boolean {
    const s = chronera(start).toLocalDate();
    const e = chronera(end).toLocalDate();
    return isBetween(this.toLocalDate(), s, e, inclusivity);
  }

  diffInDays(other: ChroneraInput): number {
    const o = chronera(other).toLocalDate();
    return diffInDays(this.toLocalDate(), o);
  }

  daysInMonth(): number {
    const ld = this.toLocalDate();
    return daysInMonth(ld.year, formatGregorianMonthCode(ld.month), "gregory");
  }

  isLeapYear(): boolean {
    return isLeapYear(this.toLocalDate().year, "gregory");
  }

  // --- Formatting ---

  format(
    optionsOrPattern?:
      | string
      | Readonly<
          (FormatDateOptions | FormatDateTimeOptions) & {
            syntax?: "ldml" | "dayjs";
          }
        >,
    formatOptions?: { syntax?: "ldml" | "dayjs" },
  ): string {
    let resolvedPattern = optionsOrPattern;
    if (typeof resolvedPattern === "string") {
      if (
        formatOptions?.syntax === "dayjs" ||
        isDayjsPattern(resolvedPattern)
      ) {
        resolvedPattern = convertDayjsPattern(resolvedPattern);
      }
    }

    if (this._value.kind === "zoned-date-time") {
      if (
        typeof resolvedPattern === "string" ||
        resolvedPattern === undefined
      ) {
        return formatZonedDateTime(this._value, resolvedPattern);
      }
      return formatDateTime(this._value.instant, {
        timeZone: this._value.timeZone,
        calendar: this._value.calendar,
        ...(resolvedPattern as FormatDateTimeOptions),
      });
    }
    if (typeof resolvedPattern === "string") {
      const inst = this.toInstant();
      return formatInTimeZone(inst, "UTC", resolvedPattern);
    }
    if (this._value.kind === "instant") {
      return formatDateTime(
        this._value,
        resolvedPattern as FormatDateTimeOptions,
      );
    }
    return formatDate(this.toLocalDate(), resolvedPattern);
  }

  /**
   * Formats this date using Day.js / Moment pattern tokens (e.g. "YYYY-MM-DD HH:mm:ss").
   */
  formatDayjs(pattern: string): string {
    return this.format(convertDayjsPattern(pattern));
  }

  /**
   * Returns a relative time string comparing this date to now (e.g. "3 minutes ago", "3 นาทีที่แล้ว").
   *
   * @example
   * ```ts
   * chronera().subtractMinutes(3).fromNow(); // "3 minutes ago" or "3 นาทีที่แล้ว"
   * chronera().addDays(2).fromNow();         // "in 2 days" or "อีก 2 วัน"
   * chronera().subtractSeconds(15).fromNow({ compact: true }); // "15s" or "เมื่อสักครู่"
   * ```
   */
  fromNow(options?: TimeAgoOptions): string {
    return timeAgo(this, options);
  }

  /**
   * Returns a relative time string from now to this date (e.g. "in 3 minutes", "อีก 3 นาที").
   */
  toNow(options?: TimeAgoOptions): string {
    return timeAgo(this, {
      ...options,
      relativeTo: getNowDate(),
    });
  }

  /**
   * Returns a relative time string (synonymous with .fromNow()).
   */
  timeAgo(options?: TimeAgoOptions): string {
    return this.fromNow(options);
  }

  /**
   * Returns a relative time string from this date compared to a reference date.
   */
  from(relativeTo: ChroneraInput, options?: TimeAgoOptions): string {
    return timeAgo(this, {
      ...options,
      relativeTo,
    });
  }

  /**
   * Returns a relative time string from a reference date to this date.
   */
  to(relativeTo: ChroneraInput, options?: TimeAgoOptions): string {
    return timeAgo(relativeTo, {
      ...options,
      relativeTo: this,
    });
  }

  /**
   * Returns Thai Government Fiscal Year (ปีงบประมาณแผ่นดิน) information for this date.
   */
  getThaiFiscalYear(): ThaiFiscalYearInfo {
    return getThaiFiscalYear(this.toLocalDate());
  }

  /**
   * Returns Thai Buddhist Lunar Calendar (ปฏิทินจันทรคติไทย) details for this date.
   */
  getThaiLunarDate(): ThaiLunarDate {
    return getThaiLunarDate(this.toLocalDate());
  }

  /**
   * Returns true if this date is a Buddhist Holy Day (วันพระ).
   */
  isWanPhra(): boolean {
    return isWanPhra(this.toLocalDate());
  }

  /**
   * Formats Thai Lunar date into traditional phrase (e.g. "ขึ้น ๑๕ ค่ำ เดือน ๘").
   */
  formatThaiLunarDate(options?: { thaiDigits?: boolean }): string {
    return formatThaiLunarDate(this.getThaiLunarDate(), options);
  }

  /**
   * Calculates HR probation milestones (119th day cutoff & 120th day severance eligibility)
   * using this date as `hireDate`.
   */
  getProbationEndDate(options?: ProbationOptions): ProbationScheduleResult {
    return calculateProbationEndDate(this.toLocalDate(), options);
  }

  /**
   * Computes continuous employee service tenure (`years`, `months`, `days`, `totalDays`)
   * from this date (as `hireDate`) to `terminationDate`.
   */
  getServiceTenure(
    terminationDate: ThaiDateInput,
    options?: ServiceTenureOptions,
  ): ServiceTenureResult {
    return calculateServiceTenure(this.toLocalDate(), terminationDate, options);
  }

  /**
   * Returns Thai Social Security stepped wage ceiling rules active on this date.
   */
  getThaiSsoWageCeiling(): ThaiSsoWageCeilingInfo {
    return getThaiSsoWageCeiling(this.toLocalDate());
  }

  /**
   * Computes the actual Thai corporate payday for this date's year and month.
   */
  getThaiPayday(options?: ThaiPaydayOptions): ThaiPaydayResult {
    const d = this.toLocalDate();
    return getThaiPayday(d.year, d.month, options);
  }

  /**
   * Adjusts this date to a banking business day under the given convention and calendar
   * (defaults to `"modified-following"` on `"TH-BOT"`), returning a new `Chronera` instance.
   */
  adjustBusinessDate(
    convention: BusinessDayConvention = "modified-following",
    calendar: string = "TH-BOT",
  ): Chronera {
    return new Chronera(
      _adjustBusinessDate(this.toLocalDate(), convention, calendar),
    );
  }

  /**
   * Converts this Chronera instance into a TC39 `Temporal.PlainDate` (or structural `TemporalPlainDateLike`).
   */
  toTemporalPlainDate(options?: ToTemporalOptions): TemporalPlainDateLike {
    return toTemporalPlainDate(this._value as LocalDate, options);
  }

  /**
   * Converts this Chronera instance into a TC39 `Temporal.PlainTime` (or structural `TemporalPlainTimeLike`).
   */
  toTemporalPlainTime(options?: ToTemporalOptions): TemporalPlainTimeLike {
    return toTemporalPlainTime(this._value as LocalTime, options);
  }

  /**
   * Converts this Chronera instance into a TC39 `Temporal.PlainDateTime` (or structural `TemporalPlainDateTimeLike`).
   */
  toTemporalPlainDateTime(
    options?: ToTemporalOptions,
  ): TemporalPlainDateTimeLike {
    return toTemporalPlainDateTime(this._value as LocalDateTime, options);
  }

  /**
   * Converts this Chronera instance into a TC39 `Temporal.Instant` (or structural `TemporalInstantLike`).
   */
  toTemporalInstant(options?: ToTemporalOptions): TemporalInstantLike {
    return toTemporalInstant(this.toInstant(), options);
  }

  /**
   * Converts this Chronera instance into a TC39 `Temporal.ZonedDateTime` (or structural `TemporalZonedDateTimeLike`).
   */
  toTemporalZonedDateTime(
    timeZone?: TimeZoneId,
    calendar?: CalendarId,
    options?: ToTemporalOptions,
  ): TemporalZonedDateTimeLike {
    if (this._value.kind === "zoned-date-time") {
      return toTemporalZonedDateTime(this._value, timeZone, calendar, options);
    }
    const zdt = this.toZoned(
      timeZone ?? "UTC",
      calendar ?? "gregory",
    ).toZonedDateTime();
    return toTemporalZonedDateTime(zdt, timeZone, calendar, options);
  }

  toISOString(): string {
    return this.toDate().toISOString();
  }

  toString(): string {
    if (this._value.kind === "local-date") {
      const { year, month, day } = this._value;
      return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return this.toISOString();
  }
}

export interface ChroneraBaseFactory {
  (input?: ChroneraInput): Chronera;
  /** Returns the earliest date/instant among the given inputs. */
  min(...inputs: readonly ChroneraInput[]): Chronera;
  /** Returns the latest date/instant among the given inputs. */
  max(...inputs: readonly ChroneraInput[]): Chronera;
}

function chroneraBase(input?: ChroneraInput): Chronera {
  if (input instanceof Chronera) {
    return input;
  }
  return new Chronera(resolvePrimitiveInput(input));
}

/**
 * Entry point factory for creating a fluent, chainable Chronera instance.
 *
 * @example
 * ```ts
 * const formatted = chronera("2026-09-27")
 *   .addDays(5)
 *   .toCalendar("buddhist")
 *   .format({ locale: "th-TH", style: "long" });
 * ```
 */
export const chronera: ChroneraBaseFactory = /*#__PURE__*/ Object.assign(
  chroneraBase,
  {
    min(...inputs: readonly ChroneraInput[]): Chronera {
      if (inputs.length === 0) {
        throw new ChroneraError(
          "CHRONERA_OUT_OF_RANGE",
          "chronera.min() requires at least one date input.",
        );
      }
      let best = chroneraBase(inputs[0]);
      for (let i = 1; i < inputs.length; i++) {
        const candidate = chroneraBase(inputs[i]);
        if (candidate.isBefore(best)) best = candidate;
      }
      return best;
    },
    max(...inputs: readonly ChroneraInput[]): Chronera {
      if (inputs.length === 0) {
        throw new ChroneraError(
          "CHRONERA_OUT_OF_RANGE",
          "chronera.max() requires at least one date input.",
        );
      }
      let best = chroneraBase(inputs[0]);
      for (let i = 1; i < inputs.length; i++) {
        const candidate = chroneraBase(inputs[i]);
        if (candidate.isAfter(best)) best = candidate;
      }
      return best;
    },
  },
);
