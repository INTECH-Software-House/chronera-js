import { ChroneraError } from "../errors/errors.js";
import { projectInstantToZonedFields } from "../runtime/timezone.js";
import { absoluteDayFromGregorianFields } from "../core/absolute-day.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { localDate } from "../core/local-date.js";
import { parseFlexibleDate } from "../parse/parse-flexible.js";
import {
  addDays,
  addMonths,
  diffInDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
} from "./convenience.js";

import type { LocalDate, TimeZoneId } from "../public-types.js";
import type { ParseNaturalDateOptions } from "./natural-language.js";

export interface ParseNaturalDateRangeOptions extends ParseNaturalDateOptions {
  /** Week start day (`1` = Monday ISO default, `7` = Sunday). Defaults to `1`. */
  readonly weekStartsOn?: 1 | 7;
}

export interface NaturalDateRangeResult {
  readonly start: LocalDate;
  readonly end: LocalDate;
  readonly pattern: string;
  readonly dayCount: number;
}

const MONTH_NAME_MAP: Readonly<Record<string, number>> = {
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
  "ม.ค.": 1,
  มกราคม: 1,
  "ก.พ.": 2,
  กุมภาพันธ์: 2,
  "มี.ค.": 3,
  มีนาคม: 3,
  "เม.ย.": 4,
  เมษายน: 4,
  "พ.ค.": 5,
  พฤษภาคม: 5,
  "มิ.ย.": 6,
  มิถุนายน: 6,
  "ก.ค.": 7,
  กรกฎาคม: 7,
  "ส.ค.": 8,
  สิงหาคม: 8,
  "ก.ย.": 9,
  กันยายน: 9,
  "ต.ค.": 10,
  ตุลาคม: 10,
  "พ.ย.": 11,
  พฤศจิกายน: 11,
  "ธ.ค.": 12,
  ธันวาคม: 12,
};

function todayLocal(tz?: TimeZoneId): LocalDate {
  const zone =
    tz ??
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC") ??
    "UTC";
  const instant = { kind: "instant" as const, epochMilliseconds: Date.now() };
  const z = projectInstantToZonedFields(instant, zone);
  return { kind: "local-date", year: z.year, month: z.month, day: z.day };
}

function normalizeCeOrBeYear(rawYear: number): number {
  return rawYear >= 2400 ? rawYear - 543 : rawYear;
}

function makeRangeResult(
  start: LocalDate,
  end: LocalDate,
  pattern: string,
): NaturalDateRangeResult {
  const days = diffInDays(end, start) + 1;
  if (days <= 0) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Range start date must be on or before end date (${start.year}-${start.month}-${start.day} > ${end.year}-${end.month}-${end.day}).`,
    );
  }
  return {
    start,
    end,
    pattern,
    dayCount: days,
  };
}

function getWeekBounds(
  ref: LocalDate,
  weekStartsOn: 1 | 7,
  weekOffset: number,
): { start: LocalDate; end: LocalDate } {
  const dow = getIsoDayOfWeek(
    absoluteDayFromGregorianFields(ref.year, ref.month, ref.day),
  );
  const offsetFromStart = weekStartsOn === 7 ? dow % 7 : dow - 1;
  const start = addDays(ref, -offsetFromStart + weekOffset * 7) as LocalDate;
  const end = addDays(start, 6) as LocalDate;
  return { start, end };
}

function getQuarterBounds(
  year: number,
  quarter: 1 | 2 | 3 | 4,
): { start: LocalDate; end: LocalDate } {
  const startMonth = (quarter - 1) * 3 + 1;
  const start = localDate(year, startMonth, 1);
  const end = endOfMonth(localDate(year, startMonth + 2, 1)) as LocalDate;
  return { start, end };
}

function resolveRangeEndpoint(raw: string, ref: LocalDate): LocalDate | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  if (lower === "today" || cleaned === "วันนี้") return ref;
  if (
    lower === "yesterday" ||
    cleaned === "เมื่อวาน" ||
    cleaned === "เมื่อวานนี้"
  ) {
    return addDays(ref, -1) as LocalDate;
  }
  if (lower === "tomorrow" || cleaned === "พรุ่งนี้") {
    return addDays(ref, 1) as LocalDate;
  }

  try {
    const parsed = parseFlexibleDate(cleaned);
    if (parsed.kind === "local-date") {
      return parsed.value as LocalDate;
    }
  } catch {
    // Fall through
  }
  return null;
}

/**
 * Parses natural-language English or Thai date range queries into validated `{ start, end, dayCount }` bounds.
 * Supports quarters (`"Q1 2026"`, `"ไตรมาส 2 ปี 2569"`), half-years (`"H1 2026"`), relative weeks/months/years
 * (`"this week"`, `"last month"`, `"สัปดาห์หน้า"`, `"เดือนที่แล้ว"`), rolling windows (`"last 14 days"`,
 * `"30 วันล่าสุด"`, `"next 2 weeks"`), named months (`"Feb 2026"`, `"ม.ค. 2569"`), YTD/MTD/QTD, and explicit
 * ranges (`"from 2026-01-10 to 2026-01-20"`, `"ตั้งแต่ 1 ม.ค. 2569 ถึง 15 ม.ค. 2569"`).
 */
export function parseNaturalDateRange(
  input: string,
  options: Readonly<ParseNaturalDateRangeOptions> = {},
): NaturalDateRangeResult {
  if (!input || typeof input !== "string" || input.trim().length === 0) {
    throw new ChroneraError(
      "CHRONERA_INVALID_DATE",
      "Natural language date range input must be a non-empty string.",
    );
  }

  const ref = options.referenceDate ?? todayLocal(options.timeZone);
  const weekStartsOn = options.weekStartsOn ?? 1;
  const trimmed = input.trim().replace(/\s+/g, " ");
  const lower = trimmed.toLowerCase();

  // 1. Explicit Thai range: "ตั้งแต่ X ถึง Y" or "X ถึง Y"
  const thRangeMatch = /^(?:ตั้งแต่\s*)?(.+?)\s+ถึง\s+(.+)$/.exec(trimmed);
  if (thRangeMatch?.[1] && thRangeMatch[2]) {
    const s = resolveRangeEndpoint(thRangeMatch[1], ref);
    const e = resolveRangeEndpoint(thRangeMatch[2], ref);
    if (s && e) {
      return makeRangeResult(s, e, "explicit-range-th");
    }
  }

  // 2. Explicit English range: "from X to Y", "between X and Y", "X to Y", "X .. Y"
  const enRangeMatch =
    /^(?:from\s+)?(.+?)\s+(?:to|through|until|\.\.)\s+(.+)$/i.exec(trimmed) ??
    /^between\s+(.+?)\s+and\s+(.+)$/i.exec(trimmed);
  if (enRangeMatch?.[1] && enRangeMatch[2]) {
    const s = resolveRangeEndpoint(enRangeMatch[1], ref);
    const e = resolveRangeEndpoint(enRangeMatch[2], ref);
    if (s && e) {
      return makeRangeResult(s, e, "explicit-range");
    }
  }

  // 3. Single-day keywords
  if (lower === "today" || trimmed === "วันนี้") {
    return makeRangeResult(ref, ref, "today");
  }
  if (
    lower === "yesterday" ||
    trimmed === "เมื่อวาน" ||
    trimmed === "เมื่อวานนี้"
  ) {
    const d = addDays(ref, -1) as LocalDate;
    return makeRangeResult(d, d, "yesterday");
  }
  if (lower === "tomorrow" || trimmed === "พรุ่งนี้") {
    const d = addDays(ref, 1) as LocalDate;
    return makeRangeResult(d, d, "tomorrow");
  }

  // 4. MTD / QTD / YTD
  if (lower === "mtd" || lower === "month to date") {
    return makeRangeResult(startOfMonth(ref) as LocalDate, ref, "mtd");
  }
  if (lower === "qtd" || lower === "quarter to date") {
    const qStartMonth = Math.floor((ref.month - 1) / 3) * 3 + 1;
    return makeRangeResult(localDate(ref.year, qStartMonth, 1), ref, "qtd");
  }
  if (lower === "ytd" || lower === "year to date") {
    return makeRangeResult(startOfYear(ref) as LocalDate, ref, "ytd");
  }

  // 5. Weeks
  if (
    lower === "this week" ||
    trimmed === "สัปดาห์นี้" ||
    trimmed === "อาทิตย์นี้"
  ) {
    const { start, end } = getWeekBounds(ref, weekStartsOn, 0);
    return makeRangeResult(start, end, "this week");
  }
  if (
    lower === "last week" ||
    lower === "past week" ||
    trimmed === "สัปดาห์ที่แล้ว" ||
    trimmed === "อาทิตย์ที่แล้ว"
  ) {
    const { start, end } = getWeekBounds(ref, weekStartsOn, -1);
    return makeRangeResult(start, end, "last week");
  }
  if (
    lower === "next week" ||
    trimmed === "สัปดาห์หน้า" ||
    trimmed === "อาทิตย์หน้า"
  ) {
    const { start, end } = getWeekBounds(ref, weekStartsOn, 1);
    return makeRangeResult(start, end, "next week");
  }

  // 6. Months
  if (lower === "this month" || trimmed === "เดือนนี้") {
    return makeRangeResult(
      startOfMonth(ref) as LocalDate,
      endOfMonth(ref) as LocalDate,
      "this month",
    );
  }
  if (lower === "last month" || trimmed === "เดือนที่แล้ว") {
    const prev = addMonths(ref, -1, "constrain") as LocalDate;
    return makeRangeResult(
      startOfMonth(prev) as LocalDate,
      endOfMonth(prev) as LocalDate,
      "last month",
    );
  }
  if (lower === "next month" || trimmed === "เดือนหน้า") {
    const next = addMonths(ref, 1, "constrain") as LocalDate;
    return makeRangeResult(
      startOfMonth(next) as LocalDate,
      endOfMonth(next) as LocalDate,
      "next month",
    );
  }

  // 7. Relative quarters
  if (lower === "this quarter" || trimmed === "ไตรมาสนี้") {
    const q = (Math.floor((ref.month - 1) / 3) + 1) as 1 | 2 | 3 | 4;
    const { start, end } = getQuarterBounds(ref.year, q);
    return makeRangeResult(start, end, "this quarter");
  }
  if (lower === "last quarter" || trimmed === "ไตรมาสที่แล้ว") {
    const curQ = Math.floor((ref.month - 1) / 3) + 1;
    const year = curQ === 1 ? ref.year - 1 : ref.year;
    const q = (curQ === 1 ? 4 : curQ - 1) as 1 | 2 | 3 | 4;
    const { start, end } = getQuarterBounds(year, q);
    return makeRangeResult(start, end, "last quarter");
  }
  if (lower === "next quarter" || trimmed === "ไตรมาสหน้า") {
    const curQ = Math.floor((ref.month - 1) / 3) + 1;
    const year = curQ === 4 ? ref.year + 1 : ref.year;
    const q = (curQ === 4 ? 1 : curQ + 1) as 1 | 2 | 3 | 4;
    const { start, end } = getQuarterBounds(year, q);
    return makeRangeResult(start, end, "next quarter");
  }

  // 8. Relative years
  if (lower === "this year" || trimmed === "ปีนี้") {
    return makeRangeResult(
      startOfYear(ref) as LocalDate,
      endOfYear(ref) as LocalDate,
      "this year",
    );
  }
  if (lower === "last year" || trimmed === "ปีที่แล้ว") {
    const y = ref.year - 1;
    return makeRangeResult(
      localDate(y, 1, 1),
      localDate(y, 12, 31),
      "last year",
    );
  }
  if (lower === "next year" || trimmed === "ปีหน้า") {
    const y = ref.year + 1;
    return makeRangeResult(
      localDate(y, 1, 1),
      localDate(y, 12, 31),
      "next year",
    );
  }

  // 9. Explicit Quarter: "Q1 2026", "2026 Q2", "Q3", "ไตรมาส 2 ปี 2569", "ไตรมาสที่ 4 2569"
  const qEnMatch =
    /^q([1-4])(?:\s+(\d{4}))?$/i.exec(lower) ??
    /^(\d{4})\s+q([1-4])$/i.exec(lower);
  if (qEnMatch) {
    const firstIsYear = qEnMatch[1]!.length === 4;
    const q = Number(firstIsYear ? qEnMatch[2] : qEnMatch[1]) as 1 | 2 | 3 | 4;
    const rawYear = firstIsYear
      ? Number(qEnMatch[1])
      : qEnMatch[2]
        ? Number(qEnMatch[2])
        : ref.year;
    const year = normalizeCeOrBeYear(rawYear);
    const { start, end } = getQuarterBounds(year, q);
    return makeRangeResult(start, end, `Q${q} ${year}`);
  }

  const qThMatch = /^ไตรมาส(?:ที่)?\s*([1-4])(?:\s*(?:ปี)?\s*(\d{4}))?$/.exec(
    trimmed,
  );
  if (qThMatch?.[1]) {
    const q = Number(qThMatch[1]) as 1 | 2 | 3 | 4;
    const year = qThMatch[2]
      ? normalizeCeOrBeYear(Number(qThMatch[2]))
      : ref.year;
    const { start, end } = getQuarterBounds(year, q);
    return makeRangeResult(start, end, `Q${q} ${year}`);
  }

  // 10. Half-year: "H1 2026", "H2 2026"
  const halfMatch = /^h([12])(?:\s+(\d{4}))?$/i.exec(lower);
  if (halfMatch?.[1]) {
    const h = Number(halfMatch[1]);
    const year = halfMatch[2]
      ? normalizeCeOrBeYear(Number(halfMatch[2]))
      : ref.year;
    return h === 1
      ? makeRangeResult(
          localDate(year, 1, 1),
          localDate(year, 6, 30),
          `H1 ${year}`,
        )
      : makeRangeResult(
          localDate(year, 7, 1),
          localDate(year, 12, 31),
          `H2 ${year}`,
        );
  }

  // 11. Rolling windows EN: "last/past N days/weeks/months", "next N days/weeks/months"
  const rollEn =
    /^(last|past|next)\s+(\d+)\s+(day|days|week|weeks|month|months)$/i.exec(
      lower,
    );
  if (rollEn?.[1] && rollEn[2] && rollEn[3]) {
    const dir = rollEn[1].toLowerCase();
    const n = Number(rollEn[2]);
    const unit = rollEn[3].toLowerCase().replace(/s$/, "");
    if (n <= 0) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        `Rolling window count must be >= 1; received ${n}.`,
      );
    }
    if (dir === "next") {
      if (unit === "day") {
        return makeRangeResult(
          ref,
          addDays(ref, n - 1) as LocalDate,
          `next ${n} days`,
        );
      }
      if (unit === "week") {
        return makeRangeResult(
          ref,
          addDays(ref, n * 7 - 1) as LocalDate,
          `next ${n} weeks`,
        );
      }
      return makeRangeResult(
        ref,
        addDays(addMonths(ref, n, "constrain") as LocalDate, -1) as LocalDate,
        `next ${n} months`,
      );
    }
    if (unit === "day") {
      return makeRangeResult(
        addDays(ref, -(n - 1)) as LocalDate,
        ref,
        `last ${n} days`,
      );
    }
    if (unit === "week") {
      return makeRangeResult(
        addDays(ref, -(n * 7 - 1)) as LocalDate,
        ref,
        `last ${n} weeks`,
      );
    }
    return makeRangeResult(
      addDays(addMonths(ref, -n, "constrain") as LocalDate, 1) as LocalDate,
      ref,
      `last ${n} months`,
    );
  }

  // 12. Rolling windows TH: "14 วันย้อนหลัง", "30 วันล่าสุด", "7 วันที่ผ่านมา", "7 วันข้างหน้า", "อีก 14 วัน"
  const rollThPast =
    /^(\d+)\s*(วัน|สัปดาห์|เดือน)\s*(?:ล่าสุด|ย้อนหลัง|ที่ผ่านมา|ที่แล้ว)$/.exec(
      trimmed,
    );
  if (rollThPast?.[1] && rollThPast[2]) {
    const n = Number(rollThPast[1]);
    if (n <= 0) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        `Rolling window count must be >= 1; received ${n}.`,
      );
    }
    if (rollThPast[2] === "วัน") {
      return makeRangeResult(
        addDays(ref, -(n - 1)) as LocalDate,
        ref,
        `last ${n} days`,
      );
    }
    if (rollThPast[2] === "สัปดาห์") {
      return makeRangeResult(
        addDays(ref, -(n * 7 - 1)) as LocalDate,
        ref,
        `last ${n} weeks`,
      );
    }
    return makeRangeResult(
      addDays(addMonths(ref, -n, "constrain") as LocalDate, 1) as LocalDate,
      ref,
      `last ${n} months`,
    );
  }

  const rollThNext =
    /^(?:อีก\s*)?(\d+)\s*(วัน|สัปดาห์|เดือน)\s*(?:ข้างหน้า|ถัดไป)?$/.exec(
      trimmed,
    );
  if (
    rollThNext?.[1] &&
    rollThNext[2] &&
    (trimmed.startsWith("อีก") ||
      trimmed.includes("ข้างหน้า") ||
      trimmed.includes("ถัดไป"))
  ) {
    const n = Number(rollThNext[1]);
    if (n <= 0) {
      throw new ChroneraError(
        "CHRONERA_OUT_OF_RANGE",
        `Rolling window count must be >= 1; received ${n}.`,
      );
    }
    if (rollThNext[2] === "วัน") {
      return makeRangeResult(
        ref,
        addDays(ref, n - 1) as LocalDate,
        `next ${n} days`,
      );
    }
    if (rollThNext[2] === "สัปดาห์") {
      return makeRangeResult(
        ref,
        addDays(ref, n * 7 - 1) as LocalDate,
        `next ${n} weeks`,
      );
    }
    return makeRangeResult(
      ref,
      addDays(addMonths(ref, n, "constrain") as LocalDate, -1) as LocalDate,
      `next ${n} months`,
    );
  }

  // 13. Named Month + Year ("Jan 2026", "February 2026", "ม.ค. 2569", "กุมภาพันธ์ 2569")
  const monthYearMatch = /^([^\s\d]+)\s+(\d{4})$/.exec(trimmed);
  if (monthYearMatch?.[1] && monthYearMatch[2]) {
    const mKey = monthYearMatch[1].toLowerCase();
    const month = MONTH_NAME_MAP[mKey] ?? MONTH_NAME_MAP[monthYearMatch[1]];
    if (month) {
      const year = normalizeCeOrBeYear(Number(monthYearMatch[2]));
      const start = localDate(year, month, 1);
      const end = endOfMonth(start) as LocalDate;
      return makeRangeResult(
        start,
        end,
        `month ${year}-${String(month).padStart(2, "0")}`,
      );
    }
  }

  // 14. Full Year ("2026", "ปี 2569", "พ.ศ. 2569")
  const yearMatch = /^(?:(?:ปี|พ\.ศ\.|ค\.ศ\.)\s*)?(\d{4})$/.exec(trimmed);
  if (yearMatch?.[1]) {
    const year = normalizeCeOrBeYear(Number(yearMatch[1]));
    return makeRangeResult(
      localDate(year, 1, 1),
      localDate(year, 12, 31),
      `year ${year}`,
    );
  }

  throw new ChroneraError(
    "CHRONERA_INVALID_DATE",
    `Cannot parse natural language date range: "${input}".`,
  );
}

/**
 * Non-throwing wrapper around `parseNaturalDateRange`.
 */
export function safeParseNaturalDateRange(
  input: string,
  options: Readonly<ParseNaturalDateRangeOptions> = {},
): NaturalDateRangeResult | null {
  try {
    return parseNaturalDateRange(input, options);
  } catch {
    return null;
  }
}
