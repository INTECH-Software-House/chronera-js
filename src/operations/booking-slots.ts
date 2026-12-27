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

export interface TeamResourceSchedule {
  /** Unique identifier of the person, room, or resource (e.g. `"dr-somchai"`, `"room-a"`). */
  readonly id: string;
  /** Resource-specific working days, shifts, holidays, and IANA timezone. */
  readonly schedule: BusinessSchedule;
  /** Existing busy/blocked intervals for this resource. */
  readonly busy?: readonly BusyIntervalInput[];
  /** Required free buffer before each booked slot for this resource (minutes). Defaults to `0`. */
  readonly bufferBeforeMinutes?: number;
  /** Required free buffer after each booked slot for this resource (minutes). Defaults to `0`. */
  readonly bufferAfterMinutes?: number;
}

export type TeamAvailabilityMode = "all" | "any";

export interface TeamAvailableSlotsOptions {
  /** Inclusive range start (`LocalDate`, ISO `"YYYY-MM-DD"`, `Instant`, `Date`, epoch ms, or ISO timestamp). */
  readonly start: SlotDateTimeInput;
  /** Inclusive range end (`LocalDate` / `"YYYY-MM-DD"` extends to 23:59:59.999 in `displayTimeZone`). */
  readonly end: SlotDateTimeInput;
  /** One or more resource schedules (each with its own timezone, shifts, holidays, and busy blocks). */
  readonly resources: readonly TeamResourceSchedule[];
  /**
   * Availability aggregation mode:
   * - `"all"` (default): Collective / panel intersection — every resource must be free simultaneously.
   * - `"any"`: Round-robin / pooled — at least one resource is free (with `availableResourceIds` listed).
   */
  readonly mode?: TeamAvailabilityMode;
  /** Duration of each bookable slot in minutes (must be > 0). */
  readonly durationMinutes: number;
  /** Step increment between candidate slot starts in minutes. Defaults to `durationMinutes`. */
  readonly stepMinutes?: number;
  /** Minimum advance notice in minutes from `now`. Defaults to `0`. */
  readonly minLeadMinutes?: number;
  /** Reference time for `minLeadMinutes` filtering. Defaults to active Chronera clock (`getNowDate()`). */
  readonly now?: Instant | Date | string | number;
  /** IANA timezone used to anchor the slot grid and format `date`, `startTime`, `endTime`. Defaults to first resource's timezone or `"UTC"`. */
  readonly displayTimeZone?: TimeZoneId;
  /** Maximum number of slots returned (`1..5000`). Defaults to `500`. */
  readonly maxSlots?: number;
}

export interface TeamAvailableSlot extends AvailableSlot {
  /** Ordered list of resource IDs available for this exact slot. */
  readonly availableResourceIds: readonly string[];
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

function subtractBusyFromInterval(
  winStart: number,
  winEnd: number,
  busy: readonly MergedBusyInterval[],
): MergedBusyInterval[] {
  if (winEnd <= winStart) return [];
  const free: MergedBusyInterval[] = [];
  let cursor = winStart;

  for (const b of busy) {
    if (b.endMs <= cursor) continue;
    if (b.startMs >= winEnd) break;
    if (b.startMs > cursor) {
      free.push({ startMs: cursor, endMs: Math.min(b.startMs, winEnd) });
    }
    cursor = Math.max(cursor, b.endMs);
    if (cursor >= winEnd) break;
  }

  if (cursor < winEnd) {
    free.push({ startMs: cursor, endMs: winEnd });
  }
  return free;
}

function computeResourceFreeWindows(
  resource: Readonly<TeamResourceSchedule>,
  minEffectiveStartMs: number,
  searchEndMs: number,
): MergedBusyInterval[] {
  const tz: TimeZoneId = resource.schedule.timeZone ?? "UTC";
  validateTimeZone(tz);
  const bufBefore = resource.bufferBeforeMinutes ?? 0;
  const bufAfter = resource.bufferAfterMinutes ?? 0;
  if (bufBefore < 0 || bufAfter < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "Resource buffers cannot be negative.",
    );
  }

  const busyBlocks = mergeBusyIntervals(
    resource.busy ?? [],
    tz,
    bufAfter * 60_000,
    bufBefore * 60_000,
  );

  const startLocal = projectInstantToZonedFields(
    instantFromEpochMilliseconds(minEffectiveStartMs),
    tz,
  );
  const endLocal = projectInstantToZonedFields(
    instantFromEpochMilliseconds(searchEndMs),
    tz,
  );
  const startAbs =
    absoluteDayFromGregorianFields(
      startLocal.year,
      startLocal.month,
      startLocal.day,
    ) - 1;
  const endAbs =
    absoluteDayFromGregorianFields(
      endLocal.year,
      endLocal.month,
      endLocal.day,
    ) + 1;

  const freeWindows: MergedBusyInterval[] = [];

  for (let abs = startAbs; abs <= endAbs; abs++) {
    if (!isWorkingScheduleDay(abs, resource.schedule)) continue;
    const g = gregorianFieldsFromAbsoluteDay(abs);
    const dayShifts = getShiftsForDay(abs, resource.schedule);

    for (const shift of dayShifts) {
      const shiftOriginMs = zonedFieldsToInstant(
        g.year,
        g.month,
        g.day,
        shift.startMs,
        tz,
      ).epochMilliseconds;
      const shiftCloseMs = zonedFieldsToInstant(
        g.year,
        g.month,
        g.day,
        shift.endMs,
        tz,
      ).epochMilliseconds;
      const wStart = Math.max(shiftOriginMs, minEffectiveStartMs);
      const wEnd = Math.min(shiftCloseMs, searchEndMs);
      if (wEnd <= wStart) continue;

      for (const seg of subtractBusyFromInterval(wStart, wEnd, busyBlocks)) {
        const prev = freeWindows[freeWindows.length - 1];
        if (prev && seg.startMs <= prev.endMs) {
          freeWindows[freeWindows.length - 1] = {
            startMs: prev.startMs,
            endMs: Math.max(prev.endMs, seg.endMs),
          };
        } else {
          freeWindows.push(seg);
        }
      }
    }
  }

  return freeWindows;
}

function intersectIntervals(
  a: readonly MergedBusyInterval[],
  b: readonly MergedBusyInterval[],
): MergedBusyInterval[] {
  const result: MergedBusyInterval[] = [];
  let i = 0;
  let j = 0;

  while (i < a.length && j < b.length) {
    const x = a[i]!;
    const y = b[j]!;
    const startMs = Math.max(x.startMs, y.startMs);
    const endMs = Math.min(x.endMs, y.endMs);
    if (endMs > startMs) {
      result.push({ startMs, endMs });
    }
    if (x.endMs < y.endMs) {
      i++;
    } else {
      j++;
    }
  }

  return result;
}

function unionIntervals(
  lists: readonly (readonly MergedBusyInterval[])[],
): MergedBusyInterval[] {
  const flat: MergedBusyInterval[] = [];
  for (const list of lists) {
    for (const item of list) {
      flat.push(item);
    }
  }
  if (flat.length === 0) return [];
  flat.sort((a, b) => a.startMs - b.startMs);
  const merged: MergedBusyInterval[] = [flat[0]!];
  for (let i = 1; i < flat.length; i++) {
    const cur = flat[i]!;
    const prev = merged[merged.length - 1]!;
    if (cur.startMs <= prev.endMs) {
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

function coversInterval(
  windows: readonly MergedBusyInterval[],
  startMs: number,
  endMs: number,
): boolean {
  let lo = 0;
  let hi = windows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const w = windows[mid]!;
    if (w.endMs <= startMs) {
      lo = mid + 1;
    } else if (w.startMs > startMs) {
      hi = mid - 1;
    } else {
      return w.startMs <= startMs && w.endMs >= endMs;
    }
  }
  return false;
}

/**
 * Computes bookable team / multi-resource appointment slots across independent schedules,
 * timezones, holidays, shifts, buffers, and busy intervals:
 * - `mode: "all"` (collective / panel intersection): every resource must be free simultaneously.
 * - `mode: "any"` (round-robin / pooled): at least one resource is free, with `availableResourceIds` enumerated.
 */
export function findTeamAvailableSlots(
  options: Readonly<TeamAvailableSlotsOptions>,
): TeamAvailableSlot[] {
  const {
    resources,
    mode = "all",
    durationMinutes,
    stepMinutes = durationMinutes,
    minLeadMinutes = 0,
    maxSlots = 500,
  } = options;

  if (!Array.isArray(resources) || resources.length === 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "findTeamAvailableSlots requires at least one resource.",
    );
  }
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
  if (minLeadMinutes < 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      "minLeadMinutes cannot be negative.",
    );
  }

  const seenIds = new Set<string>();
  for (const r of resources) {
    if (!r.id || r.id.trim().length === 0) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        "Each resource must have a non-empty id.",
      );
    }
    if (seenIds.has(r.id)) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        `Duplicate resource id: "${r.id}".`,
      );
    }
    if ((r.bufferBeforeMinutes ?? 0) < 0 || (r.bufferAfterMinutes ?? 0) < 0) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        "Resource buffers cannot be negative.",
      );
    }
    seenIds.add(r.id);
  }

  const displayTimeZone: TimeZoneId =
    options.displayTimeZone ?? resources[0]!.schedule.timeZone ?? "UTC";
  validateTimeZone(displayTimeZone);

  const searchStartMs = resolveInstantMs(
    options.start,
    displayTimeZone,
    "start",
  );
  const searchEndMs = resolveInstantMs(options.end, displayTimeZone, "end");
  if (searchEndMs < searchStartMs || maxSlots <= 0) {
    return [];
  }

  const nowMs =
    options.now !== undefined
      ? resolveInstantMs(options.now, displayTimeZone, "start")
      : getNowDate().getTime();
  const minEffectiveStartMs = Math.max(
    searchStartMs,
    nowMs + minLeadMinutes * 60_000,
  );
  if (minEffectiveStartMs > searchEndMs) {
    return [];
  }

  const perResourceWindows = resources.map((r) => ({
    id: r.id,
    windows: computeResourceFreeWindows(r, minEffectiveStartMs, searchEndMs),
  }));

  let candidateWindows: MergedBusyInterval[];
  if (mode === "all") {
    candidateWindows = perResourceWindows[0]!.windows;
    for (let i = 1; i < perResourceWindows.length; i++) {
      candidateWindows = intersectIntervals(
        candidateWindows,
        perResourceWindows[i]!.windows,
      );
      if (candidateWindows.length === 0) return [];
    }
  } else {
    candidateWindows = unionIntervals(perResourceWindows.map((p) => p.windows));
  }

  const durationMs = durationMinutes * 60_000;
  const stepMs = stepMinutes * 60_000;
  const allResourceIds = resources.map((r) => r.id);
  const slots: TeamAvailableSlot[] = [];

  for (const win of candidateWindows) {
    if (slots.length >= maxSlots) break;
    if (win.endMs - win.startMs < durationMs) continue;

    // Anchor candidate grid to displayTimeZone local midnight so slots align to clean HH:mm ticks
    const f = projectInstantToZonedFields(
      instantFromEpochMilliseconds(win.startMs),
      displayTimeZone,
    );
    const localMidnightMs = zonedFieldsToInstant(
      f.year,
      f.month,
      f.day,
      0,
      displayTimeZone,
    ).epochMilliseconds;

    const firstStep = Math.max(
      0,
      Math.ceil((win.startMs - localMidnightMs) / stepMs),
    );
    let cursor = localMidnightMs + firstStep * stepMs;

    while (cursor + durationMs <= win.endMs && slots.length < maxSlots) {
      const slotEnd = cursor + durationMs;
      const availableResourceIds =
        mode === "all"
          ? allResourceIds
          : perResourceWindows
              .filter((p) => coversInterval(p.windows, cursor, slotEnd))
              .map((p) => p.id);

      if (availableResourceIds.length > 0) {
        const startInst = instantFromEpochMilliseconds(cursor);
        const endInst = instantFromEpochMilliseconds(slotEnd);
        const startF = projectInstantToZonedFields(startInst, displayTimeZone);
        const endF = projectInstantToZonedFields(endInst, displayTimeZone);

        slots.push({
          start: startInst,
          end: endInst,
          startIso: new Date(cursor).toISOString(),
          endIso: new Date(slotEnd).toISOString(),
          date: localDate(startF.year, startF.month, startF.day),
          startTime: formatClockHm(startF.hour, startF.minute),
          endTime: formatClockHm(endF.hour, endF.minute),
          timeZone: displayTimeZone,
          availableResourceIds,
        });
      }

      cursor += stepMs;
    }
  }

  return slots;
}
