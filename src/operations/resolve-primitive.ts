import { parseGregorianMonthCode } from "../core/gregorian-math.js";
import { localDate } from "../core/local-date.js";
import { localTime } from "../core/local-time.js";
import { localDateTime } from "../core/local-date-time.js";
import {
  instantFromDate,
  instantFromEpochMilliseconds,
} from "../core/instant.js";
import { zonedDateTime } from "../core/zoned-date-time.js";
import { ChroneraError } from "../errors/errors.js";
import { parseLocalDate } from "../parse/parse-local-date.js";
import { parseInstant } from "../parse/parse-instant.js";
import { convertCalendarDate } from "./convert-calendar-date.js";
import { formatIXDTF, isIXDTF, parseIXDTF } from "./ixdtf.js";
import { getZonedFields } from "./zoned-operations.js";
import { getNowDate } from "../runtime/clock.js";

import type {
  CalendarDate,
  CalendarId,
  Instant,
  LocalDate,
  LocalDateTime,
  LocalTime,
  TimeZoneId,
  ZonedDateTime,
} from "../public-types.js";

export type PrimitiveResolvableValue =
  | { readonly kind: "local-date"; readonly value: LocalDate }
  | { readonly kind: "instant"; readonly value: Instant }
  | { readonly kind: "zoned-date-time"; readonly value: ZonedDateTime }
  | { readonly kind: "calendar-date"; readonly value: CalendarDate }
  | { readonly kind: "local-date-time"; readonly value: LocalDateTime }
  | { readonly kind: "local-time"; readonly value: LocalTime };

function utcDateFromMs(ms: number): LocalDate {
  const d = new Date(ms);
  return localDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/**
 * Lightweight universal date/time resolver for adapters and tree-shakeable subpaths.
 * Supports strings (ISO date, ISO timestamp, IXDTF), `Date`, epoch ms, domain primitives,
 * duck-typed `Chronera`/Day.js/Moment objects, and TC39 `Temporal*Like` objects
 * without importing the heavy `Chronera` facade or `thai-*` / `temporal` modules.
 */
export function resolvePrimitiveInput(
  input: unknown,
):
  | LocalDate
  | Instant
  | ZonedDateTime
  | CalendarDate
  | LocalDateTime
  | LocalTime {
  if (input === null || input === undefined) {
    return instantFromDate(getNowDate());
  }
  if (input instanceof Date) {
    return instantFromDate(input);
  }
  if (typeof input === "number") {
    return instantFromEpochMilliseconds(input);
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (isIXDTF(trimmed)) {
      return parseIXDTF(trimmed);
    }
    if (
      trimmed.includes("T") ||
      trimmed.endsWith("Z") ||
      /[+-]\d{2}:?\d{2}$/.test(trimmed)
    ) {
      return parseInstant(trimmed);
    }
    return parseLocalDate(trimmed);
  }
  if (typeof input === "object") {
    if (
      "toLocalDate" in input &&
      typeof (input as { toLocalDate?: unknown }).toLocalDate === "function"
    ) {
      if (
        "value" in input &&
        typeof (input as { value?: unknown }).value === "object" &&
        (input as { value: unknown }).value !== null &&
        "kind" in (input as { value: object }).value
      ) {
        return (
          input as {
            value:
              | LocalDate
              | Instant
              | ZonedDateTime
              | CalendarDate
              | LocalDateTime
              | LocalTime;
          }
        ).value;
      }
      return (input as { toLocalDate(): LocalDate }).toLocalDate();
    }
    if ("kind" in input) {
      return input as
        | LocalDate
        | Instant
        | ZonedDateTime
        | CalendarDate
        | LocalDateTime
        | LocalTime;
    }

    const rec = input as Record<string, unknown>;
    if (typeof rec["timeZoneId"] === "string") {
      const ms =
        typeof rec["epochMilliseconds"] === "number"
          ? Math.trunc(rec["epochMilliseconds"])
          : typeof rec["epochNanoseconds"] === "bigint"
            ? Number(rec["epochNanoseconds"] / 1_000_000n)
            : Number.NaN;
      if (Number.isFinite(ms)) {
        const rawCal = (rec["calendarId"] as string | undefined) ?? "gregory";
        const cal: CalendarId =
          rawCal === "iso8601" ? "gregory" : (rawCal as CalendarId);
        return zonedDateTime(
          instantFromEpochMilliseconds(ms),
          rec["timeZoneId"] as TimeZoneId,
          cal,
        );
      }
    }
    if (typeof rec["epochMilliseconds"] === "number") {
      return instantFromEpochMilliseconds(Math.trunc(rec["epochMilliseconds"]));
    }
    if (typeof rec["epochNanoseconds"] === "bigint") {
      return instantFromEpochMilliseconds(
        Number(rec["epochNanoseconds"] / 1_000_000n),
      );
    }
    if (
      typeof rec["year"] === "number" &&
      typeof rec["month"] === "number" &&
      typeof rec["day"] === "number"
    ) {
      let y = (rec["isoYear"] as number | undefined) ?? rec["year"];
      let m = (rec["isoMonth"] as number | undefined) ?? rec["month"];
      let d = (rec["isoDay"] as number | undefined) ?? rec["day"];
      if (
        typeof rec["isoYear"] !== "number" &&
        typeof rec["calendarId"] === "string" &&
        rec["calendarId"] !== "iso8601" &&
        rec["calendarId"] !== "gregory" &&
        typeof rec["toString"] === "function"
      ) {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(
          String((rec["toString"] as () => unknown)()),
        );
        if (match) {
          y = Number.parseInt(match[1]!, 10);
          m = Number.parseInt(match[2]!, 10);
          d = Number.parseInt(match[3]!, 10);
        }
      }
      const ld = localDate(y, m, d);
      if (typeof rec["hour"] === "number") {
        return localDateTime(
          ld,
          localTime(
            rec["hour"],
            (rec["minute"] as number | undefined) ?? 0,
            (rec["second"] as number | undefined) ?? 0,
            (rec["millisecond"] as number | undefined) ?? 0,
          ),
        );
      }
      return ld;
    }
    if (typeof rec["hour"] === "number" && typeof rec["minute"] === "number") {
      return localTime(
        rec["hour"],
        rec["minute"],
        (rec["second"] as number | undefined) ?? 0,
        (rec["millisecond"] as number | undefined) ?? 0,
      );
    }

    if (typeof rec["toDate"] === "function") {
      const d = (rec["toDate"] as () => unknown)();
      if (d instanceof Date && !Number.isNaN(d.getTime())) {
        return instantFromDate(d);
      }
    }
    if (typeof rec["toISOString"] === "function") {
      const s = (rec["toISOString"] as () => unknown)();
      if (typeof s === "string") {
        return resolvePrimitiveInput(s);
      }
    }
    if (typeof rec["valueOf"] === "function") {
      try {
        const v = (rec["valueOf"] as () => unknown)();
        if (typeof v === "number" && Number.isFinite(v)) {
          return instantFromEpochMilliseconds(v);
        }
        if (v instanceof Date && !Number.isNaN(v.getTime())) {
          return instantFromDate(v);
        }
      } catch {
        // Ignore Temporal objects throwing TypeError on .valueOf()
      }
    }
  }

  throw new ChroneraError(
    "CHRONERA_INVALID_DATE",
    `Unsupported input type for Chronera primitive resolution: ${typeof input}`,
  );
}

export function primitiveToLocalDate(
  val:
    | LocalDate
    | Instant
    | ZonedDateTime
    | CalendarDate
    | LocalDateTime
    | LocalTime,
): LocalDate {
  if (val.kind === "local-date") return val;
  if (val.kind === "local-date-time") return val.date;
  if (val.kind === "instant") return utcDateFromMs(val.epochMilliseconds);
  if (val.kind === "zoned-date-time") {
    const f = getZonedFields(val);
    return localDate(f.year, f.month, f.day);
  }
  if (val.kind === "calendar-date") {
    if (val.calendar === "gregory" && val.month !== undefined) {
      return localDate(val.year, val.month, val.day);
    }
    const greg = convertCalendarDate(val, "gregory").value;
    const m = greg.month ?? parseGregorianMonthCode(greg.monthCode) ?? 1;
    return localDate(greg.year, m, greg.day);
  }
  const now = getNowDate();
  return localDate(
    now.getUTCFullYear(),
    now.getUTCMonth() + 1,
    now.getUTCDate(),
  );
}

export function primitiveToInstant(
  val:
    | LocalDate
    | Instant
    | ZonedDateTime
    | CalendarDate
    | LocalDateTime
    | LocalTime,
): Instant {
  if (val.kind === "instant") return val;
  if (val.kind === "zoned-date-time") return val.instant;
  if (val.kind === "local-date") {
    return instantFromEpochMilliseconds(
      Date.UTC(val.year, val.month - 1, val.day),
    );
  }
  if (val.kind === "calendar-date") {
    const ld = primitiveToLocalDate(val);
    return instantFromEpochMilliseconds(
      Date.UTC(ld.year, ld.month - 1, ld.day),
    );
  }
  if (val.kind === "local-date-time") {
    return instantFromEpochMilliseconds(
      Date.UTC(
        val.date.year,
        val.date.month - 1,
        val.date.day,
        val.time.hour,
        val.time.minute,
        val.time.second,
        val.time.millisecond,
      ),
    );
  }
  const now = getNowDate();
  return instantFromEpochMilliseconds(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      val.hour,
      val.minute,
      val.second,
      val.millisecond,
    ),
  );
}

export function primitiveToZonedDateTime(
  val:
    | LocalDate
    | Instant
    | ZonedDateTime
    | CalendarDate
    | LocalDateTime
    | LocalTime,
  timeZone: TimeZoneId = "UTC",
  calendar: CalendarId = "gregory",
): ZonedDateTime {
  if (val.kind === "zoned-date-time") {
    return zonedDateTime(val.instant, timeZone ?? val.timeZone, calendar);
  }
  return zonedDateTime(primitiveToInstant(val), timeZone, calendar);
}

export function formatPrimitiveIsoDate(ld: LocalDate): string {
  return `${String(ld.year).padStart(4, "0")}-${String(ld.month).padStart(2, "0")}-${String(ld.day).padStart(2, "0")}`;
}

export function formatPrimitiveIsoTimestamp(inst: Instant): string {
  return new Date(inst.epochMilliseconds).toISOString();
}

export function formatPrimitiveIxdtf(zdt: ZonedDateTime): string {
  return formatIXDTF(zdt);
}
