import {
  absoluteDayFromGregorianFields,
  gregorianFieldsFromAbsoluteDay,
} from "../core/absolute-day.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import { localDate } from "../core/local-date.js";
import { ChroneraError, ChroneraParseError } from "../errors/errors.js";
import { normalizeInputDigits } from "./field-normalizer.js";
import { parseInstant } from "./parse-instant.js";
import { parseLocalDate } from "./parse-local-date.js";

import type { Instant, LocalDate, SafeParseResult } from "../public-types.js";

export type UnixTimestampUnit =
  "seconds" | "milliseconds" | "microseconds" | "nanoseconds";

export interface UnixTimestampAutoResult {
  readonly instant: Instant;
  readonly detectedUnit: UnixTimestampUnit;
}

export interface FlexibleParseOptions {
  /** Interpret `DD/MM/YYYY` before `MM/DD/YYYY` when ambiguous. Defaults to `true`. */
  readonly dayFirst?: boolean;
  /**
   * Buddhist Era (พ.ศ.) year handling:
   * - `"auto"` (default): Converts years `>= 2400 && <= 2700` via `year - 543` and converts explicit Thai-month 2-digit years.
   * - `true`: Always treats 4-digit years `>= 2400` or 2-digit Thai/slash years (`+2500 - 543`) as Buddhist Era.
   * - `false`: Always parses numeric years literally as CE without BE adjustment.
   */
  readonly preferBuddhistBE?: boolean | "auto";
  /** Allow numeric Excel 1900-epoch serial numbers (e.g. `46312`). Defaults to `false`. */
  readonly acceptExcelSerial?: boolean;
}

export interface FlexibleParseResult {
  readonly kind: "local-date" | "instant";
  readonly value: LocalDate | Instant;
  readonly detectedFormat: string;
  readonly buddhistEraConverted: boolean;
}

const THAI_MONTHS: Record<string, number> = {
  "ม.ค.": 1,
  "ม.ค": 1,
  มกราคม: 1,
  "ก.พ.": 2,
  "ก.พ": 2,
  กุมภาพันธ์: 2,
  "มี.ค.": 3,
  "มี.ค": 3,
  มีนาคม: 3,
  "เม.ย.": 4,
  "เม.ย": 4,
  เมษายน: 4,
  "พ.ค.": 5,
  "พ.ค": 5,
  พฤษภาคม: 5,
  "มิ.ย.": 6,
  "มิ.ย": 6,
  มิถุนายน: 6,
  "ก.ค.": 7,
  "ก.ค": 7,
  กรกฎาคม: 7,
  "ส.ค.": 8,
  "ส.ค": 8,
  สิงหาคม: 8,
  "ก.ย.": 9,
  "ก.ย": 9,
  กันยายน: 9,
  "ต.ค.": 10,
  "ต.ค": 10,
  ตุลาคม: 10,
  "พ.ย.": 11,
  "พ.ย": 11,
  พฤศจิกายน: 11,
  "ธ.ค.": 12,
  "ธ.ค": 12,
  ธันวาคม: 12,
};

const EN_MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function normalizeEraYear(
  rawYear: number,
  preferBE: boolean | "auto",
  hasThaiHint: boolean,
): { readonly year: number; readonly converted: boolean } {
  if (rawYear >= 0 && rawYear < 100) {
    if (preferBE === true || (preferBE === "auto" && hasThaiHint)) {
      return { year: 2500 + rawYear - 543, converted: true };
    }
    return { year: 2000 + rawYear, converted: false };
  }
  if (
    preferBE !== false &&
    rawYear >= 2400 &&
    rawYear <= 2700 &&
    (preferBE === true || preferBE === "auto")
  ) {
    return { year: rawYear - 543, converted: true };
  }
  return { year: rawYear, converted: false };
}

/**
 * Converts an Excel serial date number (Windows 1900 epoch, accounting for Excel's 1900 leap bug)
 * to a strict Gregorian `LocalDate`.
 */
export function fromExcelSerialDate(serial: number): LocalDate {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2_958_465) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Invalid Excel serial date number: ${serial}.`,
    );
  }
  const intSerial = Math.floor(serial);
  // Excel treats serial 60 as non-existent 1900-02-29; serial 1 = 1900-01-01
  const adjustedDays = intSerial > 59 ? intSerial - 2 : intSerial - 1;
  const epoch1900Abs = absoluteDayFromGregorianFields(1900, 1, 1);
  const f = gregorianFieldsFromAbsoluteDay(epoch1900Abs + adjustedDays);
  return localDate(f.year, f.month, f.day);
}

/**
 * Automatically detects whether a numeric epoch timestamp represents seconds, milliseconds,
 * microseconds, or nanoseconds and converts it safely to an `Instant`.
 */
export function parseUnixTimestampAuto(
  input: number | string,
): UnixTimestampAutoResult {
  const num =
    typeof input === "string"
      ? Number(normalizeInputDigits(input).trim())
      : input;
  if (!Number.isFinite(num)) {
    throw new ChroneraParseError(
      "CHRONERA_INVALID_INSTANT",
      `Invalid Unix timestamp input: "${String(input)}".`,
    );
  }
  const abs = Math.abs(num);
  if (abs < 1e11) {
    return {
      instant: instantFromEpochMilliseconds(Math.trunc(num * 1000)),
      detectedUnit: "seconds",
    };
  }
  if (abs < 1e14) {
    return {
      instant: instantFromEpochMilliseconds(Math.trunc(num)),
      detectedUnit: "milliseconds",
    };
  }
  if (abs < 1e17) {
    return {
      instant: instantFromEpochMilliseconds(Math.trunc(num / 1000)),
      detectedUnit: "microseconds",
    };
  }
  return {
    instant: instantFromEpochMilliseconds(Math.trunc(num / 1_000_000)),
    detectedUnit: "nanoseconds",
  };
}

/**
 * Parses messy real-world dates from forms, Excel/CSV imports, webhooks, and Thai text
 * (`"15/10/2569"`, `"29 ต.ค. 2569"`, `"๒๙ ตุลาคม ๒๕๖๙"`, `"Oct 29, 2026"`, ISO, Unix/Excel).
 */
export function parseFlexibleDate(
  input: string | number | Date,
  options: Readonly<FlexibleParseOptions> = {},
): FlexibleParseResult {
  const dayFirst = options.dayFirst ?? true;
  const preferBE = options.preferBuddhistBE ?? "auto";

  if (input instanceof Date) {
    const ms = input.getTime();
    if (!Number.isFinite(ms)) {
      throw new ChroneraParseError("CHRONERA_INVALID_DATE", "Invalid JS Date.");
    }
    return {
      kind: "instant",
      value: instantFromEpochMilliseconds(ms),
      detectedFormat: "js-date",
      buddhistEraConverted: false,
    };
  }

  if (typeof input === "number") {
    if (options.acceptExcelSerial) {
      return {
        kind: "local-date",
        value: fromExcelSerialDate(input),
        detectedFormat: "excel-serial",
        buddhistEraConverted: false,
      };
    }
    const unix = parseUnixTimestampAuto(input);
    return {
      kind: "instant",
      value: unix.instant,
      detectedFormat: `unix-${unix.detectedUnit}`,
      buddhistEraConverted: false,
    };
  }

  if (typeof input !== "string") {
    throw new ChroneraParseError(
      "CHRONERA_PARSE_FAILED",
      `Unsupported input type ${typeof input} for parseFlexibleDate.`,
    );
  }

  const trimmed = normalizeInputDigits(input).trim();
  if (!trimmed || trimmed.length > 256) {
    throw new ChroneraParseError(
      "CHRONERA_PARSE_FAILED",
      `Invalid or empty flexible date input.`,
    );
  }

  // 1. ISO timestamp (with Z or offset)
  if (
    trimmed.includes("T") &&
    (trimmed.endsWith("Z") || /[+-]\d{2}:?\d{2}$/.test(trimmed))
  ) {
    return {
      kind: "instant",
      value: parseInstant(trimmed),
      detectedFormat: "iso-instant",
      buddhistEraConverted: false,
    };
  }

  // 2. ISO YYYY-MM-DD or YYYY/MM/DD (including Buddhist Era 2569-10-29)
  const isoMatch = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const rawYear = Number.parseInt(isoMatch[1]!, 10);
    const { year, converted } = normalizeEraYear(rawYear, preferBE, false);
    return {
      kind: "local-date",
      value: localDate(
        year,
        Number.parseInt(isoMatch[2]!, 10),
        Number.parseInt(isoMatch[3]!, 10),
      ),
      detectedFormat: converted ? "iso-date-be" : "iso-date",
      buddhistEraConverted: converted,
    };
  }

  // 3. Numeric Excel serial or pure Unix numeric string
  if (/^\d{1,19}$/.test(trimmed)) {
    const num = Number(trimmed);
    if (options.acceptExcelSerial && num >= 1 && num <= 2958465) {
      return {
        kind: "local-date",
        value: fromExcelSerialDate(num),
        detectedFormat: "excel-serial",
        buddhistEraConverted: false,
      };
    }
    const unix = parseUnixTimestampAuto(num);
    return {
      kind: "instant",
      value: unix.instant,
      detectedFormat: `unix-${unix.detectedUnit}`,
      buddhistEraConverted: false,
    };
  }

  // 4. Slash or Dash DMY / MDY ("29/10/2569", "29-10-2026", "10/29/26")
  const sepMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2}|\d{4})$/.exec(
    trimmed,
  );
  if (sepMatch) {
    const a = Number.parseInt(sepMatch[1]!, 10);
    const b = Number.parseInt(sepMatch[2]!, 10);
    const rawY = Number.parseInt(sepMatch[3]!, 10);
    const month = dayFirst ? b : a;
    const day = dayFirst ? a : b;
    const { year, converted } = normalizeEraYear(rawY, preferBE, false);
    return {
      kind: "local-date",
      value: localDate(year, month, day),
      detectedFormat: dayFirst ? "dmy-delimited" : "mdy-delimited",
      buddhistEraConverted: converted,
    };
  }

  // 5. Thai named month text ("29 ต.ค. 2569", "29 ตุลาคม พ.ศ. 2569", "29 ต.ค. 69")
  const thaiMatch =
    /^(\d{1,2})\s+([^\s\d]+)\s*(?:พ\.?ศ\.?\s*)?(\d{2}|\d{4})$/.exec(trimmed);
  if (thaiMatch) {
    const mNum = THAI_MONTHS[thaiMatch[2]!] ?? THAI_MONTHS[thaiMatch[2]! + "."];
    if (mNum !== undefined) {
      const day = Number.parseInt(thaiMatch[1]!, 10);
      const rawY = Number.parseInt(thaiMatch[3]!, 10);
      const { year, converted } = normalizeEraYear(rawY, preferBE, true);
      return {
        kind: "local-date",
        value: localDate(year, mNum, day),
        detectedFormat: "thai-named-month",
        buddhistEraConverted: converted,
      };
    }
  }

  // 6. English named month text ("Oct 29, 2026", "29 October 2026", "2026 Oct 29")
  const enDmy = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(trimmed);
  if (enDmy) {
    const mNum = EN_MONTHS[enDmy[2]!.toLowerCase()];
    if (mNum !== undefined) {
      const { year, converted } = normalizeEraYear(
        Number.parseInt(enDmy[3]!, 10),
        preferBE,
        false,
      );
      return {
        kind: "local-date",
        value: localDate(year, mNum, Number.parseInt(enDmy[1]!, 10)),
        detectedFormat: "en-dmy-month",
        buddhistEraConverted: converted,
      };
    }
  }

  const enMdy = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed);
  if (enMdy) {
    const mNum = EN_MONTHS[enMdy[1]!.toLowerCase()];
    if (mNum !== undefined) {
      const { year, converted } = normalizeEraYear(
        Number.parseInt(enMdy[3]!, 10),
        preferBE,
        false,
      );
      return {
        kind: "local-date",
        value: localDate(year, mNum, Number.parseInt(enMdy[2]!, 10)),
        detectedFormat: "en-mdy-month",
        buddhistEraConverted: converted,
      };
    }
  }

  // 7. Strict fallback for remaining ISO patterns (e.g. throws clear ChroneraParseError)
  return {
    kind: "local-date",
    value: parseLocalDate(trimmed),
    detectedFormat: "iso-strict",
    buddhistEraConverted: false,
  };
}

/**
 * Non-throwing wrapper around `parseFlexibleDate`.
 */
export function safeParseFlexibleDate(
  input: string | number | Date,
  options?: Readonly<FlexibleParseOptions>,
): SafeParseResult<FlexibleParseResult> {
  try {
    return { success: true, value: parseFlexibleDate(input, options) };
  } catch (err) {
    if (err instanceof ChroneraError) {
      return {
        success: false,
        error: { code: err.code, message: err.message },
      };
    }
    throw err;
  }
}
