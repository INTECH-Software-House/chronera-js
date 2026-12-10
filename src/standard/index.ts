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

/** Standard Schema Specification v1 Issue interface. */
export interface StandardIssue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
}

/** Standard Schema Specification v1 Result. */
export type StandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardIssue> };

/**
 * Standard Schema Specification v1 Schema interface.
 * Compatible with TanStack Form, tRPC, React Hook Form, and all Standard Schema consumers.
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: "chronera";
    readonly validate: (
      value: unknown,
    ) => StandardResult<Output> | Promise<StandardResult<Output>>;
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    };
  };
}

/** Options for Chronera Standard Schema validation. */
export interface StandardChroneraOptions {
  readonly min?: DateOrCalendarDate | string | Date | Chronera;
  readonly minMessage?: string;
  readonly max?: DateOrCalendarDate | string | Date | Chronera;
  readonly maxMessage?: string;
  readonly future?: boolean;
  readonly futureMessage?: string;
  readonly past?: boolean;
  readonly pastMessage?: string;
  readonly businessDay?:
    boolean | HolidayTarget | readonly HolidayTarget[] | BusinessDaysOptions;
  readonly businessDayMessage?: string;
  readonly notPublicHoliday?: HolidayTarget | readonly HolidayTarget[];
  readonly notPublicHolidayMessage?: string;
  readonly weekend?: boolean;
  readonly weekendMessage?: string;
  readonly weekday?: boolean;
  readonly weekdayMessage?: string;
  readonly invalidMessage?: string;
}

function validatePrimitive<T>(
  val: unknown,
  options: StandardChroneraOptions,
  mapper: (prim: ReturnType<typeof resolvePrimitiveInput>) => T,
): StandardResult<T> {
  if (val === null || val === undefined) {
    return {
      issues: [{ message: options.invalidMessage ?? "Expected date input" }],
    };
  }

  let prim: ReturnType<typeof resolvePrimitiveInput>;
  try {
    prim = resolvePrimitiveInput(val);
  } catch (err) {
    return {
      issues: [
        {
          message:
            options.invalidMessage ??
            (err instanceof Error ? err.message : "Invalid date input"),
        },
      ],
    };
  }

  const issues: StandardIssue[] = [];
  collectPrimitiveConstraintIssues(
    primitiveToLocalDate(prim),
    primitiveToInstant(prim),
    options,
    (message) => issues.push({ message }),
  );

  if (issues.length > 0) return { issues };
  return { value: mapper(prim) };
}

function makeStandardSchema<T>(
  validateFn: (value: unknown) => StandardResult<T>,
): StandardSchemaV1<unknown, T> {
  return {
    "~standard": {
      version: 1,
      vendor: "chronera",
      validate: validateFn,
    },
  };
}

/**
 * Creates a zero-dependency schema compliant with the official Standard Schema specification (`~standard`).
 */
export function standardChronera(
  options: StandardChroneraOptions = {},
): StandardSchemaV1<unknown, Chronera> {
  return makeStandardSchema((value) =>
    validatePrimitive(value, options, () =>
      value instanceof Chronera ? value : chronera(value as ChroneraInput),
    ),
  );
}

/**
 * Creates a Standard Schema that validates date inputs and outputs a primitive `LocalDate`.
 */
export function standardLocalDate(
  options: StandardChroneraOptions = {},
): StandardSchemaV1<unknown, LocalDate> {
  return makeStandardSchema((value) =>
    validatePrimitive(value, options, (p) => primitiveToLocalDate(p)),
  );
}

/**
 * Creates a Standard Schema that validates date/time inputs and outputs a primitive `Instant`.
 */
export function standardInstant(
  options: StandardChroneraOptions = {},
): StandardSchemaV1<unknown, Instant> {
  return makeStandardSchema((value) =>
    validatePrimitive(value, options, (p) => primitiveToInstant(p)),
  );
}

/**
 * Creates a Standard Schema that validates date/time inputs and outputs an immutable `ZonedDateTime`.
 */
export function standardZonedDateTime(
  timeZone: string = "UTC",
  options: StandardChroneraOptions = {},
): StandardSchemaV1<unknown, ZonedDateTime> {
  return makeStandardSchema((value) =>
    validatePrimitive(value, options, (p) =>
      primitiveToZonedDateTime(p, timeZone),
    ),
  );
}
