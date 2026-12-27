import {
  chronera as baseChronera,
  Chronera,
  type ChroneraBaseFactory,
  type ChroneraInput,
} from "./chronera.js";
import {
  fromExcelSerialDate,
  parseFlexibleDate,
  parseUnixTimestampAuto,
  type FlexibleParseOptions,
} from "./parse/parse-flexible.js";

export interface ChroneraFactory extends ChroneraBaseFactory {
  /** Strictly parses dirty/human/Thai B.E./Unix/Excel inputs into a fluent `Chronera` instance. */
  fromFlexible(
    input: string | number | Date,
    options?: Readonly<FlexibleParseOptions>,
  ): Chronera;
  /** Converts an Excel 1900-epoch serial date number into a fluent `Chronera` instance. */
  fromExcel(serial: number): Chronera;
  /** Auto-detects Unix epoch unit (s / ms / us / ns) and returns a fluent `Chronera` instance. */
  fromUnixAuto(epoch: number | string): Chronera;
}

/** Strictly parses dirty/human/Thai B.E./Unix/Excel inputs into a fluent `Chronera` instance. */
export function chroneraFromFlexible(
  input: string | number | Date,
  options?: Readonly<FlexibleParseOptions>,
): Chronera {
  return baseChronera(parseFlexibleDate(input, options).value);
}

/** Converts an Excel 1900-epoch serial date number into a fluent `Chronera` instance. */
export function chroneraFromExcel(serial: number): Chronera {
  return baseChronera(fromExcelSerialDate(serial));
}

/** Auto-detects Unix epoch unit (s / ms / us / ns) and returns a fluent `Chronera` instance. */
export function chroneraFromUnixAuto(epoch: number | string): Chronera {
  return baseChronera(parseUnixTimestampAuto(epoch).instant);
}

/**
 * Root fluent Chronera factory enriched with flexible/Excel/Unix rescue constructors
 * (while keeping internal subpath adapters isolated from flexible-parser bundle weight).
 */
export const chronera: ChroneraFactory = /*#__PURE__*/ Object.assign(
  (input?: ChroneraInput): Chronera => baseChronera(input),
  {
    min: baseChronera.min,
    max: baseChronera.max,
    fromFlexible: chroneraFromFlexible,
    fromExcel: chroneraFromExcel,
    fromUnixAuto: chroneraFromUnixAuto,
  },
);

export { Chronera };
export type { ChroneraBaseFactory, ChroneraInput };
export { createChronera } from "./create-chronera.js";

export { parseRRule, rruleToString, rruleToHuman } from "./operations/rrule.js";

export type {
  RRuleFrequency,
  RRuleWeekday,
  ByDayRule,
  RRuleOptions,
  RRuleJob,
} from "./operations/rrule.js";

export {
  generateICS,
  parseICS,
  expandIcsEvents,
  icsToBusyIntervals,
} from "./operations/icalendar.js";

export type {
  ICSOrganizer,
  ICSAttendee,
  ICSTransparency,
  ICSAlarmInput,
  ParsedICSAlarm,
  ICSEventInput,
  ICSCalendarOptions,
  ParsedICSEvent,
  ParsedICSCalendar,
  ICSWindowBoundary,
  ExpandIcsOptions,
  ExpandedICSOccurrence,
  ICSBusyInterval,
} from "./operations/icalendar.js";

export {
  financialPeriods,
  priorYearSamePeriod,
  priorPeriod,
  isYTD,
} from "./operations/financial-periods.js";

export type {
  FinancialPeriodsOptions,
  FinancialPeriodsResult,
} from "./operations/financial-periods.js";

export { timeBuckets } from "./operations/time-buckets.js";

export type {
  TimeBucketGranularity,
  TimeBucketOptions,
  TimeBucketResult,
} from "./operations/time-buckets.js";

export {
  parseCron,
  isCronMatch,
  cronNextRun,
  cronNextN,
  cronPrevRun,
  cronToHuman,
} from "./operations/cron.js";

export type { CronJob, CronFields } from "./operations/cron.js";

export {
  generateMonthGrid,
  getMonthMatrix,
  generateYearGrid,
  getAdjacentMonths,
  getWeekDaysHeader,
} from "./operations/calendar-grid.js";

export type {
  WeekStartDay,
  WeekdayHeaderFormat,
  MonthGridOptions,
  CalendarGridCell,
  MonthGridResult,
} from "./operations/calendar-grid.js";

export {
  worldClock,
  findOverlapHours,
  isDSTAtInstant,
  getNextDSTTransition,
} from "./operations/world-clock.js";

export type {
  WorldClockEntry,
  MeetingParticipant,
  MeetingWindow,
  DSTTransition,
} from "./operations/world-clock.js";

export {
  parseNaturalDate,
  safeParseNaturalDate,
  parseNaturalDateDebug,
} from "./operations/natural-language.js";

export type {
  ParseNaturalDateOptions,
  ParseNaturalDateResult,
} from "./operations/natural-language.js";

export {
  parseNaturalDateRange,
  safeParseNaturalDateRange,
} from "./operations/natural-language-range.js";

export type {
  ParseNaturalDateRangeOptions,
  NaturalDateRangeResult,
} from "./operations/natural-language-range.js";

export {
  calculateAge,
  nextBirthday,
  daysUntilBirthday,
  isBirthday,
  isMilestoneAge,
  countdown,
  timeElapsed,
} from "./operations/age-countdown.js";

export type {
  AgeResult,
  CountdownResult,
  ElapsedResult,
} from "./operations/age-countdown.js";

export {
  bucketDates,
  bucketByDay,
  bucketByWeek,
  bucketByMonth,
  bucketByQuarter,
  bucketByYear,
  histogram,
  sortDates,
  minDate,
  maxDate,
  nearestDate,
  uniqueDates,
} from "./operations/time-series.js";

export type {
  BucketUnit,
  BucketKey,
  HistogramEntry,
} from "./operations/time-series.js";

export {
  compareInstants,
  compareLocalDates,
  sameAbsoluteDate,
  sameCalendarDate,
} from "./operations/compare.js";

export {
  getAbsoluteDay,
  isBefore,
  isAfter,
  isEqual,
  isSameDay,
  isBetween,
  isToday,
  addDays,
  subtractDays,
  addMonths,
  subtractMonths,
  addYears,
  subtractYears,
  diffInDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
} from "./operations/convenience.js";

export {
  startOfDay,
  endOfDay,
  isPast,
  isFuture,
  addHours,
  subtractHours,
  addMinutes,
  subtractMinutes,
  addSeconds,
  subtractSeconds,
} from "./operations/time-convenience.js";

export {
  isWeekend,
  isWeekday,
  isBusinessDay,
  addBusinessDays,
  subtractBusinessDays,
  diffInBusinessDays,
  isBankBusinessDay,
  addBankBusinessDays,
  diffInBankBusinessDays,
  createCorporateCalendar,
} from "./operations/business-days.js";

export {
  isBusinessHour,
  addBusinessHours,
  subtractBusinessHours,
  diffInBusinessHours,
  nextBusinessShift,
  startOfBusinessDay,
  endOfBusinessDay,
} from "./operations/business-hours.js";

export {
  isPublicHoliday,
  getPublicHolidays,
  getHolidayDetails,
  getHolidayDetailsAll,
  isBankHoliday,
  getBankHolidays,
} from "./operations/holidays.js";

export {
  timeAgo,
  formatDistance,
  formatDistanceToNow,
} from "./operations/relative-time.js";

export type {
  TimeAgoOptions,
  FormatDistanceOptions,
  RelativeTimeUnit,
} from "./operations/relative-time.js";

export {
  registerHolidayCalendar,
  registerCustomHolidays,
  excludeHolidays,
  clearCustomHolidays,
  clearHolidayCache,
  getHolidayCalendar,
  resolveAnnualHolidays,
  calculateEasterSunday,
  calculateGoodFriday,
  calculateEasterMonday,
  calculateAscensionDay,
  calculateWhitMonday,
  BUILT_IN_HOLIDAYS,
  thailandHolidays,
  thailandBankHolidays,
  japanHolidays,
  saudiArabiaHolidays,
  uaeHolidays,
  iranHolidays,
  taiwanHolidays,
  indiaHolidays,
  singaporeHolidays,
  unitedStatesHolidays,
  unitedKingdomHolidays,
  germanyHolidays,
  franceHolidays,
  australiaHolidays,
  chinaHolidays,
  hongKongHolidays,
  malaysiaHolidays,
  indonesiaHolidays,
  vietnamHolidays,
  philippinesHolidays,
  southKoreaHolidays,
  canadaHolidays,
  switzerlandHolidays,
  netherlandsHolidays,
  brazilHolidays,
  newZealandHolidays,
} from "./holidays/index.js";

export type {
  CountryCode,
  PublicHoliday,
  HolidayCalendar,
  HolidayRule,
  HolidayOptions,
  ObservedRollRule,
  HolidayTarget,
  CorporateCalendarConfig,
  CustomHolidayInput,
} from "./holidays/index.js";

export type { BusinessDaysOptions } from "./operations/business-days.js";
export type {
  ShiftWindow,
  BusinessSchedule,
  NormalizedShift,
  BusinessTimeInput,
  NextBusinessShiftOptions,
  NextBusinessShiftResult,
} from "./operations/business-hours.js";

export {
  formatInTimeZone,
  getTimeZoneOffset,
  isSameTimeZone,
} from "./operations/timezone.js";

export { convertCalendarDate } from "./operations/convert-calendar-date.js";

export {
  daysInMonth,
  getCalendarCapabilities,
  isLeapYear,
  isValidCalendarDate,
} from "./operations/validate.js";

export { getIsoWeek, formatIsoWeek } from "./operations/iso-week.js";

export {
  getDayOfYear,
  getDayOfYearWithRegistry,
  formatOrdinalDate,
} from "./operations/day-of-year.js";

export {
  toJulianDayNumber,
  toModifiedJulianDay,
  localDateFromJulianDayNumber,
  localDateFromModifiedJulianDay,
} from "./operations/julian-day.js";

export { getQuarter, getFiscalYear } from "./operations/fiscal.js";

export {
  formatDate,
  formatDateRange,
  formatDateTime,
  formatRelative,
  formatTime,
  formatWithPattern,
  formatRfc2822,
  formatJapaneseOfficialPreset,
  formatJapaneseOfficialWithWeekdayPreset,
  formatTaiwanOfficialPreset,
  formatThaiOfficialPreset,
  formatArabicGregorianPreset,
  formatArabicHijriPreset,
  formatChineseShortPreset,
  formatChineseStandardPreset,
  formatChineseWithWeekdayPreset,
  formatFrenchLongPreset,
  formatFrenchStandardPreset,
  formatFrenchWithWeekdayPreset,
  formatGermanDinStandardPreset,
  formatGermanLongPreset,
  formatGermanWithWeekdayPreset,
  formatJapaneseEraShortPreset,
  formatJapaneseSeirekiPreset,
  formatSpanishLongPreset,
  formatSpanishStandardPreset,
  formatSpanishWithWeekdayPreset,
  formatThaiShortDatePreset,
  formatThaiSlashDatePreset,
  formatUkLongPreset,
  formatUkStandardPreset,
  formatUkWithWeekdayPreset,
  formatUsLongPreset,
  formatUsStandardPreset,
  formatUsWithWeekdayPreset,
} from "./format/index.js";

export {
  parseInstant,
  parseLocalDate,
  safeParseInstant,
  safeParseLocalDate,
} from "./parse/index.js";

export {
  instantFromDate,
  instantFromEpochMilliseconds,
  instantFromEpochSeconds,
} from "./core/instant.js";

export { getRuntimeCapabilities } from "./runtime/capabilities.js";

export { calendarDate } from "./core/calendar-date.js";

export { localDate, createLocalDate } from "./core/local-date.js";

export { localTime } from "./core/local-time.js";

export { localDateTime } from "./core/local-date-time.js";

export { zonedDateTime } from "./core/zoned-date-time.js";

export {
  createZonedDateTime,
  getZonedFields,
  withTimeZone,
  withCalendar,
  addZonedDuration,
  subtractZonedDuration,
  diffZoned,
  formatZonedDateTime,
  zonedDateTimeToLocalDate,
  zonedDateTimeToLocalTime,
  zonedDateTimeToLocalDateTime,
  zonedDateTimeToInstant,
} from "./operations/zoned-operations.js";

export type {
  DisambiguationOption,
  ZonedDateTimeFields,
  ZonedFields,
  CreateZonedOptions,
} from "./public-types.js";

export { isIXDTF, parseIXDTF, formatIXDTF } from "./operations/ixdtf.js";

export type {
  ParseIXDTFOptions,
  FormatIXDTFOptions,
} from "./operations/ixdtf.js";

export { dateRange } from "./core/range.js";

export {
  ChroneraError,
  ChroneraParseError,
  ChroneraRangeError,
  ChroneraUnsupportedError,
} from "./errors/index.js";

export {
  rangeContains,
  rangeOverlaps,
  rangeIntersection,
  rangeUnion,
  rangeLengthInDays,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  splitByDay,
  splitByWeek,
  splitByMonth,
} from "./operations/interval.js";

export {
  parseDuration,
  durationToISO,
  durationToHuman,
  addDuration,
  subtractDuration,
  diffAsDuration,
  addDurations,
  scaleDuration,
  durationTotalDays,
} from "./operations/duration-ops.js";

export {
  recur,
  getOccurrences,
  isOccurrence,
} from "./operations/recurrence.js";

export type {
  RecurrenceFrequency,
  DayOfWeek,
  RecurrenceRule,
  RecurrenceBuilder,
  FrequencySelector,
  RecurrenceRuleBuilder,
} from "./operations/recurrence.js";

export type {
  BuiltInCalendarId,
  CalendarPlugin,
  CalendarCapabilities,
  CalendarConversionMetadata,
  CalendarConversionResult,
  CalendarDate,
  CalendarId,
  ChroneraErrorCode,
  ChroneraConfig,
  ChroneraInstance,
  ChroneraIssue,
  Comparison,
  ConvertCalendarOptions,
  DateOrCalendarDate,
  DateRange,
  DayOfYearFields,
  Duration,
  EraId,
  FiscalFields,
  FiscalOptions,
  FormatDateBaseOptions,
  FormatDateInput,
  FormatDateOptions,
  FormatDateRangeOptions,
  FormatDateTimeOptions,
  FormatInTimeZoneOptions,
  FormatRelativeOptions,
  FormatTimeOptions,
  Instant,
  IntervalInclusivity,
  IsoWeekFields,
  LocalDate,
  LocalDateTime,
  LocalTime,
  LocaleId,
  MonthCode,
  NumberingSystemId,
  PatternFormatOptions,
  ParseInstantOptions,
  ParseLocalDateOptions,
  PresetName,
  QuarterNumber,
  ResolvedChroneraOptions,
  Rfc2822Options,
  RuntimeCapabilities,
  SafeParseResult,
  SameTimeZoneOptions,
  TimeZoneId,
  TimeZoneOffsetFormat,
  TimeOrDateTimeOrInstant,
  ZonedDateTime,
} from "./public-types.js";

export {
  convertDayjsPattern,
  isDayjsPattern,
  formatDayjs,
} from "./compat/index.js";

export {
  standardChronera,
  standardLocalDate,
  standardInstant,
  standardZonedDateTime,
} from "./standard/index.js";

export type {
  StandardSchemaV1,
  StandardChroneraOptions,
  StandardIssue,
  StandardResult,
} from "./standard/index.js";

export type { DateLike } from "./chronera.js";

export {
  thai,
  getThaiFiscalYear,
  getThaiFiscalQuarter,
  getThaiFiscalYearRange,
  getTaxFilingDeadline,
  getAllMonthlyTaxDeadlines,
  calculateWorkShiftDuration,
  calculateNetBusinessMinutes,
  calculateSlaDeadline,
  calculateOvertime,
  calculateThaiOvertimePay,
  parseTimeToMinutes,
  formatMinutesToTime,
  getThaiLunarDate,
  isWanPhra,
  getWanPhraInMonth,
  formatThaiLunarDate,
  adjustBusinessDate,
  calculateDayCountFraction,
  calculateAccruedInterest,
  calculatePaymentDueDate,
  getThaiPayday,
  getThaiSsoWageCeiling,
  calculateThaiSsoContribution,
  getSsoFilingDeadline,
  calculateProbationEndDate,
  calculateServiceTenure,
  calculateThaiSeverancePay,
  calculateThaiProratedSalary,
} from "./thai/index.js";

export type {
  ThaiDateInput,
  ThaiFiscalYearInfo,
  ThaiTaxForm,
  TaxDeadlineOptions,
  TaxFilingDeadlineResult,
  WorkShiftWindow,
  WorkShiftDurationResult,
  BreakInterval,
  NetBusinessMinutesOptions,
  NetBusinessMinutesResult,
  SlaDeadlineResult,
  WorkedInterval,
  WorkSchedule,
  OvertimeResult,
  ThaiOvertimePayOptions,
  ThaiOvertimePayResult,
  ThaiLunarDate,
  DayCountConvention,
  BusinessDayConvention,
  DayCountResult,
  AccruedInterestOptions,
  AccruedInterestResult,
  CreditTermPreset,
  CreditTermInput,
  PaymentDueDateOptions,
  PaymentDueDateResult,
  ThaiPaydayOptions,
  ThaiPaydayResult,
  ThaiSsoWageCeilingInfo,
  ThaiSsoContributionOptions,
  ThaiSsoContributionResult,
  SsoDeadlineOptions,
  SsoFilingDeadlineResult,
  ProbationOptions,
  ProbationScheduleResult,
  ServiceTenureOptions,
  ServiceTenureResult,
  ThaiSeveranceTierCode,
  ThaiSeverancePayOptions,
  ThaiSeverancePayResult,
  ThaiProrateMethod,
  ThaiProratedSalaryOptions,
  ThaiProratedSalaryResult,
} from "./thai/index.js";

export {
  temporal,
  fromTemporal,
  isTemporalSupported,
  isTemporalObject,
  toTemporalPlainDate,
  toTemporalPlainTime,
  toTemporalPlainDateTime,
  toTemporalInstant,
  toTemporalZonedDateTime,
  toTemporalDuration,
  fromTemporalPlainDate,
  fromTemporalPlainTime,
  fromTemporalPlainDateTime,
  fromTemporalInstant,
  fromTemporalZonedDateTime,
  fromTemporalDuration,
} from "./temporal/index.js";

export type {
  TemporalPlainDateLike,
  TemporalPlainTimeLike,
  TemporalPlainDateTimeLike,
  TemporalInstantLike,
  TemporalZonedDateTimeLike,
  TemporalDurationLike,
  AnyTemporalLike,
  TemporalNamespaceLike,
  ToTemporalOptions,
  TemporalDateInput,
  TemporalTimeInput,
} from "./temporal/index.js";

export { chroneraToJsonSchema } from "./operations/json-schema.js";

export type {
  JsonSchemaOptions,
  ChroneraJsonSchemaType,
} from "./operations/json-schema.js";

// v0.3.4 — Everyday DX: Booking Availability, Billing & Proration, Flexible Parser, Human Clock
export {
  formatDurationClock,
  type DurationClockOptions,
} from "./format/format-duration-clock.js";

export {
  parseFlexibleDate,
  safeParseFlexibleDate,
  parseUnixTimestampAuto,
  fromExcelSerialDate,
  type FlexibleParseOptions,
  type FlexibleParseResult,
  type UnixTimestampAutoResult,
  type UnixTimestampUnit,
} from "./parse/parse-flexible.js";

export {
  getAvailableSlots,
  findTeamAvailableSlots,
  mergeBusyIntervals,
  type SlotDateTimeInput,
  type BusyIntervalInput,
  type MergedBusyInterval,
  type AvailableSlotsOptions,
  type AvailableSlot,
  type TeamResourceSchedule,
  type TeamAvailabilityMode,
  type TeamAvailableSlotsOptions,
  type TeamAvailableSlot,
} from "./operations/booking-slots.js";

export {
  nextBillingDate,
  getBillingCycleWindow,
  calculateSubscriptionProration,
  getQuotaResetWindow,
  type BillingInterval,
  type BillingCycleOptions,
  type BillingCycleWindow,
  type ProrationOptions,
  type SubscriptionProrationResult,
  type QuotaResetOptions,
  type QuotaResetWindowResult,
} from "./operations/billing-cycles.js";

// v0.3.5 — Dashboard Date Range Presets & Period-over-Period Comparison
export {
  getDateRangePreset,
  comparePeriod,
  type DateRangePresetId,
  type DateRangePresetOptions,
  type ResolvedDateRangeWindow,
  type DateRangePresetResult,
  type PeriodComparisonMode,
  type PeriodComparisonResult,
  type CustomDateRangeInput,
} from "./operations/date-range-presets.js";

// v0.3.6 — Enterprise SLA Engine & East Asian Lunisolar Astronomy
export {
  evaluateSla,
  type SlaTimestampInput,
  type SlaStatus,
  type EvaluateSlaOptions,
  type SlaEvaluationResult,
} from "./operations/sla-tracker.js";

export {
  getEastAsianLunarDate,
  getEastAsianSolarTermDate,
  getEastAsianLunarYearMonths,
  type EastAsianLunarOffsetHours,
  type EastAsianLunarMonthInfo,
} from "./core/chinese-lunar.js";

// v0.3.7 — Multi-Market Cross-Border Settlement & Loan/Installment Amortization
export {
  isJointBusinessDay,
  getJointHolidaysOnDate,
  getJointHolidays,
  addJointBusinessDays,
  diffInJointBusinessDays,
  adjustJointBusinessDate,
  getSettlementDate,
  type JointDateInput,
  type JointBusinessDayOptions,
  type JointHolidayMatch,
  type JointAnnualHolidayEntry,
  type SettlementSkippedDay,
  type SettlementDateOptions,
  type SettlementDateResult,
} from "./operations/joint-settlement.js";

export {
  generateAmortizationSchedule,
  type AmortizationMethod,
  type PaymentFrequency,
  type AmortizationScheduleOptions,
  type AmortizationEntry,
  type AmortizationScheduleResult,
} from "./operations/amortization.js";
