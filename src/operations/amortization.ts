import { localDate } from "../core/local-date.js";
import { ChroneraError } from "../errors/errors.js";
import { addMonths } from "./convenience.js";
import {
  adjustJointBusinessDate,
  type JointDateInput,
} from "./joint-settlement.js";
import {
  calculateDayCountFraction,
  type BusinessDayConvention,
  type DayCountConvention,
} from "./thai-banking.js";
import { resolveThaiLocalDate } from "./thai-fiscal.js";

import type { HolidayTarget } from "../holidays/types.js";
import type { LocalDate } from "../public-types.js";

export type AmortizationMethod = "annuity" | "flat-rate" | "interest-only";

export type PaymentFrequency =
  "monthly" | "quarterly" | "semiannual" | "annual";

export interface AmortizationScheduleOptions {
  /** Loan or installment principal amount (must be > 0). */
  readonly principal: number;
  /** Annual interest rate as decimal (e.g. `0.06` for 6% p.a., must be >= 0). */
  readonly annualRate: number;
  /** Number of scheduled installments (`1..600`). */
  readonly installments: number;
  /** Origination / contract start date. Payment #1 occurs 1 frequency period after this date. */
  readonly startDate: JointDateInput;
  /**
   * Amortization calculation method:
   * - `"annuity"` (default): Reducing-balance equal periodic payment (PMT — home/personal loans).
   * - `"flat-rate"`: Constant flat interest on original principal (Thai hire-purchase / auto leasing).
   * - `"interest-only"`: Periodic interest coupons with principal repaid at maturity (bullet / bond).
   */
  readonly method?: AmortizationMethod;
  /** Payment frequency. Defaults to `"monthly"`. */
  readonly frequency?: PaymentFrequency;
  /**
   * Financial day-count convention for interest accrual (`"30/360"`, `"ACT/365F"`, `"ACT/365"`, `"ACT/360"`, `"ACT/ACT"`).
   * Defaults to `"30/360"` for exact level annuity or `"ACT/365F"` when specified for Thai commercial banking.
   */
  readonly dayCount?: DayCountConvention;
  /**
   * Optional holiday calendars for business-day roll adjustment (e.g. `["TH-BOT"]` or `["US", "TH-BOT"]`).
   * When omitted or empty, dates remain unadjusted unless `rollConvention` is combined with calendars.
   */
  readonly calendars?: readonly HolidayTarget[];
  /**
   * Business-day roll convention applied when `calendars` is non-empty.
   * Defaults to `"modified-following"` when `calendars` is provided, otherwise `"unadjusted"`.
   */
  readonly rollConvention?: BusinessDayConvention;
  /** Include observed/substituted holidays when adjusting payment dates. Defaults to `true`. */
  readonly includeObserved?: boolean;
  /** Decimal places for minor-unit rounding (e.g. `2` for THB/USD, `0` for JPY). Defaults to `2`. */
  readonly currencyDecimals?: number;
}

export interface AmortizationEntry {
  readonly installmentNumber: number;
  readonly periodStartDate: LocalDate;
  readonly scheduledDate: LocalDate;
  readonly paymentDate: LocalDate;
  readonly isAdjusted: boolean;
  readonly accrualDays: number;
  readonly yearFraction: number;
  readonly openingBalance: number;
  readonly payment: number;
  readonly principal: number;
  readonly interest: number;
  readonly endingBalance: number;
}

export interface AmortizationScheduleResult {
  readonly method: AmortizationMethod;
  readonly frequency: PaymentFrequency;
  readonly dayCount: DayCountConvention;
  readonly rollConvention: BusinessDayConvention;
  readonly principal: number;
  readonly annualRate: number;
  readonly installments: number;
  readonly totalInterest: number;
  readonly totalPayment: number;
  readonly firstPaymentDate: LocalDate;
  readonly maturityDate: LocalDate;
  readonly entries: readonly AmortizationEntry[];
}

const FREQUENCY_MONTHS: Readonly<Record<PaymentFrequency, number>> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

function resolveStartLocalDate(input: JointDateInput): LocalDate {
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

function sameLocalDate(a: LocalDate, b: LocalDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * Generates an enterprise-grade, penny-reconciled loan, leasing, or bond payment schedule
 * supporting reducing-balance (`"annuity"`), Thai hire-purchase (`"flat-rate"`), and
 * `"interest-only"` bullet structures with sticky end-of-month clamping, exact day-count
 * conventions, and multi-market holiday roll adjustments.
 */
export function generateAmortizationSchedule(
  options: Readonly<AmortizationScheduleOptions>,
): AmortizationScheduleResult {
  const {
    principal,
    annualRate,
    installments,
    method = "annuity",
    frequency = "monthly",
    dayCount = "30/360",
    calendars,
    includeObserved = true,
    currencyDecimals = 2,
  } = options;

  if (!Number.isFinite(principal) || principal <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `principal must be a finite number > 0; received ${principal}.`,
    );
  }
  if (!Number.isFinite(annualRate) || annualRate < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `annualRate must be a finite number >= 0; received ${annualRate}.`,
    );
  }
  if (
    !Number.isInteger(installments) ||
    installments < 1 ||
    installments > 600
  ) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `installments must be an integer between 1 and 600; received ${installments}.`,
    );
  }
  if (
    !Number.isInteger(currencyDecimals) ||
    currencyDecimals < 0 ||
    currencyDecimals > 6
  ) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `currencyDecimals must be an integer between 0 and 6; received ${currencyDecimals}.`,
    );
  }

  const originDate = resolveStartLocalDate(options.startDate);
  const hasCalendars = Array.isArray(calendars) && calendars.length > 0;
  const rollConvention: BusinessDayConvention =
    options.rollConvention ??
    (hasCalendars ? "modified-following" : "unadjusted");

  const monthsPerPeriod = FREQUENCY_MONTHS[frequency];
  const periodsPerYear = 12 / monthsPerPeriod;
  const scale = 10 ** currencyDecimals;
  const toMinor = (v: number): number => Math.round(v * scale);
  const fromMinor = (m: number): number => m / scale;

  const principalMinor = toMinor(principal);
  const periodicRate = annualRate / periodsPerYear;

  // Target level payment in minor units for reducing-balance annuity
  let targetPmtMinor = 0;
  if (method === "annuity") {
    if (periodicRate === 0) {
      targetPmtMinor = Math.round(principalMinor / installments);
    } else {
      const factor = (1 + periodicRate) ** installments;
      const exactPmt = (principal * periodicRate * factor) / (factor - 1);
      targetPmtMinor = toMinor(exactPmt);
    }
  }

  // Flat-rate total interest and per-period integer slices
  const totalFlatInterestMinor =
    method === "flat-rate"
      ? toMinor(principal * annualRate * (installments / periodsPerYear))
      : 0;
  const baseFlatPrincipalMinor = Math.floor(principalMinor / installments);
  const baseFlatInterestMinor = Math.floor(
    totalFlatInterestMinor / installments,
  );

  const entries: AmortizationEntry[] = [];
  let balanceMinor = principalMinor;
  let totalInterestMinor = 0;
  let totalPaymentMinor = 0;
  let prevPaymentDate = originDate;

  for (let k = 1; k <= installments; k++) {
    // Sticky anchor off originDate ensures Jan 31 -> Feb 28 -> Mar 31 -> Apr 30
    const scheduledDate = addMonths(
      originDate,
      k * monthsPerPeriod,
      "constrain",
    ) as LocalDate;

    const paymentDate =
      hasCalendars && rollConvention !== "unadjusted"
        ? adjustJointBusinessDate(scheduledDate, calendars, rollConvention, {
            includeObserved,
          })
        : scheduledDate;

    const dc = calculateDayCountFraction(
      prevPaymentDate,
      paymentDate,
      dayCount,
    );
    const openingMinor = balanceMinor;

    let interestMinor = 0;
    let paidPrincipalMinor = 0;
    let paymentMinor = 0;

    if (method === "flat-rate") {
      if (k === installments) {
        paidPrincipalMinor = openingMinor;
        interestMinor = totalFlatInterestMinor - totalInterestMinor;
      } else {
        paidPrincipalMinor = baseFlatPrincipalMinor;
        interestMinor = baseFlatInterestMinor;
      }
      paymentMinor = paidPrincipalMinor + interestMinor;
    } else if (method === "interest-only") {
      interestMinor = toMinor(
        fromMinor(openingMinor) * annualRate * dc.yearFraction,
      );
      paidPrincipalMinor = k === installments ? openingMinor : 0;
      paymentMinor = paidPrincipalMinor + interestMinor;
    } else {
      // Reducing-balance annuity
      interestMinor = toMinor(
        fromMinor(openingMinor) * annualRate * dc.yearFraction,
      );
      if (k === installments) {
        paidPrincipalMinor = openingMinor;
        paymentMinor = paidPrincipalMinor + interestMinor;
      } else {
        const desiredPrincipal = Math.max(0, targetPmtMinor - interestMinor);
        paidPrincipalMinor = Math.min(openingMinor, desiredPrincipal);
        paymentMinor = paidPrincipalMinor + interestMinor;
      }
    }

    const endingMinor = openingMinor - paidPrincipalMinor;
    balanceMinor = endingMinor;
    totalInterestMinor += interestMinor;
    totalPaymentMinor += paymentMinor;

    entries.push({
      installmentNumber: k,
      periodStartDate: prevPaymentDate,
      scheduledDate,
      paymentDate,
      isAdjusted: !sameLocalDate(scheduledDate, paymentDate),
      accrualDays: dc.days,
      yearFraction: dc.yearFraction,
      openingBalance: fromMinor(openingMinor),
      payment: fromMinor(paymentMinor),
      principal: fromMinor(paidPrincipalMinor),
      interest: fromMinor(interestMinor),
      endingBalance: fromMinor(endingMinor),
    });

    prevPaymentDate = paymentDate;
  }

  return {
    method,
    frequency,
    dayCount,
    rollConvention,
    principal: fromMinor(principalMinor),
    annualRate,
    installments,
    totalInterest: fromMinor(totalInterestMinor),
    totalPayment: fromMinor(totalPaymentMinor),
    firstPaymentDate: entries[0]!.paymentDate,
    maturityDate: entries[entries.length - 1]!.paymentDate,
    entries,
  };
}
