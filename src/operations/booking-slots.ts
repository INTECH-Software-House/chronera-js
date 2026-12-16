import {
  absoluteDayFromGregorianFields,
  gregorianFieldsFromAbsoluteDay,
} from "../core/absolute-day.js";
import { localDate } from "../core/local-date.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import { ChroneraError } from "../errors/errors.js";
import { parseLocalDate } from "../parse/parse-local-date.js";
import { parseInstant } from "../parse/parse-instant.js";
import { getNowDate } from "../runtime/clock.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "../runtime/timezone.js";
import {
  getShiftsForDay,
  isWorkingScheduleDay,
  zonedFieldsToInstant,
  type BusinessSchedule,
} from "./business-hours.js";

import type { Instant, LocalDate, TimeZoneId } from "../public-types.js";

export type SlotDateTimeInput = Instant | Date | LocalDate | string | number;

export interface BusyIntervalInput {
  readonly start: SlotDateTimeInput;
  readonly end: SlotDateTimeInput;
}

export interface MergedBusyInterval {
  readonly startMs: number;
  readonly endMs: number;
}

export interface AvailableSlotsOptions {
  /** Inclusive range start (`LocalDate`, ISO `"YYYY-MM-DD"`, `Instant`, `Date`, epoch ms, or ISO timestamp). */
  readonly start: SlotDateTimeInput;
  /** Inclusive range end (`LocalDate` / `"YYYY-MM-DD"` extends to 23:59:59.999 local time). */
  readonly end: SlotDateTimeInput;
  /** Working days, shifts, country/custom holidays, and timezone schedule. */
  readonly schedule: BusinessSchedule;
  /** Duration of each bookable slot in minutes (e.g. `30`). */
  readonly durationMinutes: number;
  /** Step increment between candidate slot start times in minutes. Defaults to `durationMinutes`. */
  readonly stepMinutes?: number;
  /** Required free buffer before each booked slot in minutes. Defaults to `0`. */
  readonly bufferBeforeMinutes?: number;
  /** Required free buffer after each booked slot in minutes. Defaults to `0`. */
  readonly bufferAfterMinutes?: number;
  /** Minimum advance notice in minutes from `now`. Defaults to `0`. */
  readonly minLeadMinutes?: number;
  /** Reference time for `minLeadMinutes` filtering. Defaults to active Chronera clock (`getNowDate()`). */
  readonly now?: Instant | Date | string | number;
  /** Busy/blocked intervals to subtract from working hours. */
  readonly busy?: readonly BusyIntervalInput[];
  /** Maximum number of slots returned (`1..5000`). Defaults to `500`. */
  readonly maxSlots?: number;
}

export interface AvailableSlot {
  readonly start: Instant;
  readonly end: Instant;
  readonly startIso: string;
  readonly endIso: string;
  readonly date: LocalDate;
  readonly startTime: string;
  readonly endTime: string;
  readonly timeZone: TimeZoneId;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

function formatClockHm(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

function resolveInstantMs(
  input: SlotDateTimeInput,
  timeZone: TimeZoneId,
  boundary: "start" | "end",
): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new ChroneraError("CHRONERA_INVALID_INSTANT", "Invalid epoch ms.");
    }
    return input;
  }
  if (input instanceof Date) {
    const ms = input.getTime();
    if (!Number.isFinite(ms)) {
      throw new ChroneraError("CHRONERA_INVALID_DATE", "Invalid JS Date.");
    }
    return ms;
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const ld = parseLocalDate(trimmed);
      return zonedFieldsToInstant(
        ld.year,
        ld.month,
        ld.day,
        boundary === "end" ? 86_399_999 : 0,
        timeZone,
      ).epochMilliseconds;
    }
    return parseInstant(trimmed).epochMilliseconds;
  }
  if (typeof input === "object" && input !== null && "kind" in input) {
    if (input.kind === "instant") {
      return input.epochMilliseconds;
    }
    if (input.kind === "local-date") {
      return zonedFieldsToInstant(
        input.year,
        input.month,
        input.day,
        boundary === "end" ? 86_399_999 : 0,
        timeZone,
      ).epochMilliseconds;
    }
  }
  throw new ChroneraError(
    "CHRONERA_INVALID_DATE",
    "Invalid date/time input for slot calculation.",
  );
}

/**
 * Normalizes and merges overlapping or adjacent busy intervals in O(N log N).
 */
export function mergeBusyIntervals(
  intervals: readonly BusyIntervalInput[],
  timeZone: TimeZoneId = "UTC",
  padBeforeMs = 0,
  padAfterMs = 0,
): MergedBusyInterval[] {
  if (intervals.length === 0) return [];
  const raw: MergedBusyInterval[] = [];

  for (const item of intervals) {
    const s = resolveInstantMs(item.start, timeZone, "start") - padBeforeMs;
    const e = resolveInstantMs(item.end, timeZone, "end") + padAfterMs;
    if (e > s) {
      raw.push({ startMs: s, endMs: e });
    }
  }

  raw.sort((a, b) => a.startMs - b.startMs);
  const merged: MergedBusyInterval[] = [];

  for (const cur of raw) {
    const prev = merged[merged.length - 1];
    if (prev && cur.startMs <= prev.endMs) {
      merged[merged.length - 1] = {
        startMs: prev.startMs,
        endMs: Math.max(prev.endMs, cur.endMs),
      };
    } else {
      merged.push(cur);
    }
  }

  return merged;
}

/**
 * Generates bookable appointment slots over a business schedule (supporting shifts,
 * country holidays / TH-BOT, DST timezones, existing busy intervals, buffers, and lead notice).
 */
export function getAvailableSlots(
  options: Readonly<AvailableSlotsOptions>,
): AvailableSlot[] {
  const {
    durationMinutes,
    stepMinutes = durationMinutes,
    bufferBeforeMinutes = 0,
    bufferAfterMinutes = 0,
    minLeadMinutes = 0,
    maxSlots = 500,
    schedule,
  } = options;

  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `durationMinutes must be > 0; received ${durationMinutes}.`,
    );
  }
  if (!Number.isFinite(stepMinutes) || stepMinutes <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `stepMinutes must be > 0; received ${stepMinutes}.`,
    );
  }
  if (bufferBeforeMinutes < 0 || bufferAfterMinutes < 0 || minLeadMinutes < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "Buffers and minLeadMinutes cannot be negative.",
    );
  }

  const timeZone: TimeZoneId = schedule.timeZone ?? "UTC";
  validateTimeZone(timeZone);

  const searchStartMs = resolveInstantMs(options.start, timeZone, "start");
  const searchEndMs = resolveInstantMs(options.end, timeZone, "end");
  if (searchEndMs < searchStartMs) {
    return [];
  }

  const nowMs =
    options.now !== undefined
      ? resolveInstantMs(options.now, timeZone, "start")
      : getNowDate().getTime();
  const minEffectiveStartMs = Math.max(
    searchStartMs,
    nowMs + minLeadMinutes * 60_000,
  );
  if (minEffectiveStartMs > searchEndMs || maxSlots <= 0) {
    return [];
  }

  const durationMs = durationMinutes * 60_000;
  const stepMs = stepMinutes * 60_000;
  const busyBlocks = mergeBusyIntervals(
    options.busy ?? [],
    timeZone,
    bufferAfterMinutes * 60_000,
    bufferBeforeMinutes * 60_000,
  );

  const startLocal = projectInstantToZonedFields(
    instantFromEpochMilliseconds(minEffectiveStartMs),
    timeZone,
  );
  const endLocal = projectInstantToZonedFields(
    instantFromEpochMilliseconds(searchEndMs),
    timeZone,
  );
  const startAbs = absoluteDayFromGregorianFields(
    startLocal.year,
    startLocal.month,
    startLocal.day,
  );
  const endAbs = absoluteDayFromGregorianFields(
    endLocal.year,
    endLocal.month,
    endLocal.day,
  );

  const slots: AvailableSlot[] = [];
  let busyIdx = 0;

  for (let abs = startAbs; abs <= endAbs && slots.length < maxSlots; abs++) {
    if (!isWorkingScheduleDay(abs, schedule)) continue;

    const g = gregorianFieldsFromAbsoluteDay(abs);
    const dayShifts = getShiftsForDay(abs, schedule);
    const slotDate = localDate(g.year, g.month, g.day);

    for (const shift of dayShifts) {
      if (slots.length >= maxSlots) break;

      const shiftOriginMs = zonedFieldsToInstant(
        g.year,
        g.month,
        g.day,
        shift.startMs,
        timeZone,
      ).epochMilliseconds;
      const shiftCloseMs = zonedFieldsToInstant(
        g.year,
        g.month,
        g.day,
        shift.endMs,
        timeZone,
      ).epochMilliseconds;

      const windowStart = Math.max(shiftOriginMs, minEffectiveStartMs);
      const windowEnd = Math.min(shiftCloseMs, searchEndMs);
      if (windowEnd - windowStart < durationMs) continue;

      const initialStep = Math.max(
        0,
        Math.ceil((windowStart - shiftOriginMs) / stepMs),
      );
      let cursor = shiftOriginMs + initialStep * stepMs;

      while (cursor + durationMs <= windowEnd && slots.length < maxSlots) {
        const slotEnd = cursor + durationMs;

        while (
          busyIdx < busyBlocks.length &&
          busyBlocks[busyIdx]!.endMs <= cursor
        ) {
          busyIdx++;
        }

        const activeBusy = busyBlocks[busyIdx];
        if (
          activeBusy &&
          activeBusy.startMs < slotEnd &&
          activeBusy.endMs > cursor
        ) {
          const skipStep = Math.ceil(
            (activeBusy.endMs - shiftOriginMs) / stepMs,
          );
          cursor = Math.max(cursor + stepMs, shiftOriginMs + skipStep * stepMs);
          continue;
        }

        const startInst = instantFromEpochMilliseconds(cursor);
        const endInst = instantFromEpochMilliseconds(slotEnd);
        const startF = projectInstantToZonedFields(startInst, timeZone);
        const endF = projectInstantToZonedFields(endInst, timeZone);

        slots.push({
          start: startInst,
          end: endInst,
          startIso: new Date(cursor).toISOString(),
          endIso: new Date(slotEnd).toISOString(),
          date: slotDate,
          startTime: formatClockHm(startF.hour, startF.minute),
          endTime: formatClockHm(endF.hour, endF.minute),
          timeZone,
        });

        cursor += stepMs;
      }
    }
  }

  return slots;
}
