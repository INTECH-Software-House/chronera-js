import {
  absoluteDayFromGregorianFields,
  gregorianFieldsFromAbsoluteDay,
} from "../core/absolute-day.js";
import { daysInGregorianMonth } from "../core/gregorian-math.js";
import { localDate } from "../core/local-date.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import { ChroneraError } from "../errors/errors.js";
import { getNowDate } from "../runtime/clock.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "../runtime/timezone.js";
import { diffInDays } from "./convenience.js";
import {
  primitiveToInstant,
  primitiveToLocalDate,
  resolvePrimitiveInput,
} from "./resolve-primitive.js";
import { zonedFieldsToInstant } from "./business-hours.js";

import type { Instant, LocalDate, TimeZoneId } from "../public-types.js";

export type BillingInterval = "weekly" | "monthly" | "quarterly" | "yearly";

export interface BillingCycleOptions {
  readonly interval: BillingInterval;
  readonly intervalCount?: number;
  readonly anchorDay?: number;
}

export interface BillingCycleWindow {
  readonly cycleIndex: number;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly totalDays: number;
  readonly elapsedDays: number;
  readonly remainingDays: number;
  readonly progress: number;
}

export interface ProrationOptions {
  readonly cycleStart: Instant | Date | LocalDate | string | number;
  readonly cycleEnd: Instant | Date | LocalDate | string | number;
  readonly changeAt: Instant | Date | LocalDate | string | number;
  readonly oldPrice: number;
  readonly newPrice: number;
  readonly precision?: number;
}

export interface SubscriptionProrationResult {
  readonly totalCycleMs: number;
  readonly remainingMs: number;
  readonly usedRatio: number;
  readonly unusedRatio: number;
  readonly creditAmount: number;
  readonly chargeAmount: number;
  readonly netAmount: number;
}

export interface QuotaResetOptions {
  readonly period: "daily" | "monthly";
  readonly timeZone?: TimeZoneId;
  readonly resetDay?: number;
  readonly now?: Instant | Date | string | number;
}

export interface QuotaResetWindowResult {
  readonly timeZone: TimeZoneId;
  readonly periodStart: Instant;
  readonly periodEnd: Instant;
  readonly nextResetAt: Instant;
  readonly secondsUntilReset: number;
  readonly resetIso: string;
}

const roundMoney = (val: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
};

function addAnchoredMonths(
  anchor: LocalDate,
  anchorDay: number,
  monthsToAdd: number,
): LocalDate {
  const totalMonths = anchor.year * 12 + (anchor.month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;
  const maxDay = daysInGregorianMonth(targetYear, targetMonth);
  return localDate(targetYear, targetMonth, Math.min(anchorDay, maxDay));
}

/**
 * Computes the exact billing date at `cycleNumber >= 0` directly from `anchorDate`,
 * preserving original anchor day (e.g. Jan 31 -> Feb 28/29 -> Mar 31 without clamping drift).
 */
export function nextBillingDate(
  anchorDateInput: LocalDate | Date | string,
  cycleNumber: number,
  interval: BillingInterval,
  intervalCount = 1,
  anchorDayOverride?: number,
): LocalDate {
  if (!Number.isInteger(cycleNumber) || cycleNumber < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `cycleNumber must be an integer >= 0; received ${cycleNumber}.`,
    );
  }
  if (!Number.isInteger(intervalCount) || intervalCount <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `intervalCount must be an integer > 0; received ${intervalCount}.`,
    );
  }

  const anchor = primitiveToLocalDate(resolvePrimitiveInput(anchorDateInput));
  const effectiveAnchorDay = anchorDayOverride ?? anchor.day;
  if (effectiveAnchorDay < 1 || effectiveAnchorDay > 31) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `anchorDay must be between 1 and 31; received ${effectiveAnchorDay}.`,
    );
  }

  const step = cycleNumber * intervalCount;
  switch (interval) {
    case "weekly": {
      const baseAbs = absoluteDayFromGregorianFields(
        anchor.year,
        anchor.month,
        anchor.day,
      );
      const next = gregorianFieldsFromAbsoluteDay(baseAbs + step * 7);
      return localDate(next.year, next.month, next.day);
    }
    case "monthly":
      return addAnchoredMonths(anchor, effectiveAnchorDay, step);
    case "quarterly":
      return addAnchoredMonths(anchor, effectiveAnchorDay, step * 3);
    case "yearly":
      return addAnchoredMonths(anchor, effectiveAnchorDay, step * 12);
  }
}

/**
 * Resolves the active subscription billing cycle window `[startDate, endDate)` containing `referenceDate`.
 */
export function getBillingCycleWindow(
  anchorDateInput: LocalDate | Date | string,
  referenceDateInput: LocalDate | Date | string,
  options: Readonly<BillingCycleOptions>,
): BillingCycleWindow {
  const anchor = primitiveToLocalDate(resolvePrimitiveInput(anchorDateInput));
  const ref = primitiveToLocalDate(resolvePrimitiveInput(referenceDateInput));
  const intervalCount = options.intervalCount ?? 1;
  const anchorDay = options.anchorDay ?? anchor.day;

  if (diffInDays(ref, anchor) < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "referenceDate cannot be earlier than anchorDate.",
    );
  }

  // Approximate cycle start then scan linearly (+/- 2 steps) in O(1)
  const roughMonths =
    (ref.year - anchor.year) * 12 + (ref.month - anchor.month);
  let idx = 0;
  if (options.interval === "weekly") {
    idx = Math.max(
      0,
      Math.floor(diffInDays(ref, anchor) / (7 * intervalCount)),
    );
  } else {
    const monthsPerCycle =
      options.interval === "monthly"
        ? intervalCount
        : options.interval === "quarterly"
          ? 3 * intervalCount
          : 12 * intervalCount;
    idx = Math.max(0, Math.floor(roughMonths / monthsPerCycle) - 1);
  }

  while (true) {
    const cycleStart = nextBillingDate(
      anchor,
      idx,
      options.interval,
      intervalCount,
      anchorDay,
    );
    const cycleEnd = nextBillingDate(
      anchor,
      idx + 1,
      options.interval,
      intervalCount,
      anchorDay,
    );

    if (diffInDays(ref, cycleEnd) < 0 && diffInDays(ref, cycleStart) >= 0) {
      const totalDays = diffInDays(cycleEnd, cycleStart);
      const elapsedDays = diffInDays(ref, cycleStart);
      const remainingDays = Math.max(0, totalDays - elapsedDays);
      return {
        cycleIndex: idx,
        startDate: cycleStart,
        endDate: cycleEnd,
        totalDays,
        elapsedDays,
        remainingDays,
        progress: totalDays > 0 ? elapsedDays / totalDays : 1,
      };
    }
    idx++;
  }
}

/**
 * Calculates millisecond-accurate subscription upgrade/downgrade proration.
 */
export function calculateSubscriptionProration(
  options: Readonly<ProrationOptions>,
): SubscriptionProrationResult {
  const precision = options.precision ?? 2;
  const startMs = primitiveToInstant(
    resolvePrimitiveInput(options.cycleStart),
  ).epochMilliseconds;
  const endMs = primitiveToInstant(
    resolvePrimitiveInput(options.cycleEnd),
  ).epochMilliseconds;
  const changeMs = primitiveToInstant(
    resolvePrimitiveInput(options.changeAt),
  ).epochMilliseconds;

  if (endMs <= startMs) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "cycleEnd must be strictly after cycleStart.",
    );
  }

  const totalCycleMs = endMs - startMs;
  const clampedChangeMs = Math.min(endMs, Math.max(startMs, changeMs));
  const remainingMs = endMs - clampedChangeMs;
  const unusedRatio = remainingMs / totalCycleMs;
  const usedRatio = 1 - unusedRatio;

  const creditAmount = roundMoney(options.oldPrice * unusedRatio, precision);
  const chargeAmount = roundMoney(options.newPrice * unusedRatio, precision);
  const netAmount = roundMoney(chargeAmount - creditAmount, precision);

  return {
    totalCycleMs,
    remainingMs,
    usedRatio,
    unusedRatio,
    creditAmount,
    chargeAmount,
    netAmount,
  };
}

/**
 * Calculates local-midnight DST-safe SaaS usage/quota reset windows (`daily` or `monthly`)
 * for the specified IANA time zone.
 */
export function getQuotaResetWindow(
  options: Readonly<QuotaResetOptions>,
): QuotaResetWindowResult {
  const timeZone: TimeZoneId = options.timeZone ?? "UTC";
  validateTimeZone(timeZone);

  const nowMs =
    options.now !== undefined
      ? primitiveToInstant(resolvePrimitiveInput(options.now)).epochMilliseconds
      : getNowDate().getTime();
  const z = projectInstantToZonedFields(
    instantFromEpochMilliseconds(nowMs),
    timeZone,
  );

  let periodStart: Instant;
  let nextResetAt: Instant;

  if (options.period === "daily") {
    periodStart = zonedFieldsToInstant(z.year, z.month, z.day, 0, timeZone);
    const nextDay = gregorianFieldsFromAbsoluteDay(
      absoluteDayFromGregorianFields(z.year, z.month, z.day) + 1,
    );
    nextResetAt = zonedFieldsToInstant(
      nextDay.year,
      nextDay.month,
      nextDay.day,
      0,
      timeZone,
    );
  } else {
    const resetDay = options.resetDay ?? 1;
    if (!Number.isInteger(resetDay) || resetDay < 1 || resetDay > 31) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        `resetDay must be between 1 and 31; received ${resetDay}.`,
      );
    }

    const thisMonthMax = daysInGregorianMonth(z.year, z.month);
    const thisMonthResetDay = Math.min(resetDay, thisMonthMax);
    const thisMonthAnchor = zonedFieldsToInstant(
      z.year,
      z.month,
      thisMonthResetDay,
      0,
      timeZone,
    );

    if (nowMs >= thisMonthAnchor.epochMilliseconds) {
      periodStart = thisMonthAnchor;
      const nextM = addAnchoredMonths(
        localDate(z.year, z.month, thisMonthResetDay),
        resetDay,
        1,
      );
      nextResetAt = zonedFieldsToInstant(
        nextM.year,
        nextM.month,
        nextM.day,
        0,
        timeZone,
      );
    } else {
      const prevM = addAnchoredMonths(
        localDate(z.year, z.month, thisMonthResetDay),
        resetDay,
        -1,
      );
      periodStart = zonedFieldsToInstant(
        prevM.year,
        prevM.month,
        prevM.day,
        0,
        timeZone,
      );
      nextResetAt = thisMonthAnchor;
    }
  }

  const periodEnd = instantFromEpochMilliseconds(
    nextResetAt.epochMilliseconds - 1,
  );
  const secondsUntilReset = Math.max(
    0,
    Math.ceil((nextResetAt.epochMilliseconds - nowMs) / 1000),
  );

  return {
    timeZone,
    periodStart,
    periodEnd,
    nextResetAt,
    secondsUntilReset,
    resetIso: new Date(nextResetAt.epochMilliseconds).toISOString(),
  };
}
