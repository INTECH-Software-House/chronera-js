import {
  isBankBusinessDay as _isBankBusinessDay,
  addBankBusinessDays as _addBankBusinessDays,
  diffInBankBusinessDays as _diffInBankBusinessDays,
} from "../operations/business-days.js";
import { getAbsoluteDay } from "../operations/convenience.js";
import { calendarDate } from "../core/calendar-date.js";
import { formatGregorianMonthCode } from "../core/gregorian-math.js";
import {
  isBankHoliday as _isBankHoliday,
  getBankHolidays as _getBankHolidays,
} from "../operations/holidays.js";
import {
  clearCustomHolidays,
  excludeHolidays,
  registerCustomHolidays,
  type CustomHolidayInput,
} from "../holidays/registry.js";
import {
  resolveThaiLocalDate,
  getThaiFiscalYear,
  getThaiFiscalQuarter,
  getThaiFiscalYearRange,
  getTaxFilingDeadline,
  getAllMonthlyTaxDeadlines,
  type ThaiDateInput,
  type ThaiFiscalYearInfo,
  type ThaiTaxForm,
  type TaxDeadlineOptions,
  type TaxFilingDeadlineResult,
} from "../operations/thai-fiscal.js";
import {
  calculateWorkShiftDuration,
  calculateNetBusinessMinutes,
  calculateSlaDeadline,
  calculateOvertime,
  calculateThaiOvertimePay,
  parseTimeToMinutes,
  formatMinutesToTime,
  type WorkShiftWindow,
  type WorkShiftDurationResult,
  type BreakInterval,
  type NetBusinessMinutesOptions,
  type NetBusinessMinutesResult,
  type SlaDeadlineResult,
  type WorkedInterval,
  type WorkSchedule,
  type OvertimeResult,
  type ThaiOvertimePayOptions,
  type ThaiOvertimePayResult,
} from "../operations/advanced-shifts.js";
import {
  getThaiLunarDate,
  isWanPhra,
  getWanPhraInMonth,
  formatThaiLunarDate,
  type ThaiLunarDate,
} from "../operations/thai-lunar.js";
import {
  adjustBusinessDate,
  calculateDayCountFraction,
  calculateAccruedInterest,
  calculatePaymentDueDate,
  getThaiPayday,
  type DayCountConvention,
  type BusinessDayConvention,
  type DayCountResult,
  type AccruedInterestOptions,
  type AccruedInterestResult,
  type CreditTermPreset,
  type CreditTermInput,
  type PaymentDueDateOptions,
  type PaymentDueDateResult,
  type ThaiPaydayOptions,
  type ThaiPaydayResult,
} from "../operations/thai-banking.js";
import {
  getThaiSsoWageCeiling,
  calculateThaiSsoContribution,
  getSsoFilingDeadline,
  type ThaiSsoWageCeilingInfo,
  type ThaiSsoContributionOptions,
  type ThaiSsoContributionResult,
  type SsoDeadlineOptions,
  type SsoFilingDeadlineResult,
} from "../operations/thai-sso.js";
import {
  calculateProbationEndDate,
  calculateServiceTenure,
  calculateThaiSeverancePay,
  calculateThaiProratedSalary,
  type ProbationOptions,
  type ProbationScheduleResult,
  type ServiceTenureOptions,
  type ServiceTenureResult,
  type ThaiSeveranceTierCode,
  type ThaiSeverancePayOptions,
  type ThaiSeverancePayResult,
  type ThaiProrateMethod,
  type ThaiProratedSalaryOptions,
  type ThaiProratedSalaryResult,
} from "../operations/thai-labour.js";
import {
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
} from "../operations/joint-settlement.js";
import {
  generateAmortizationSchedule,
  type AmortizationMethod,
  type PaymentFrequency,
  type AmortizationScheduleOptions,
  type AmortizationEntry,
  type AmortizationScheduleResult,
} from "../operations/amortization.js";
import { thailandHolidays } from "../holidays/countries/th.js";
import { thailandBankHolidays } from "../holidays/countries/th-bank.js";
import {
  formatThaiOfficialPreset,
  formatThaiShortDatePreset,
  formatThaiSlashDatePreset,
} from "../format/presets/thai-official.js";
import type { HolidayTarget, PublicHoliday } from "../holidays/types.js";
import type { LocalDate } from "../public-types.js";

function toBuddhistPresetInputs(input: ThaiDateInput) {
  const ld = resolveThaiLocalDate(input);
  const absDay = getAbsoluteDay(ld);
  const calDate = calendarDate({
    calendar: "buddhist",
    era: "be",
    eraYear: ld.year + 543,
    year: ld.year + 543,
    monthCode: formatGregorianMonthCode(ld.month),
    month: ld.month,
    day: ld.day,
  });
  return { calDate, absDay };
}

export {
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
  isJointBusinessDay,
  getJointHolidaysOnDate,
  getJointHolidays,
  addJointBusinessDays,
  diffInJointBusinessDays,
  adjustJointBusinessDate,
  getSettlementDate,
  generateAmortizationSchedule,
  registerCustomHolidays,
  excludeHolidays,
  clearCustomHolidays,
  thailandHolidays,
  thailandBankHolidays,
  formatThaiOfficialPreset,
  formatThaiShortDatePreset,
  formatThaiSlashDatePreset,
};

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
  CustomHolidayInput,
  JointDateInput,
  JointBusinessDayOptions,
  JointHolidayMatch,
  JointAnnualHolidayEntry,
  SettlementSkippedDay,
  SettlementDateOptions,
  SettlementDateResult,
  AmortizationMethod,
  PaymentFrequency,
  AmortizationScheduleOptions,
  AmortizationEntry,
  AmortizationScheduleResult,
};

/**
 * Unified Thai Enterprise Suite namespace for Fiscal Year, Revenue Department Tax Deadlines,
 * Labour Law Overtime (OT), Severance, Prorated Salary, Probation, Social Security (SSO),
 * Suriyayatra Buddhist Lunar Phase (Wan Phra), and Bank of Thailand (BOT) settlement.
 */
export const thai = {
  /** Calculates Thai Government Fiscal Year (1 Oct – 30 Sep) and Buddhist Era details. */
  fiscalYear: getThaiFiscalYear,
  /** Returns the Thai Government Fiscal Quarter (1 to 4). */
  fiscalQuarter: getThaiFiscalQuarter,
  /** Returns the start and end dates for a given Thai Government Fiscal Year (CE or BE). */
  fiscalYearRange: getThaiFiscalYearRange,
  /** Computes official Revenue Department tax filing deadline (PND1, PND3, PND53, PP30, PND50, PND51, PND90, PND91). */
  taxDeadline: getTaxFilingDeadline,
  /** Computes all monthly withholding & VAT filing deadlines for a given year and month. */
  allMonthlyTaxDeadlines: getAllMonthlyTaxDeadlines,
  /** Classifies worked intervals into 1.0x, 1.5x, 2.0x, and 3.0x overtime hours per Thai Labour Law. */
  overtime: calculateOvertime,
  /** Calculates both overtime hours breakdown and monetary compensation (THB) per Thai Labour Law. */
  overtimePay: calculateThaiOvertimePay,
  /** Calculates net working business minutes deducting lunch/tea breaks, weekends, and holidays. */
  netBusinessMinutes: calculateNetBusinessMinutes,
  /** Calculates exact SLA completion date and time given required net working minutes. */
  slaDeadline: calculateSlaDeadline,
  /** Computes gross, break, and net working duration for a single shift window. */
  workShiftDuration: calculateWorkShiftDuration,
  /** Calculates Thai Buddhist Lunar Calendar phase (ข้างขึ้น/ข้างแรม 1-15 ค่ำ) and Wan Phra status. */
  lunar: getThaiLunarDate,
  /** Returns true if the given date is a Thai Buddhist Holy Day (วันพระ). */
  isWanPhra,
  /** Returns all Wan Phra dates in a given Gregorian year and month. */
  wanPhraInMonth: getWanPhraInMonth,
  /** Formats a Thai lunar date or input date into traditional Thai phrase (e.g. "ขึ้น ๑๕ ค่ำ เดือน ๘"). */
  formatLunar: formatThaiLunarDate,
  /** Checks if a date is an official Bank of Thailand (ธปท.) financial holiday. */
  isBankHoliday: (date: ThaiDateInput): boolean =>
    _isBankHoliday(resolveThaiLocalDate(date), "TH-BOT"),
  /** Returns all official Bank of Thailand (ธปท.) holidays for a given Gregorian year. */
  getBankHolidays: (year: number): readonly PublicHoliday[] =>
    _getBankHolidays(year, "TH-BOT"),
  /** Checks if a date is an open financial settlement business day under Bank of Thailand rules. */
  isBankBusinessDay: (date: ThaiDateInput): boolean =>
    _isBankBusinessDay(resolveThaiLocalDate(date), "TH-BOT"),
  /** Adds financial settlement business days according to Bank of Thailand calendar. */
  addBankBusinessDays: (date: ThaiDateInput, amount: number): LocalDate =>
    _addBankBusinessDays(resolveThaiLocalDate(date), amount, "TH-BOT"),
  /** Computes difference in financial settlement business days according to Bank of Thailand calendar. */
  diffInBankBusinessDays: (
    startDate: ThaiDateInput,
    endDate: ThaiDateInput,
  ): number =>
    _diffInBankBusinessDays(
      resolveThaiLocalDate(startDate),
      resolveThaiLocalDate(endDate),
      "TH-BOT",
    ),
  /** Registers extra Cabinet (มติ ครม.), BOT, or company holidays (defaults to `"TH"` or `"TH-BOT"`). */
  registerHolidays: (
    holidays: readonly CustomHolidayInput[],
    country: "TH" | "TH-BOT" | string = "TH",
  ): void => registerCustomHolidays(country, holidays),
  /** Excludes specific dates from a Thai holiday calendar (defaults to `"TH"`). */
  excludeHolidays: (
    dates: readonly (LocalDate | string)[],
    country: "TH" | "TH-BOT" | string = "TH",
  ): void => excludeHolidays(country, dates),
  /** Clears custom holiday overrides and resets the holiday cache. */
  clearHolidays: clearCustomHolidays,
  /** Formats date using official Thai government preset (e.g. "วันที่ 18 ตุลาคม พ.ศ. 2569"). */
  formatOfficial: (
    date: ThaiDateInput,
    options?: { thaiDigits?: boolean; withWeekday?: boolean },
  ): string => {
    const { calDate, absDay } = toBuddhistPresetInputs(date);
    return formatThaiOfficialPreset(
      calDate,
      options?.withWeekday
        ? "thai-official-date-with-weekday"
        : "thai-official-date",
      absDay,
      options?.thaiDigits ? "thai" : "latn",
    );
  },
  /** Formats date using short Thai preset (e.g. "18 ต.ค. 2569"). */
  formatShortDate: (
    date: ThaiDateInput,
    options?: { thaiDigits?: boolean },
  ): string => {
    const { calDate, absDay } = toBuddhistPresetInputs(date);
    return formatThaiShortDatePreset(calDate, absDay, {
      numberingSystem: options?.thaiDigits ? "thai" : "latn",
    });
  },
  /** Formats date using Thai slash preset (e.g. "18/10/2569"). */
  formatSlashDate: (
    date: ThaiDateInput,
    options?: { thaiDigits?: boolean },
  ): string => {
    const { calDate, absDay } = toBuddhistPresetInputs(date);
    return formatThaiSlashDatePreset(calDate, absDay, {
      numberingSystem: options?.thaiDigits ? "thai" : "latn",
    });
  },
  /** Adjusts date using financial Business Day Conventions ("following", "modified-following", "preceding", "unadjusted"). */
  adjustBusinessDate,
  /** Calculates financial day-count fraction ("ACT/365", "ACT/360", "ACT/ACT", "30/360"). */
  dayCountFraction: calculateDayCountFraction,
  /** Calculates accrued interest (gross, withholding tax, net) in THB using standard day-count conventions. */
  accruedInterest: calculateAccruedInterest,
  /** Computes AP/AR commercial payment due date ("NET30", "NET60", "EOM", "EOM+30") with billing cut-off and BOT holiday rolling. */
  paymentDueDate: calculatePaymentDueDate,
  /** Returns official Thai Social Security (ประกันสังคม) stepped wage ceiling (15k / 17.5k / 20k / 23k) for a given year or date. */
  ssoWageCeiling: getThaiSsoWageCeiling,
  /** Calculates monthly Thai Social Security (มาตรา 33 / มาตรา 39) employee & employer contributions. */
  ssoContribution: calculateThaiSsoContribution,
  /** Computes official SSO monthly filing deadline (สปส. 1-10: 15th of following month + e-Payment 7 business days). */
  ssoDeadline: getSsoFilingDeadline,
  /** Computes HR probation milestones (119th day cutoff before severance, 120th day severance eligibility, evaluation date). */
  probation: calculateProbationEndDate,
  /** Computes exact continuous employee service tenure (`years`, `months`, `days`, `totalDays`) under Thai Labour Law. */
  serviceTenure: calculateServiceTenure,
  /** Computes statutory severance pay across all 6 tiers of Section 118 (30 to 400 days) + 600,000 THB tax exemption. */
  severancePay: calculateThaiSeverancePay,
  /** Computes prorated monthly salary in THB for mid-month hires/resignations (`calendar-30`, `actual-calendar-days`, `business-days`). */
  proratedSalary: calculateThaiProratedSalary,
  /** Computes corporate payroll disbursement date rolling across weekends and BOT holidays (`preceding` by default). */
  payday: getThaiPayday,
  /** Computes cross-border settlement date (T+N) defaulting to `["TH-BOT", ...counterpartyCalendars]`. */
  settlement: (
    tradeDate: JointDateInput,
    settlementDays: number,
    calendars: readonly HolidayTarget[] = ["TH-BOT"],
    options?: Readonly<SettlementDateOptions>,
  ): SettlementDateResult =>
    getSettlementDate(tradeDate, settlementDays, calendars, options),
  /** Generates a loan, hire-purchase (`"flat-rate"`), or bond amortization schedule defaulting to Bank of Thailand (`TH-BOT`, `ACT/365F`, `modified-following`). */
  amortization: (
    options: Readonly<AmortizationScheduleOptions>,
  ): AmortizationScheduleResult =>
    generateAmortizationSchedule({
      dayCount: "ACT/365F",
      calendars: ["TH-BOT"],
      rollConvention: "modified-following",
      ...options,
    }),
} as const;
