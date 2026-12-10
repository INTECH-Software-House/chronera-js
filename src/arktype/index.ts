import { type, type Traversal } from "arktype";
import { Chronera, chronera } from "../chronera.js";
import {
  primitiveToInstant,
  primitiveToLocalDate,
  primitiveToZonedDateTime,
  resolvePrimitiveInput,
} from "../operations/resolve-primitive.js";
import { collectPrimitiveConstraintIssues } from "../operations/validate-schema-options.js";

import type {
  DateOrCalendarDate,
  Instant,
  LocalDate,
} from "../public-types.js";
import type { HolidayTarget } from "../holidays/types.js";

export interface ArkTypeChroneraOptions {
  readonly min?: DateOrCalendarDate | Chronera | string;
  readonly max?: DateOrCalendarDate | Chronera | string;
  readonly future?: boolean;
  readonly past?: boolean;
  readonly businessDay?: boolean | string;
  readonly weekday?: boolean;
  readonly weekend?: boolean;
}

function tryResolvePrimitive(
  val: unknown,
): ReturnType<typeof resolvePrimitiveInput> | null {
  if (val === null || val === undefined) return null;
  try {
    return resolvePrimitiveInput(val);
  } catch {
    return null;
  }
}

function toConstraintOptions(options: ArkTypeChroneraOptions) {
  return {
    ...(options.min !== undefined ? { min: options.min } : {}),
    ...(options.max !== undefined ? { max: options.max } : {}),
    ...(options.future !== undefined ? { future: options.future } : {}),
    ...(options.past !== undefined ? { past: options.past } : {}),
    ...(options.weekday !== undefined ? { weekday: options.weekday } : {}),
    ...(options.weekend !== undefined ? { weekend: options.weekend } : {}),
    ...(options.businessDay
      ? {
          businessDay: (typeof options.businessDay === "string"
            ? options.businessDay
            : "TH") as HolidayTarget,
        }
      : {}),
  };
}

/**
 * ArkType Schema for validating and transforming inputs into an immutable Chronera instance.
 */
export function aChronera(options: ArkTypeChroneraOptions = {}) {
  return type("unknown").pipe((val: unknown, ctx: Traversal) => {
    const prim = tryResolvePrimitive(val);
    if (!prim) {
      return ctx.error({
        code: "predicate",
        expected: "a valid Chronera date, ISO string, Date, or timestamp",
      });
    }

    const errors: string[] = [];
    collectPrimitiveConstraintIssues(
      primitiveToLocalDate(prim),
      primitiveToInstant(prim),
      toConstraintOptions(options),
      (msg) => errors.push(msg),
    );
    if (errors.length > 0) {
      return ctx.error({ code: "predicate", expected: errors[0]! });
    }

    return val instanceof Chronera ? val : chronera(val as string);
  });
}

function createPrimitiveArkTypeSchema<T>(
  options: ArkTypeChroneraOptions,
  mapper: (prim: ReturnType<typeof resolvePrimitiveInput>) => T,
) {
  return type("unknown").pipe((val: unknown, ctx: Traversal): T => {
    const prim = tryResolvePrimitive(val);
    if (!prim) {
      return ctx.error({
        code: "predicate",
        expected: "a valid Chronera date, ISO string, Date, or timestamp",
      }) as unknown as T;
    }

    const errors: string[] = [];
    collectPrimitiveConstraintIssues(
      primitiveToLocalDate(prim),
      primitiveToInstant(prim),
      toConstraintOptions(options),
      (msg) => errors.push(msg),
    );
    if (errors.length > 0) {
      return ctx.error({
        code: "predicate",
        expected: errors[0]!,
      }) as unknown as T;
    }

    return mapper(prim);
  });
}

/**
 * ArkType Schema transforming valid inputs into domain LocalDate.
 */
export function aLocalDate(options: ArkTypeChroneraOptions = {}) {
  return createPrimitiveArkTypeSchema(options, (p) => primitiveToLocalDate(p));
}

/**
 * ArkType Schema transforming valid inputs into domain Instant.
 */
export function aInstant(options: ArkTypeChroneraOptions = {}) {
  return createPrimitiveArkTypeSchema(options, (p) => primitiveToInstant(p));
}

/**
 * ArkType Schema transforming valid inputs into domain ZonedDateTime.
 */
export function aZonedDateTime(options: ArkTypeChroneraOptions = {}) {
  return createPrimitiveArkTypeSchema(options, (p) =>
    primitiveToZonedDateTime(p),
  );
}

// Standalone pipe transformation functions
export const toChronera = (val: unknown, ctx: Traversal): Chronera => {
  if (val instanceof Chronera) return val;
  const prim = tryResolvePrimitive(val);
  if (!prim) {
    return ctx.error({
      code: "predicate",
      expected: "a valid Chronera date",
    }) as unknown as Chronera;
  }
  return chronera(prim);
};

export const toLocalDate = (val: unknown, ctx: Traversal): LocalDate => {
  const prim = tryResolvePrimitive(val);
  if (!prim) {
    return ctx.error({
      code: "predicate",
      expected: "a valid Chronera date",
    }) as unknown as LocalDate;
  }
  return primitiveToLocalDate(prim);
};

export const toInstant = (val: unknown, ctx: Traversal): Instant => {
  const prim = tryResolvePrimitive(val);
  if (!prim) {
    return ctx.error({
      code: "predicate",
      expected: "a valid Chronera date",
    }) as unknown as Instant;
  }
  return primitiveToInstant(prim);
};
