/**
 * Chronera Scheduling Engine Subpath Barrel
 *
 * Provides enterprise scheduling capabilities:
 * - RFC 5545 Recurrence Rules (RRULE)
 * - RFC 5545 iCalendar (.ics) generation & parsing
 * - Standard 5-field Cron expression evaluation & humanization
 * - Interval arithmetic, splitting, and step iteration
 * - Recurring schedule builder
 * - Financial accounting periods
 * - Time-series bucketing & gap filling
 */

export {
  parseRRule,
  rruleToString,
  rruleToHuman,
} from "../operations/rrule.js";

export type {
  RRuleFrequency,
  RRuleWeekday,
  ByDayRule,
  RRuleOptions,
  RRuleJob,
} from "../operations/rrule.js";

export {
  generateICS,
  parseICS,
  expandIcsEvents,
  icsToBusyIntervals,
} from "../operations/icalendar.js";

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
} from "../operations/icalendar.js";

export {
  parseCron,
  isCronMatch,
  cronNextRun,
  cronNextN,
  cronPrevRun,
  cronToHuman,
} from "../operations/cron.js";

export type { CronJob, CronFields } from "../operations/cron.js";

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
} from "../operations/interval.js";

export {
  recur,
  getOccurrences,
  isOccurrence,
} from "../operations/recurrence.js";

export type {
  RecurrenceFrequency,
  DayOfWeek,
  RecurrenceRule,
  RecurrenceBuilder,
  FrequencySelector,
  RecurrenceRuleBuilder,
} from "../operations/recurrence.js";

export {
  financialPeriods,
  priorYearSamePeriod,
  priorPeriod,
  isYTD,
} from "../operations/financial-periods.js";

export type {
  FinancialPeriodsOptions,
  FinancialPeriodsResult,
} from "../operations/financial-periods.js";

export { timeBuckets } from "../operations/time-buckets.js";

export type {
  TimeBucketGranularity,
  TimeBucketOptions,
  TimeBucketResult,
} from "../operations/time-buckets.js";

export {
  getAvailableSlots,
  findTeamAvailableSlots,
  mergeBusyIntervals,
} from "../operations/booking-slots.js";

export type {
  SlotDateTimeInput,
  BusyIntervalInput,
  MergedBusyInterval,
  AvailableSlotsOptions,
  AvailableSlot,
  TeamResourceSchedule,
  TeamAvailabilityMode,
  TeamAvailableSlotsOptions,
  TeamAvailableSlot,
} from "../operations/booking-slots.js";

export {
  nextBillingDate,
  getBillingCycleWindow,
  calculateSubscriptionProration,
  getQuotaResetWindow,
} from "../operations/billing-cycles.js";

export type {
  BillingInterval,
  BillingCycleOptions,
  BillingCycleWindow,
  ProrationOptions,
  SubscriptionProrationResult,
  QuotaResetOptions,
  QuotaResetWindowResult,
} from "../operations/billing-cycles.js";

export {
  getDateRangePreset,
  comparePeriod,
} from "../operations/date-range-presets.js";

export type {
  DateRangePresetId,
  DateRangePresetOptions,
  ResolvedDateRangeWindow,
  DateRangePresetResult,
  PeriodComparisonMode,
  PeriodComparisonResult,
  CustomDateRangeInput,
} from "../operations/date-range-presets.js";

export { evaluateSla } from "../operations/sla-tracker.js";

export type {
  SlaTimestampInput,
  SlaStatus,
  EvaluateSlaOptions,
  SlaEvaluationResult,
} from "../operations/sla-tracker.js";

export {
  isJointBusinessDay,
  getJointHolidaysOnDate,
  getJointHolidays,
  addJointBusinessDays,
  diffInJointBusinessDays,
  adjustJointBusinessDate,
  getSettlementDate,
} from "../operations/joint-settlement.js";

export type {
  JointDateInput,
  JointBusinessDayOptions,
  JointHolidayMatch,
  JointAnnualHolidayEntry,
  SettlementSkippedDay,
  SettlementDateOptions,
  SettlementDateResult,
} from "../operations/joint-settlement.js";

export { generateAmortizationSchedule } from "../operations/amortization.js";

export type {
  AmortizationMethod,
  PaymentFrequency,
  AmortizationScheduleOptions,
  AmortizationEntry,
  AmortizationScheduleResult,
} from "../operations/amortization.js";

export {
  parseNaturalDateRange,
  safeParseNaturalDateRange,
} from "../operations/natural-language-range.js";

export type {
  ParseNaturalDateRangeOptions,
  NaturalDateRangeResult,
} from "../operations/natural-language-range.js";
