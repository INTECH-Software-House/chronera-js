import {
  findJapaneseEraForAbsoluteDay,
  resolveJapaneseEra,
} from "../../calendar/japanese/index.js";
import { formatNumberWithSystem } from "../../locale/numbering-system.js";
export {
  formatThaiShortDatePreset,
  formatThaiSlashDatePreset,
} from "./thai-official.js";

import type { CalendarDate, NumberingSystemId } from "../../public-types.js";

export interface WorldPresetOptions {
  readonly numberingSystem?: NumberingSystemId;
}

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const EN_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const DE_MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
] as const;

const DE_WEEKDAYS = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
] as const;

const FR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const;

const FR_WEEKDAYS = [
  "dimanche",
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
] as const;

const ES_MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

const ES_WEEKDAYS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;

const ZH_WEEKDAYS = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
] as const;

const AR_GREGORIAN_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
] as const;

export const AR_WEEKDAYS = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
] as const;

function getDowIndex(absoluteDay: number): number {
  return (((absoluteDay + 4) % 7) + 7) % 7;
}

function pad2(n: number, numberingSystem: NumberingSystemId): string {
  const str = String(n).padStart(2, "0");
  return numberingSystem === "latn"
    ? str
    : formatNumberWithSystem(Number(str), numberingSystem);
}

function formatNumericDate(
  date: CalendarDate,
  order: "mdy" | "dmy" | "ymd",
  sep: string,
  options: WorldPresetOptions,
): string {
  const ns = options.numberingSystem ?? "latn";
  const m = pad2(date.month ?? 1, ns);
  const d = pad2(date.day, ns);
  const y = formatNumberWithSystem(date.year, ns);
  if (order === "mdy") return `${m}${sep}${d}${sep}${y}`;
  if (order === "ymd") return `${y}${sep}${m}${sep}${d}`;
  return `${d}${sep}${m}${sep}${y}`;
}

function numParts(
  date: CalendarDate,
  options: WorldPresetOptions,
  defNs: NumberingSystemId = "latn",
) {
  const ns = options.numberingSystem ?? defNs;
  return {
    dayStr: formatNumberWithSystem(date.day, ns),
    monthIndex: (date.month ?? 1) - 1,
    monthNumStr: formatNumberWithSystem(date.month ?? 1, ns),
    yearStr: formatNumberWithSystem(date.year, ns),
  };
}

// --- US & UK English ---
export function formatUsStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "mdy", "/", options);
}

export function formatUsLongPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options);
  return `${EN_MONTHS[monthIndex]!} ${dayStr}, ${yearStr}`;
}

export function formatUsWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${EN_WEEKDAYS[getDowIndex(absDay)]!}, ${formatUsLongPreset(date, absDay, options)}`;
}

export function formatUkStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "dmy", "/", options);
}

export function formatUkLongPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options);
  return `${dayStr} ${EN_MONTHS[monthIndex]!} ${yearStr}`;
}

export function formatUkWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${EN_WEEKDAYS[getDowIndex(absDay)]!}, ${formatUkLongPreset(date, absDay, options)}`;
}

// --- German (DIN 5008) ---
export function formatGermanDinStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "dmy", ".", options);
}

export function formatGermanLongPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options);
  return `${dayStr}. ${DE_MONTHS[monthIndex]!} ${yearStr}`;
}

export function formatGermanWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${DE_WEEKDAYS[getDowIndex(absDay)]!}, ${formatGermanLongPreset(date, absDay, options)}`;
}

// --- French (AFNOR) ---
export function formatFrenchStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "dmy", "/", options);
}

export function formatFrenchLongPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options);
  return `${dayStr} ${FR_MONTHS[monthIndex]!} ${yearStr}`;
}

export function formatFrenchWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${FR_WEEKDAYS[getDowIndex(absDay)]!} ${formatFrenchLongPreset(date, absDay, options)}`;
}

// --- Spanish (RAE) ---
export function formatSpanishStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "dmy", "/", options);
}

export function formatSpanishLongPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options);
  return `${dayStr} de ${ES_MONTHS[monthIndex]!} de ${yearStr}`;
}

export function formatSpanishWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${ES_WEEKDAYS[getDowIndex(absDay)]!}, ${formatSpanishLongPreset(date, absDay, options)}`;
}

// --- Chinese (GB/T 7408) & Japanese Seireki ---
export function formatChineseStandardPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthNumStr, yearStr } = numParts(date, options);
  return `${yearStr}年${monthNumStr}月${dayStr}日`;
}

export function formatChineseWithWeekdayPreset(
  date: CalendarDate,
  absDay: number,
  options: WorldPresetOptions = {},
): string {
  return `${formatChineseStandardPreset(date, absDay, options)} ${ZH_WEEKDAYS[getDowIndex(absDay)]!}`;
}

export function formatChineseShortPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  return formatNumericDate(date, "ymd", "/", options);
}

export const formatJapaneseSeirekiPreset = formatChineseStandardPreset;

export function formatJapaneseEraShortPreset(
  date: CalendarDate,
  absDay: number,
  _options: WorldPresetOptions = {},
): string {
  const isJap = date.calendar === "japanese";
  const eraDef =
    (isJap ? resolveJapaneseEra(date.era) : undefined) ??
    findJapaneseEraForAbsoluteDay(absDay);
  const eraYear =
    isJap && date.eraYear !== undefined
      ? date.eraYear
      : date.year - eraDef.offset;

  const letter = eraDef.romaji.charAt(0).toUpperCase();
  const y = String(eraYear).padStart(2, "0");
  const m = String(date.month ?? 1).padStart(2, "0");
  const d = String(date.day).padStart(2, "0");
  return `${letter}${y}.${m}.${d}`;
}

// --- Arabic ---
export function formatArabicGregorianPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthIndex, yearStr } = numParts(date, options, "arab");
  return `${dayStr} ${AR_GREGORIAN_MONTHS[monthIndex]!} ${yearStr} م`;
}

export function formatArabicHijriPreset(
  date: CalendarDate,
  _absDay: number,
  options: WorldPresetOptions = {},
): string {
  const { dayStr, monthNumStr, yearStr } = numParts(date, options, "arab");
  return `${dayStr}/${monthNumStr}/${yearStr} هـ`;
}
