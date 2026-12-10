import { z } from "zod";
import { chronera, Chronera, type ChroneraInput } from "../chronera.js";
import {
  primitiveToInstant,
  primitiveToLocalDate,
  primitiveToZonedDateTime,
  resolvePrimitiveInput,
} from "../operations/resolve-primitive.js";
import { collectPrimitiveConstraintIssues } from "../operations/validate-schema-options.js";
import type {
  BusinessDaysOptions,
  DateOrCalendarDate,
  HolidayTarget,
  Instant,
  LocalDate,
  ZonedDateTime,
} from "../public-types.js";

/**
 * Options for Chronera Zod validation schema.
 */
export interface ZChroneraOptions {
  /** Minimum allowed date (inclusive). */
  readonly min?: DateOrCalendarDate | string | Date;
  /** Custom error message when value is before `min`. */
  readonly minMessage?: string;
  /** Maximum allowed date (inclusive). */
  readonly max?: DateOrCalendarDate | string | Date;
  /** Custom error message when value is after `max`. */
  readonly maxMessage?: string;
  /** Requires the date/time to be in the future relative to validation time. */
  readonly future?: boolean;
  /** Custom error message when value is not in the future. */
  readonly futureMessage?: string;
  /** Requires the date/time to be in the past relative to validation time. */
  readonly past?: boolean;
  /** Custom error message when value is not in the past. */
  readonly pastMessage?: string;
  /**
   * Requires the date to be an official working business day.
   * Can be `true` (default calendar), a country code ("TH", "SG"), an array of countries, or full options.
   */
  readonly businessDay?:
    boolean | HolidayTarget | readonly HolidayTarget[] | BusinessDaysOptions;
  /** Custom error message when value is not a business day. */
  readonly businessDayMessage?: string;
  /** Requires the date to NOT be an official statutory public holiday. */
  readonly notPublicHoliday?: HolidayTarget | readonly HolidayTarget[];
  /** Custom error message when value falls on a public holiday. */
  readonly notPublicHolidayMessage?: string;
  /** Requires the date to fall on a weekend. */
  readonly weekend?: boolean;
  /** Custom error message when value is not on a weekend. */
  readonly weekendMessage?: string;
  /** Requires the date to fall on a weekday (Monday-Friday or regional custom weekdays). */
  readonly weekday?: boolean;
  /** Custom error message when value is not on a weekday. */
  readonly weekdayMessage?: string;
  /** Custom error message when input cannot be parsed into a valid date/time. */
  readonly invalidMessage?: string;
}

function buildPrimitiveZodSchema<T>(
  options: ZChroneraOptions,
  mapper: (prim: ReturnType<typeof resolvePrimitiveInput>) => T,
) {
  const base = z.custom<unknown>((val) => val !== null && val !== undefined, {
    message: options.invalidMessage ?? "Expected date input",
  });

  return base.transform((val, ctx): T => {
    let prim: ReturnType<typeof resolvePrimitiveInput>;
    try {
      prim = resolvePrimitiveInput(val);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        message:
          options.invalidMessage ??
          (err instanceof Error ? err.message : "Invalid date input"),
      });
      return z.NEVER;
    }

    collectPrimitiveConstraintIssues(
      primitiveToLocalDate(prim),
      primitiveToInstant(prim),
      options,
      (message) => ctx.addIssue({ code: "custom", message }),
    );

    return mapper(prim);
  });
}

/**
 * Creates a Zod schema that validates date/time inputs (ISO string, timestamp, Date, etc.)
 * and transforms them into an immutable `Chronera` instance.
 */
export function zChronera(options: ZChroneraOptions = {}) {
  const base = z.custom<unknown>((val) => val !== null && val !== undefined, {
    message: options.invalidMessage ?? "Expected date input",
  });

  return base
    .transform((val, ctx): Chronera => {
      if (val instanceof Chronera) return val;
      try {
        return chronera(val as ChroneraInput);
      } catch (err) {
        ctx.addIssue({
          code: "custom",
          message:
            options.invalidMessage ??
            (err instanceof Error ? err.message : "Invalid date input"),
        });
        return z.NEVER;
      }
    })
    .superRefine((c, ctx) => {
      collectPrimitiveConstraintIssues(
        c.toLocalDate(),
        c.toInstant(),
        options,
        (message) => ctx.addIssue({ code: "custom", message }),
      );
    });
}

/**
 * Creates a Zod schema that validates date inputs and transforms them into a primitive `LocalDate`.
 */
export function zLocalDate(options: ZChroneraOptions = {}) {
  return buildPrimitiveZodSchema(options, (prim): LocalDate =>
    primitiveToLocalDate(prim),
  );
}

/**
 * Creates a Zod schema that validates date/time inputs and transforms them into a primitive `Instant`.
 */
export function zInstant(options: ZChroneraOptions = {}) {
  return buildPrimitiveZodSchema(options, (prim): Instant =>
    primitiveToInstant(prim),
  );
}

/**
 * Creates a Zod schema that validates date/time inputs (including RFC 9557 IXDTF)
 * and transforms them into an immutable `ZonedDateTime`.
 */
export function zZonedDateTime(
  timeZone: string = "UTC",
  options: ZChroneraOptions = {},
) {
  return buildPrimitiveZodSchema(options, (prim): ZonedDateTime =>
    primitiveToZonedDateTime(prim, timeZone),
  );
}
