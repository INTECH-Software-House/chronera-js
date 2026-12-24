import { instantFromEpochMilliseconds } from "../core/instant.js";
import { ChroneraError } from "../errors/errors.js";
import { getNowDate } from "../runtime/clock.js";
import { validateTimeZone } from "../runtime/timezone.js";
import { mergeBusyIntervals, type BusyIntervalInput } from "./booking-slots.js";
import {
  addBusinessHours,
  diffInBusinessHours,
  type BusinessSchedule,
} from "./business-hours.js";
import {
  primitiveToInstant,
  resolvePrimitiveInput,
} from "./resolve-primitive.js";

import type { Instant } from "../public-types.js";

export type SlaTimestampInput = Instant | Date | string | number;

export type SlaStatus = "on-track" | "at-risk" | "breached" | "met";

export interface EvaluateSlaOptions {
  /** Timestamp when the ticket, case, or order SLA clock started. */
  readonly openedAt: SlaTimestampInput;
  /** Target SLA budget in business hours (e.g. `4`, `8`, `24`). Required if `targetBusinessMinutes` is omitted. */
  readonly targetBusinessHours?: number;
  /** Target SLA budget in business minutes (takes precedence over `targetBusinessHours` if set). */
  readonly targetBusinessMinutes?: number;
  /** Business hours, shift windows, weekends, statutory holidays (`TH`, `TH-BOT`, `SG`, `MY`, etc.), and timezone. */
  readonly schedule?: BusinessSchedule;
  /** Current evaluation timestamp. Defaults to active Chronera clock (`getNowDate()`). */
  readonly now?: SlaTimestampInput;
  /** Completion/resolution timestamp. When provided and within budget, status becomes `"met"`. */
  readonly resolvedAt?: SlaTimestampInput;
  /** Intervals during which the SLA clock was paused (e.g. awaiting customer reply). Only working time paused is credited. */
  readonly pausedIntervals?: readonly BusyIntervalInput[];
  /** Consumption ratio (`0..1`) at which an active SLA transitions from `"on-track"` to `"at-risk"`. Defaults to `0.8`. */
  readonly warningThreshold?: number;
}

export interface SlaEvaluationResult {
  readonly status: SlaStatus;
  readonly openedAt: Instant;
  readonly evaluatedAt: Instant;
  readonly deadline: Instant;
  readonly deadlineIso: string;
  readonly targetBusinessMs: number;
  readonly elapsedBusinessMs: number;
  readonly remainingBusinessMs: number;
  readonly pausedBusinessMs: number;
  readonly breachedByMs: number;
  /** Percentage of SLA budget consumed (`0..100+`, rounded to 2 decimal places). */
  readonly percentConsumed: number;
  /** `true` if the SLA is currently paused at `evaluatedAt` (and not yet resolved). */
  readonly isPaused: boolean;
}

function resolveSlaInstant(input: SlaTimestampInput, field: string): Instant {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new ChroneraError(
        "CHRONERA_INVALID_INSTANT",
        `Invalid ${field} epoch timestamp.`,
      );
    }
    return instantFromEpochMilliseconds(input);
  }
  if (input instanceof Date) {
    const ms = input.getTime();
    if (!Number.isFinite(ms)) {
      throw new ChroneraError(
        "CHRONERA_INVALID_INSTANT",
        `Invalid ${field} JS Date.`,
      );
    }
    return instantFromEpochMilliseconds(ms);
  }
  return primitiveToInstant(resolvePrimitiveInput(input));
}

/**
 * Evaluates an Enterprise SLA clock (CRM, Helpdesk, Banking Ops, Logistics)
 * honoring multi-shift working hours, weekends, 20-country statutory/bank holidays,
 * and customer-pending pause intervals without double-crediting non-working hours.
 */
export function evaluateSla(
  options: Readonly<EvaluateSlaOptions>,
): SlaEvaluationResult {
  const schedule = options.schedule ?? {};
  const timeZone = schedule.timeZone ?? "UTC";
  validateTimeZone(timeZone);

  const targetBusinessMs =
    options.targetBusinessMinutes !== undefined
      ? Math.round(options.targetBusinessMinutes * 60_000)
      : options.targetBusinessHours !== undefined
        ? Math.round(options.targetBusinessHours * 3_600_000)
        : Number.NaN;

  if (!Number.isFinite(targetBusinessMs) || targetBusinessMs <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "evaluateSla requires a positive targetBusinessHours or targetBusinessMinutes.",
    );
  }

  const warningThreshold = options.warningThreshold ?? 0.8;
  if (
    !Number.isFinite(warningThreshold) ||
    warningThreshold < 0 ||
    warningThreshold > 1
  ) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `warningThreshold must be between 0 and 1; received ${warningThreshold}.`,
    );
  }

  const openedAt = resolveSlaInstant(options.openedAt, "openedAt");
  const isResolved = options.resolvedAt !== undefined;
  const evaluatedAt = isResolved
    ? resolveSlaInstant(options.resolvedAt!, "resolvedAt")
    : options.now !== undefined
      ? resolveSlaInstant(options.now, "now")
      : instantFromEpochMilliseconds(getNowDate().getTime());

  const openedMs = openedAt.epochMilliseconds;
  const evalMs = evaluatedAt.epochMilliseconds;

  let pausedBusinessMs = 0;
  let isPaused = false;

  if (options.pausedIntervals && options.pausedIntervals.length > 0) {
    const merged = mergeBusyIntervals(options.pausedIntervals, timeZone);
    for (const p of merged) {
      if (!isResolved && p.startMs <= evalMs && evalMs < p.endMs) {
        isPaused = true;
      }
      const clampedStart = Math.max(p.startMs, openedMs);
      const clampedEnd = Math.min(p.endMs, evalMs);
      if (clampedEnd > clampedStart) {
        const pausedHours = diffInBusinessHours(
          instantFromEpochMilliseconds(clampedEnd),
          instantFromEpochMilliseconds(clampedStart),
          schedule,
        );
        pausedBusinessMs += Math.round(pausedHours * 3_600_000);
      }
    }
  }

  const grossBusinessMs =
    evalMs <= openedMs
      ? 0
      : Math.round(
          diffInBusinessHours(evaluatedAt, openedAt, schedule) * 3_600_000,
        );

  const elapsedBusinessMs = Math.max(0, grossBusinessMs - pausedBusinessMs);
  const remainingBusinessMs = Math.max(0, targetBusinessMs - elapsedBusinessMs);
  const breachedByMs = Math.max(0, elapsedBusinessMs - targetBusinessMs);

  const deadline = addBusinessHours(
    openedAt,
    (targetBusinessMs + pausedBusinessMs) / 3_600_000,
    schedule,
  );

  const ratio = elapsedBusinessMs / targetBusinessMs;
  const percentConsumed = Math.round(ratio * 10_000) / 100;

  let status: SlaStatus;
  if (breachedByMs > 0) {
    status = "breached";
  } else if (isResolved) {
    status = "met";
  } else if (ratio >= warningThreshold) {
    status = "at-risk";
  } else {
    status = "on-track";
  }

  return {
    status,
    openedAt,
    evaluatedAt,
    deadline,
    deadlineIso: new Date(deadline.epochMilliseconds).toISOString(),
    targetBusinessMs,
    elapsedBusinessMs,
    remainingBusinessMs,
    pausedBusinessMs,
    breachedByMs,
    percentConsumed,
    isPaused,
  };
}
