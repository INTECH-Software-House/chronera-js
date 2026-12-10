import { getNowDate } from "../runtime/clock.js";
import { instantFromDate } from "../core/instant.js";
import { isAfter, isBefore } from "./convenience.js";
import {
  isBusinessDay,
  isWeekend,
  isWeekday,
  type BusinessDaysOptions,
} from "./business-days.js";
import { isPublicHoliday } from "./holidays.js";
import {
  formatPrimitiveIsoDate,
  primitiveToInstant,
  primitiveToLocalDate,
  resolvePrimitiveInput,
} from "./resolve-primitive.js";

import type {
  DateOrCalendarDate,
  Instant,
  LocalDate,
} from "../public-types.js";
import type { HolidayTarget } from "../holidays/types.js";

export interface SchemaDateValidationOptions {
  readonly min?:
    DateOrCalendarDate | string | Date | { toLocalDate(): LocalDate };
  readonly minMessage?: string;
  readonly max?:
    DateOrCalendarDate | string | Date | { toLocalDate(): LocalDate };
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
}

function resolveBusinessTarget(
  opt: Exclude<SchemaDateValidationOptions["businessDay"], undefined | false>,
): BusinessDaysOptions | undefined {
  if (opt === true) return undefined;
  if (typeof opt === "object" && !Array.isArray(opt)) {
    return opt as BusinessDaysOptions;
  }
  return { holidays: opt as HolidayTarget | readonly HolidayTarget[] };
}

/**
 * Validates shared schema date/time constraints against resolved `LocalDate` & `Instant` primitives.
 * Calls `addIssue(message)` for every violated constraint.
 */
export function collectPrimitiveConstraintIssues(
  ld: LocalDate,
  inst: Instant,
  options: SchemaDateValidationOptions,
  addIssue: (message: string) => void,
): void {
  if (options.future || options.past) {
    const nowMs = instantFromDate(getNowDate()).epochMilliseconds;
    if (options.future && inst.epochMilliseconds <= nowMs) {
      addIssue(options.futureMessage ?? "Date and time must be in the future");
    }
    if (options.past && inst.epochMilliseconds >= nowMs) {
      addIssue(options.pastMessage ?? "Date and time must be in the past");
    }
  }

  if (options.min !== undefined) {
    const minLd = primitiveToLocalDate(resolvePrimitiveInput(options.min));
    if (isBefore(ld, minLd)) {
      addIssue(
        options.minMessage ??
          `Date must be on or after ${formatPrimitiveIsoDate(minLd)}`,
      );
    }
  }

  if (options.max !== undefined) {
    const maxLd = primitiveToLocalDate(resolvePrimitiveInput(options.max));
    if (isAfter(ld, maxLd)) {
      addIssue(
        options.maxMessage ??
          `Date must be on or before ${formatPrimitiveIsoDate(maxLd)}`,
      );
    }
  }

  if (options.businessDay) {
    const bizOpts = resolveBusinessTarget(options.businessDay);
    if (!isBusinessDay(ld, bizOpts)) {
      addIssue(
        options.businessDayMessage ?? "Date must be a working business day",
      );
    }
  }

  if (
    options.notPublicHoliday &&
    isPublicHoliday(ld, options.notPublicHoliday)
  ) {
    addIssue(
      options.notPublicHolidayMessage ?? "Date must not be a public holiday",
    );
  }

  if (options.weekend && !isWeekend(ld)) {
    addIssue(options.weekendMessage ?? "Date must fall on a weekend");
  }

  if (options.weekday && !isWeekday(ld)) {
    addIssue(options.weekdayMessage ?? "Date must fall on a weekday");
  }
}

export function resolveMinMaxDates(input: unknown): {
  ld: LocalDate;
  inst: Instant;
} {
  const prim = resolvePrimitiveInput(input);
  return {
    ld: primitiveToLocalDate(prim),
    inst: primitiveToInstant(prim),
  };
}
