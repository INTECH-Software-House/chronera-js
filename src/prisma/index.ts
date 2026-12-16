import { chronera, type Chronera } from "../chronera.js";
import { localDate } from "../core/local-date.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import {
  formatPrimitiveIsoDate,
  formatPrimitiveIsoTimestamp,
  primitiveToInstant,
  primitiveToLocalDate,
  resolvePrimitiveInput,
} from "../operations/resolve-primitive.js";

import type {
  DateOrCalendarDate,
  Instant,
  LocalDate,
} from "../public-types.js";

export type PrismaDateInput =
  Chronera | DateOrCalendarDate | Instant | Date | string | number;

/**
 * Serializes any Chronera, LocalDate, CalendarDate, or Date into a UTC-midnight JS `Date`
 * matching Prisma `@db.Date` semantics without local timezone off-by-one-day shifts.
 */
export function toPrismaDate(input: PrismaDateInput): Date {
  const ld = primitiveToLocalDate(resolvePrimitiveInput(input));
  return new Date(Date.UTC(ld.year, ld.month - 1, ld.day, 0, 0, 0, 0));
}

/**
 * Deserializes a Prisma `@db.Date` JS `Date` (or ISO date string) into a pure `LocalDate`
 * reading UTC date fields so the local machine timezone never shifts the day.
 */
export function fromPrismaDate(value: Date | string): LocalDate {
  if (typeof value === "string") {
    return primitiveToLocalDate(resolvePrimitiveInput(value));
  }
  return localDate(
    value.getUTCFullYear(),
    value.getUTCMonth() + 1,
    value.getUTCDate(),
  );
}

/**
 * Serializes any timestamp input cleanly for a Prisma `@db.Timestamptz` / `DateTime` field.
 */
export function toPrismaDateTime(input: PrismaDateInput): Date {
  const inst = primitiveToInstant(resolvePrimitiveInput(input));
  return new Date(inst.epochMilliseconds);
}

/**
 * Deserializes a Prisma `DateTime` value into a pure immutable Chronera `Instant`.
 */
export function fromPrismaDateTime(value: Date | string | number): Instant {
  if (value instanceof Date) {
    return instantFromEpochMilliseconds(value.getTime());
  }
  return primitiveToInstant(resolvePrimitiveInput(value));
}

/**
 * Wraps a Prisma `Date`, `DateTime`, or ISO string into a fluent immutable `Chronera` instance.
 */
export function toPrismaChronera(value: Date | string | number): Chronera {
  return chronera(value);
}

/**
 * Formats a Prisma `Date` or `LocalDate` strictly as ISO `YYYY-MM-DD` for cursor pagination or raw SQL.
 */
export function formatPrismaSqlDate(input: PrismaDateInput): string {
  return formatPrimitiveIsoDate(
    primitiveToLocalDate(resolvePrimitiveInput(input)),
  );
}

/**
 * Formats a Prisma `DateTime` value as RFC 3339 / ISO 8601 UTC timestamp for cursor pagination or raw SQL.
 */
export function formatPrismaSqlTimestamp(input: PrismaDateInput): string {
  return formatPrimitiveIsoTimestamp(
    primitiveToInstant(resolvePrimitiveInput(input)),
  );
}

export interface PrismaChroneraExtensionConfig {
  /** Custom extension identifier surfaced in Prisma diagnostics. Defaults to `"chronera-dates"`. */
  readonly name?: string;
}

/**
 * Creates a zero-dependency Prisma `$extends` client extension adding deterministic date helpers
 * (`$toLocalDate`, `$toPrismaDate`, `$toInstant`) without mutating global prototypes.
 */
export function createChroneraPrismaExtension(
  config: Readonly<PrismaChroneraExtensionConfig> = {},
): {
  readonly name: string;
  readonly client: {
    readonly $toLocalDate: (value: Date | string) => LocalDate;
    readonly $toPrismaDate: (input: PrismaDateInput) => Date;
    readonly $toInstant: (value: Date | string | number) => Instant;
    readonly $toChronera: (value: Date | string | number) => Chronera;
  };
} {
  return {
    name: config.name ?? "chronera-dates",
    client: {
      $toLocalDate: fromPrismaDate,
      $toPrismaDate: toPrismaDate,
      $toInstant: fromPrismaDateTime,
      $toChronera: toPrismaChronera,
    },
  };
}
