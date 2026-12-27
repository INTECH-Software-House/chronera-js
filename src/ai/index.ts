import { calendarDate } from "../core/calendar-date.js";
import { formatGregorianMonthCode } from "../core/gregorian-math.js";
import { instantFromEpochMilliseconds } from "../core/instant.js";
import { localDate } from "../core/local-date.js";
import { getIsoDayOfWeek } from "../core/iso-week.js";
import { ChroneraError } from "../errors/errors.js";
import { parseFlexibleDate } from "../parse/parse-flexible.js";
import { getNowDate } from "../runtime/clock.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "../runtime/timezone.js";
import {
  addBusinessDays,
  isBankBusinessDay,
  isBusinessDay,
} from "../operations/business-days.js";
import { addDays, getAbsoluteDay } from "../operations/convenience.js";
import { convertCalendarDate } from "../operations/convert-calendar-date.js";
import {
  comparePeriod,
  getDateRangePreset,
  type DateRangePresetId,
  type PeriodComparisonMode,
} from "../operations/date-range-presets.js";
import {
  findTeamAvailableSlots,
  getAvailableSlots,
  type TeamAvailabilityMode,
  type TeamResourceSchedule,
} from "../operations/booking-slots.js";
import { getSettlementDate } from "../operations/joint-settlement.js";
import { evaluateSla } from "../operations/sla-tracker.js";
import {
  getPublicHolidays,
  isBankHoliday,
  isPublicHoliday,
} from "../operations/holidays.js";
import { getThaiPayday } from "../operations/thai-banking.js";
import {
  getTaxFilingDeadline,
  getThaiFiscalYear,
  type ThaiTaxForm,
} from "../operations/thai-fiscal.js";
import { getThaiSsoWageCeiling } from "../operations/thai-sso.js";

import type { HolidayTarget } from "../holidays/types.js";
import type {
  CalendarId,
  Instant,
  LocalDate,
  TimeZoneId,
} from "../public-types.js";

const WEEKDAY_EN = [
  "",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const WEEKDAY_TH = [
  "",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
  "อาทิตย์",
] as const;

const pad2 = (n: number): string => String(n).padStart(2, "0");

function formatLocalIso(ld: LocalDate): string {
  return `${String(ld.year).padStart(4, "0")}-${pad2(ld.month)}-${pad2(ld.day)}`;
}

export interface TemporalContextOptions {
  /** Reference instant/date. Defaults to active Chronera clock (`getNowDate()`). */
  readonly now?: Instant | Date | string | number;
  /** Target user/agent IANA timezone. Defaults to `"Asia/Bangkok"`. */
  readonly timeZone?: TimeZoneId;
  /** Primary holiday calendar code. Defaults to `"TH"`. */
  readonly country?: HolidayTarget;
  /** Number of days ahead to include upcoming holidays. Defaults to `30`. */
  readonly horizonDays?: number;
  /** Language of `promptText` (`"en"` | `"th"`). Defaults to `"en"`. */
  readonly locale?: "en" | "th";
}

export interface UpcomingHolidaySummary {
  readonly date: string;
  readonly name: string;
  readonly isObserved: boolean;
}

export interface TemporalContextResult {
  readonly isoDate: string;
  readonly isoTimestamp: string;
  readonly localTime: string;
  readonly buddhistYearBE: number;
  readonly weekday: string;
  readonly timeZone: TimeZoneId;
  readonly isWeekend: boolean;
  readonly isCivilHoliday: boolean;
  readonly isCivilBusinessDay: boolean;
  readonly isBankHoliday: boolean;
  readonly isBankBusinessDay: boolean;
  readonly nextBusinessDay: string;
  readonly thaiFiscalYearBE: number;
  readonly thaiFiscalQuarter: 1 | 2 | 3 | 4;
  readonly upcomingHolidays: readonly UpcomingHolidaySummary[];
  readonly promptText: string;
}

/**
 * Generates a compact, hallucination-proof temporal & holiday grounding block
 * ready to inject into OpenAI, Gemini, Anthropic, or MCP AI agent system prompts.
 */
export function buildTemporalContext(
  options: Readonly<TemporalContextOptions> = {},
): TemporalContextResult {
  const timeZone = options.timeZone ?? "Asia/Bangkok";
  validateTimeZone(timeZone);
  const country = options.country ?? "TH";
  const horizonDays = Math.max(0, Math.min(options.horizonDays ?? 30, 365));
  const isThai = options.locale === "th";

  let nowMs: number;
  if (options.now === undefined) {
    nowMs = getNowDate().getTime();
  } else if (typeof options.now === "number") {
    nowMs = options.now;
  } else if (options.now instanceof Date) {
    nowMs = options.now.getTime();
  } else if (typeof options.now === "string") {
    nowMs = Date.parse(options.now);
  } else {
    nowMs = options.now.epochMilliseconds;
  }

  if (!Number.isFinite(nowMs)) {
    throw new ChroneraError("CHRONERA_INVALID_INSTANT", "Invalid now value.");
  }

  const inst = instantFromEpochMilliseconds(nowMs);
  const z = projectInstantToZonedFields(inst, timeZone);
  const ld = localDate(z.year, z.month, z.day);
  const abs = getAbsoluteDay(ld);
  const dow = getIsoDayOfWeek(abs);
  const weekday = isThai ? WEEKDAY_TH[dow]! : WEEKDAY_EN[dow]!;
  const isoDate = formatLocalIso(ld);
  const localTimeStr = `${pad2(z.hour)}:${pad2(z.minute)}:${pad2(z.second)}`;

  const isWknd = dow === 6 || dow === 7;
  const isCivHol = isPublicHoliday(ld, country);
  const isCivBiz = isBusinessDay(ld, { holidays: country });
  const isBotHol = isBankHoliday(ld, "TH");
  const isBotBiz = isBankBusinessDay(ld, "TH");
  const nextBiz = formatLocalIso(addBusinessDays(ld, 1, { holidays: country }));

  const fy = getThaiFiscalYear(ld);
  const endHorizon = addDays(ld, horizonDays);
  const endAbs = getAbsoluteDay(endHorizon);

  const years =
    endHorizon.year > ld.year ? [ld.year, endHorizon.year] : [ld.year];
  const upcomingHolidays: UpcomingHolidaySummary[] = [];
  for (const yr of years) {
    for (const h of getPublicHolidays(yr, country)) {
      const hAbs = getAbsoluteDay(h.date);
      if (hAbs >= abs && hAbs <= endAbs) {
        upcomingHolidays.push({
          date: formatLocalIso(h.date),
          name: isThai ? h.name : h.nameEn || h.name,
          isObserved: h.isObserved,
        });
      }
    }
  }

  const holidayLine =
    upcomingHolidays.length > 0
      ? upcomingHolidays.map((h) => `${h.date} (${h.name})`).join(", ")
      : isThai
        ? "ไม่มี"
        : "None";

  const promptText = isThai
    ? [
        `[บริบทวันเวลาปัจจุบัน (${timeZone})]`,
        `วันนี้: วัน${weekday}ที่ ${isoDate} (พ.ศ. ${z.year + 543}) เวลา ${localTimeStr}`,
        `สถานะวันทำการ (${String(country)}): ${isCivBiz ? "วันทำการราชการ" : "วันหยุด/เสาร์-อาทิตย์"}, ธนาคาร (TH-BOT): ${isBotBiz ? "เปิดทำการ" : "วันหยุดธนาคาร"}`,
        `วันทำการถัดไป: ${nextBiz} | ปีงบประมาณไทย: ${fy.fiscalYearBE} (ไตรมาส ${fy.quarter})`,
        `วันหยุดในช่วง ${horizonDays} วันข้างหน้า: ${holidayLine}`,
      ].join("\n")
    : [
        `[Temporal Context (${timeZone})]`,
        `Today: ${weekday}, ${isoDate} (${z.year + 543} B.E.) | Local Time: ${localTimeStr}`,
        `Business Day (${String(country)}): ${isCivBiz ? "OPEN" : "CLOSED"} | Bank Settlement (TH-BOT): ${isBotBiz ? "OPEN" : "CLOSED"}`,
        `Next Business Day: ${nextBiz} | Thai Fiscal Year: ${fy.fiscalYearBE} Q${fy.quarter}`,
        `Upcoming Holidays (${horizonDays}d): ${holidayLine}`,
      ].join("\n");

  return {
    isoDate,
    isoTimestamp: new Date(nowMs).toISOString(),
    localTime: localTimeStr,
    buddhistYearBE: z.year + 543,
    weekday,
    timeZone,
    isWeekend: isWknd,
    isCivilHoliday: isCivHol,
    isCivilBusinessDay: isCivBiz,
    isBankHoliday: isBotHol,
    isBankBusinessDay: isBotBiz,
    nextBusinessDay: nextBiz,
    thaiFiscalYearBE: fy.fiscalYearBE,
    thaiFiscalQuarter: fy.quarter,
    upcomingHolidays,
    promptText,
  };
}

export interface ChroneraAiToolDeclaration {
  readonly type: "function";
  readonly function: {
    readonly name: string;
    readonly description: string;
    readonly parameters: Record<string, unknown>;
  };
}

export interface ChroneraAnthropicToolDeclaration {
  readonly name: string;
  readonly description: string;
  readonly input_schema: Record<string, unknown>;
}

export interface ChroneraMcpToolDeclaration {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface ChroneraGeminiFunctionDeclaration {
  readonly name: string;
  readonly description: string;
  readonly parameters: Record<string, unknown>;
}

export interface ChroneraAiToolsOptions {
  readonly includeThaiTools?: boolean;
}

/**
 * Returns OpenAI / Gemini JSON-Schema tool definitions for deterministic date operations.
 */
export function getChroneraAiTools(
  options: Readonly<ChroneraAiToolsOptions> = {},
): ChroneraAiToolDeclaration[] {
  const tools: ChroneraAiToolDeclaration[] = [
    {
      type: "function",
      function: {
        name: "chronera_parse_date",
        description:
          "Strictly parse messy date strings (ISO, DD/MM/YYYY, Thai Buddhist 2569 BE dates like '29 ต.ค. 2569', or Unix timestamps) without calendar rollover bugs.",
        parameters: {
          type: "object",
          properties: {
            input: {
              type: "string",
              description: "Date string or numeric epoch value to parse.",
            },
            dayFirst: {
              type: "boolean",
              description: "Parse DD/MM/YYYY before MM/DD/YYYY (default true).",
            },
          },
          required: ["input"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_business_day",
        description:
          "Check if a date is a statutory/banking business day in a given country (e.g. TH, TH-BOT, US, JP) and optionally add N business days.",
        parameters: {
          type: "object",
          properties: {
            date: { type: "string", description: "Date in YYYY-MM-DD." },
            country: {
              type: "string",
              description: "Holiday target (e.g. 'TH', 'TH-BOT', 'US').",
            },
            addDays: {
              type: "integer",
              description: "Optional signed count of business days to shift.",
            },
          },
          required: ["date"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_find_available_slots",
        description:
          "Find open bookable meeting or appointment slots given a date range, working hours, holidays, and busy events.",
        parameters: {
          type: "object",
          properties: {
            start: { type: "string", description: "Range start YYYY-MM-DD." },
            end: { type: "string", description: "Range end YYYY-MM-DD." },
            durationMinutes: {
              type: "integer",
              description: "Slot length in mins.",
            },
            timeZone: {
              type: "string",
              description: "IANA time zone (e.g. Asia/Bangkok).",
            },
            country: { type: "string", description: "Holiday country code." },
          },
          required: ["start", "end", "durationMinutes"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_date_range_preset",
        description:
          "Resolve analytics/SQL dashboard date presets ('last-7-days', 'last-quarter', 'ytd', 'this-thai-fiscal-year', etc.) into exact ISO dates, half-open UTC timestamps, and optional comparison windows.",
        parameters: {
          type: "object",
          properties: {
            preset: {
              type: "string",
              enum: [
                "today",
                "yesterday",
                "last-7-days",
                "last-30-days",
                "last-90-days",
                "this-week",
                "last-week",
                "this-month",
                "last-month",
                "this-quarter",
                "last-quarter",
                "mtd",
                "qtd",
                "ytd",
                "this-thai-fiscal-year",
                "last-thai-fiscal-year",
              ],
            },
            timeZone: {
              type: "string",
              description: "IANA time zone (e.g. 'Asia/Bangkok', 'UTC').",
            },
            now: {
              type: "string",
              description: "Optional reference ISO date or timestamp.",
            },
            weekStartsOn: {
              type: "integer",
              enum: [1, 7],
            },
            compare: {
              type: "string",
              enum: ["previous-period", "previous-year"],
              description:
                "Optional comparison window mode for KPI delta queries.",
            },
          },
          required: ["preset"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_convert_calendar",
        description:
          "Convert a Gregorian/Thai B.E. date accurately across 10 calendar systems (buddhist, japanese, roc, islamic-civil, islamic-umalqura, islamic-tbla, persian, indian, gregory, iso8601).",
        parameters: {
          type: "object",
          properties: {
            date: {
              type: "string",
              description:
                "Date string (ISO YYYY-MM-DD or Thai Buddhist date like '29 ต.ค. 2569').",
            },
            targetCalendar: {
              type: "string",
              enum: [
                "gregory",
                "iso8601",
                "buddhist",
                "japanese",
                "roc",
                "islamic-civil",
                "islamic-umalqura",
                "islamic-tbla",
                "persian",
                "indian",
              ],
            },
          },
          required: ["date", "targetCalendar"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_evaluate_sla",
        description:
          "Evaluate an SLA ticket/order deadline and status ('on-track', 'at-risk', 'breached', 'met') honoring working shifts, weekends, 20-country statutory holidays, and paused customer-pending intervals.",
        parameters: {
          type: "object",
          properties: {
            openedAt: {
              type: "string",
              description: "ISO timestamp when SLA started.",
            },
            targetBusinessHours: {
              type: "number",
              description: "Target SLA budget in business hours.",
            },
            timeZone: {
              type: "string",
              description: "IANA time zone (e.g. 'Asia/Bangkok', 'UTC').",
            },
            country: {
              type: "string",
              description:
                "Holiday country code (e.g. 'TH', 'SG', 'MY', 'US').",
            },
            now: {
              type: "string",
              description: "Optional evaluation ISO timestamp.",
            },
            resolvedAt: {
              type: "string",
              description: "Optional completion ISO timestamp.",
            },
            pausedIntervals: {
              type: "array",
              description: "Optional paused { start, end } ISO intervals.",
              items: {
                type: "object",
                properties: {
                  start: { type: "string" },
                  end: { type: "string" },
                },
                required: ["start", "end"],
              },
            },
          },
          required: ["openedAt", "targetBusinessHours"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_settlement_date",
        description:
          "Compute cross-border financial settlement dates (T+0, T+1, T+2, T+N) across multiple market calendars simultaneously (e.g. ['US', 'TH-BOT'] or ['GB', 'SG', 'JP']) with an audit trail of every skipped weekend or market holiday.",
        parameters: {
          type: "object",
          properties: {
            tradeDate: {
              type: "string",
              description: "Trade date in YYYY-MM-DD.",
            },
            settlementDays: {
              type: "integer",
              description: "Non-negative settlement lag T+N (e.g. 1 or 2).",
            },
            calendars: {
              type: "array",
              description:
                "Market holiday calendars (e.g. ['US', 'TH-BOT'], ['CA', 'GB']).",
              items: { type: "string" },
            },
            convention: {
              type: "string",
              enum: [
                "following",
                "modified-following",
                "preceding",
                "unadjusted",
              ],
            },
          },
          required: ["tradeDate", "settlementDays", "calendars"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "chronera_team_slots",
        description:
          "Find bookable team or multi-resource appointment slots across independent timezones, shifts, holidays, and busy intervals in collective ('all') or round-robin ('any') mode.",
        parameters: {
          type: "object",
          properties: {
            start: { type: "string", description: "Range start YYYY-MM-DD." },
            end: { type: "string", description: "Range end YYYY-MM-DD." },
            durationMinutes: {
              type: "integer",
              description: "Slot length in minutes.",
            },
            mode: {
              type: "string",
              enum: ["all", "any"],
              description:
                "'all' for collective availability, 'any' for round-robin.",
            },
            displayTimeZone: {
              type: "string",
              description: "Output display IANA time zone.",
            },
            resources: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  timeZone: { type: "string" },
                  country: { type: "string" },
                },
                required: ["id"],
              },
            },
          },
          required: ["start", "end", "durationMinutes", "resources"],
        },
      },
    },
  ];

  if (options.includeThaiTools ?? true) {
    tools.push({
      type: "function",
      function: {
        name: "chronera_thai_compliance",
        description:
          "Calculate Thai statutory dates: corporate payday, Revenue tax deadlines (PND1/PND3/PND53/PP30/PND91), fiscal year, or SSO wage ceiling.",
        parameters: {
          type: "object",
          properties: {
            operation: {
              type: "string",
              enum: ["fiscal_year", "payday", "tax_deadline", "sso_ceiling"],
            },
            date: { type: "string", description: "Optional YYYY-MM-DD input." },
            year: { type: "integer", description: "CE or BE year." },
            month: { type: "integer", description: "Month/period 1-12." },
            taxForm: {
              type: "string",
              enum: [
                "PND1",
                "PND3",
                "PND53",
                "PP30",
                "PND50",
                "PND51",
                "PND90",
                "PND91",
              ],
            },
            eFiling: { type: "boolean" },
          },
          required: ["operation"],
        },
      },
    });
  }

  return tools;
}

/**
 * Returns Anthropic Claude Messages API tool definitions (`{ name, description, input_schema }`).
 */
export function getChroneraAnthropicTools(
  options: Readonly<ChroneraAiToolsOptions> = {},
): ChroneraAnthropicToolDeclaration[] {
  return getChroneraAiTools(options).map((tool) => ({
    name: tool.function.name,
    description: tool.function.description,
    input_schema: tool.function.parameters,
  }));
}

/**
 * Returns Model Context Protocol (MCP `tools/list`) tool definitions (`{ name, description, inputSchema }`).
 */
export function getChroneraMcpTools(
  options: Readonly<ChroneraAiToolsOptions> = {},
): ChroneraMcpToolDeclaration[] {
  return getChroneraAiTools(options).map((tool) => ({
    name: tool.function.name,
    description: tool.function.description,
    inputSchema: tool.function.parameters,
  }));
}

/**
 * Returns Google Gemini API (`@google/genai` `functionDeclarations`) tool definitions
 * (`{ name, description, parameters }`) ready for `tools: [{ functionDeclarations: getChroneraGeminiTools() }]`.
 */
export function getChroneraGeminiTools(
  options: Readonly<ChroneraAiToolsOptions> = {},
): ChroneraGeminiFunctionDeclaration[] {
  return getChroneraAiTools(options).map((tool) => ({
    name: tool.function.name,
    description: tool.function.description,
    parameters: tool.function.parameters,
  }));
}

/**
 * Executes a declared Chronera AI tool call deterministically and returns a plain JSON-serializable result.
 */
export function executeChroneraToolCall(
  toolName: string,
  args: Record<string, unknown>,
): unknown {
  switch (toolName) {
    case "chronera_parse_date": {
      const input = args["input"];
      const dayFirst =
        typeof args["dayFirst"] === "boolean" ? args["dayFirst"] : true;
      return parseFlexibleDate(input as string | number, { dayFirst });
    }
    case "chronera_business_day": {
      const dateStr = String(args["date"] ?? "");
      const parsed = parseFlexibleDate(dateStr);
      if (parsed.kind !== "local-date") {
        throw new ChroneraError(
          "CHRONERA_INVALID_DATE",
          "chronera_business_day requires a calendar date (YYYY-MM-DD).",
        );
      }
      const country = String(args["country"] ?? "TH");
      const ld = parsed.value as LocalDate;
      const isBot =
        country.toUpperCase() === "TH-BOT" ||
        country.toUpperCase() === "TH-BANK";
      const isBiz = isBot
        ? isBankBusinessDay(ld, "TH")
        : isBusinessDay(ld, { holidays: country });
      const shift =
        typeof args["addDays"] === "number" ? Math.trunc(args["addDays"]) : 0;
      const shiftedDate =
        shift !== 0
          ? addBusinessDays(ld, shift, {
              holidays: isBot ? "TH-BOT" : country,
            })
          : ld;
      return {
        date: formatLocalIso(ld),
        country,
        isBusinessDay: isBiz,
        shiftedDate: formatLocalIso(shiftedDate),
      };
    }
    case "chronera_find_available_slots": {
      const start = String(args["start"] ?? "");
      const end = String(args["end"] ?? "");
      const durationMinutes = Number(args["durationMinutes"] ?? 30);
      const timeZone =
        typeof args["timeZone"] === "string" ? args["timeZone"] : "UTC";
      const country =
        typeof args["country"] === "string" ? args["country"] : undefined;
      return getAvailableSlots({
        start,
        end,
        durationMinutes,
        schedule: {
          timeZone,
          ...(country ? { country } : {}),
        },
        now: start,
      });
    }
    case "chronera_date_range_preset": {
      const preset = String(args["preset"] ?? "today") as DateRangePresetId;
      const timeZone =
        typeof args["timeZone"] === "string" ? args["timeZone"] : "UTC";
      const now =
        typeof args["now"] === "string" || typeof args["now"] === "number"
          ? args["now"]
          : undefined;
      const weekStartsOn = args["weekStartsOn"] === 7 ? 7 : 1;
      const opts = {
        timeZone,
        weekStartsOn: weekStartsOn as 1 | 7,
        ...(now !== undefined ? { now } : {}),
      };
      const compareMode = args["compare"];
      if (
        compareMode === "previous-period" ||
        compareMode === "previous-year"
      ) {
        const cmp = comparePeriod(
          preset,
          compareMode as PeriodComparisonMode,
          opts,
        );
        return {
          mode: cmp.mode,
          timeZone: cmp.timeZone,
          current: {
            startIsoDate: cmp.current.startIsoDate,
            endIsoDate: cmp.current.endIsoDate,
            startInstantIso: new Date(
              cmp.current.startInstant.epochMilliseconds,
            ).toISOString(),
            endExclusiveInstantIso: new Date(
              cmp.current.endExclusiveInstant.epochMilliseconds,
            ).toISOString(),
            dayCount: cmp.current.dayCount,
          },
          previous: {
            startIsoDate: cmp.previous.startIsoDate,
            endIsoDate: cmp.previous.endIsoDate,
            startInstantIso: new Date(
              cmp.previous.startInstant.epochMilliseconds,
            ).toISOString(),
            endExclusiveInstantIso: new Date(
              cmp.previous.endExclusiveInstant.epochMilliseconds,
            ).toISOString(),
            dayCount: cmp.previous.dayCount,
          },
        };
      }
      const res = getDateRangePreset(preset, opts);
      return {
        preset: res.preset,
        timeZone: res.timeZone,
        startIsoDate: res.startIsoDate,
        endIsoDate: res.endIsoDate,
        startInstantIso: new Date(
          res.startInstant.epochMilliseconds,
        ).toISOString(),
        endExclusiveInstantIso: new Date(
          res.endExclusiveInstant.epochMilliseconds,
        ).toISOString(),
        dayCount: res.dayCount,
      };
    }
    case "chronera_convert_calendar": {
      const dateStr = String(args["date"] ?? "");
      const parsed = parseFlexibleDate(dateStr);
      if (parsed.kind !== "local-date") {
        throw new ChroneraError(
          "CHRONERA_INVALID_DATE",
          "chronera_convert_calendar requires a calendar date input.",
        );
      }
      const ld = parsed.value as LocalDate;
      const targetCalendar = String(
        args["targetCalendar"] ?? "buddhist",
      ) as CalendarId;
      const src = calendarDate({
        calendar: "gregory",
        year: ld.year,
        monthCode: formatGregorianMonthCode(ld.month),
        day: ld.day,
      });
      const converted = convertCalendarDate(src, targetCalendar);
      return {
        sourceIsoDate: formatLocalIso(ld),
        targetCalendar,
        year: converted.value.year,
        monthCode: converted.value.monthCode,
        day: converted.value.day,
        ...(converted.value.era !== undefined
          ? { era: converted.value.era }
          : {}),
        ...(converted.value.eraYear !== undefined
          ? { eraYear: converted.value.eraYear }
          : {}),
      };
    }
    case "chronera_evaluate_sla": {
      const openedAt = String(args["openedAt"] ?? "");
      const targetBusinessHours = Number(args["targetBusinessHours"] ?? 8);
      const timeZone =
        typeof args["timeZone"] === "string" ? args["timeZone"] : "UTC";
      const country =
        typeof args["country"] === "string" ? args["country"] : undefined;
      const now =
        typeof args["now"] === "string" || typeof args["now"] === "number"
          ? args["now"]
          : undefined;
      const resolvedAt =
        typeof args["resolvedAt"] === "string" ||
        typeof args["resolvedAt"] === "number"
          ? args["resolvedAt"]
          : undefined;
      const pausedIntervals = Array.isArray(args["pausedIntervals"])
        ? (args["pausedIntervals"] as readonly {
            readonly start: string;
            readonly end: string;
          }[])
        : undefined;
      const sla = evaluateSla({
        openedAt,
        targetBusinessHours,
        schedule: {
          timeZone,
          ...(country ? { country } : {}),
        },
        ...(now !== undefined ? { now } : {}),
        ...(resolvedAt !== undefined ? { resolvedAt } : {}),
        ...(pausedIntervals !== undefined ? { pausedIntervals } : {}),
      });
      return {
        status: sla.status,
        deadlineIso: sla.deadlineIso,
        targetBusinessMs: sla.targetBusinessMs,
        elapsedBusinessMs: sla.elapsedBusinessMs,
        remainingBusinessMs: sla.remainingBusinessMs,
        pausedBusinessMs: sla.pausedBusinessMs,
        breachedByMs: sla.breachedByMs,
        percentConsumed: sla.percentConsumed,
        isPaused: sla.isPaused,
      };
    }
    case "chronera_settlement_date": {
      const tradeDate = String(args["tradeDate"] ?? "");
      const settlementDays = Number(args["settlementDays"] ?? 2);
      const rawCalendars = Array.isArray(args["calendars"])
        ? (args["calendars"] as readonly unknown[]).map((c) => String(c))
        : [];
      const convention =
        args["convention"] === "following" ||
        args["convention"] === "modified-following" ||
        args["convention"] === "preceding" ||
        args["convention"] === "unadjusted"
          ? args["convention"]
          : undefined;
      const res = getSettlementDate(tradeDate, settlementDays, rawCalendars, {
        ...(convention ? { convention } : {}),
      });
      return {
        tradeIsoDate: res.tradeIsoDate,
        settlementIsoDate: res.settlementIsoDate,
        settlementDays: res.settlementDays,
        calendarDaysElapsed: res.calendarDaysElapsed,
        calendars: res.calendars,
        skippedDays: res.skippedDays.map((s) => ({
          isoDate: s.isoDate,
          reason: s.reason,
          closedCalendars: s.closedCalendars,
          holidayNames: s.holidays.map(
            (h) => `${h.calendar}: ${h.holiday.nameEn}`,
          ),
        })),
      };
    }
    case "chronera_team_slots": {
      const start = String(args["start"] ?? "");
      const end = String(args["end"] ?? "");
      const durationMinutes = Number(args["durationMinutes"] ?? 30);
      const mode: TeamAvailabilityMode = args["mode"] === "any" ? "any" : "all";
      const displayTimeZone =
        typeof args["displayTimeZone"] === "string"
          ? args["displayTimeZone"]
          : undefined;
      const rawResources = Array.isArray(args["resources"])
        ? (args["resources"] as readonly Record<string, unknown>[])
        : [];
      const resources: TeamResourceSchedule[] = rawResources.map((r) => {
        const tz = typeof r["timeZone"] === "string" ? r["timeZone"] : "UTC";
        const country =
          typeof r["country"] === "string" ? r["country"] : undefined;
        const busy = Array.isArray(r["busy"])
          ? (r["busy"] as readonly {
              readonly start: string;
              readonly end: string;
            }[])
          : undefined;
        return {
          id: String(r["id"] ?? ""),
          schedule: {
            timeZone: tz,
            ...(country ? { country } : {}),
          },
          ...(busy ? { busy } : {}),
        };
      });
      return findTeamAvailableSlots({
        start,
        end,
        durationMinutes,
        mode,
        resources,
        now: start,
        ...(displayTimeZone ? { displayTimeZone } : {}),
      });
    }
    case "chronera_thai_compliance": {
      const op = String(args["operation"] ?? "fiscal_year");
      const year = typeof args["year"] === "number" ? args["year"] : 2026;
      const month = typeof args["month"] === "number" ? args["month"] : 1;
      if (op === "fiscal_year") {
        return getThaiFiscalYear(String(args["date"] ?? "2026-10-15"));
      }
      if (op === "payday") {
        return getThaiPayday(year, month);
      }
      if (op === "tax_deadline") {
        const form = (args["taxForm"] ?? "PND53") as ThaiTaxForm;
        const eFiling = Boolean(args["eFiling"] ?? true);
        return getTaxFilingDeadline(form, year, month, { eFiling });
      }
      if (op === "sso_ceiling") {
        return getThaiSsoWageCeiling(year);
      }
      throw new ChroneraError(
        "CHRONERA_UNSUPPORTED_OPERATION",
        `Unknown chronera_thai_compliance operation: "${op}".`,
      );
    }
    default:
      throw new ChroneraError(
        "CHRONERA_UNSUPPORTED_OPERATION",
        `Unknown Chronera AI tool: "${toolName}".`,
      );
  }
}

export interface JsonRpcRequest {
  readonly jsonrpc: "2.0";
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Record<string, unknown>;
}

export interface JsonRpcErrorObject {
  readonly code: number;
  readonly message: string;
  readonly data?: unknown;
}

export interface JsonRpcResponse {
  readonly jsonrpc: "2.0";
  readonly id: string | number | null;
  readonly result?: unknown;
  readonly error?: JsonRpcErrorObject;
}

export interface ChroneraMcpServerOptions extends ChroneraAiToolsOptions {
  /** Custom server name reported in MCP `initialize`. Defaults to `"chronera-mcp"`. */
  readonly serverName?: string;
  /** Custom server version reported in MCP `initialize`. Defaults to `"0.3.7"`. */
  readonly serverVersion?: string;
  /** Protocol version echoed on `initialize`. Defaults to `"2025-03-26"`. */
  readonly protocolVersion?: string;
}

/**
 * Universal, zero-dependency Model Context Protocol (MCP) JSON-RPC 2.0 request handler.
 * Works identically inside Next.js Route Handlers, Cloudflare Workers, Hono, Express, Bun, and browsers.
 * Returns `null` for JSON-RPC notifications (such as `notifications/initialized`) that require no response.
 */
export function handleChroneraMcpRequest(
  payload: unknown,
  options: Readonly<ChroneraMcpServerOptions> = {},
): JsonRpcResponse | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    (payload as { jsonrpc?: unknown }).jsonrpc !== "2.0" ||
    typeof (payload as { method?: unknown }).method !== "string"
  ) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32600,
        message: "Invalid Request: expected JSON-RPC 2.0 object with method.",
      },
    };
  }

  const req = payload as JsonRpcRequest;
  const hasId = "id" in req && req.id !== undefined;
  const id = hasId ? (req.id ?? null) : null;

  if (req.method === "notifications/initialized" || !hasId) {
    if (
      req.method === "notifications/initialized" ||
      req.method.startsWith("notifications/")
    ) {
      return null;
    }
  }

  switch (req.method) {
    case "initialize":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: options.protocolVersion ?? "2025-03-26",
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: options.serverName ?? "chronera-mcp",
            version: options.serverVersion ?? "0.3.7",
          },
        },
      };
    case "ping":
      return {
        jsonrpc: "2.0",
        id,
        result: {},
      };
    case "tools/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: getChroneraMcpTools(options),
        },
      };
    case "tools/call": {
      const params = req.params;
      if (
        typeof params !== "object" ||
        params === null ||
        typeof params["name"] !== "string"
      ) {
        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32602,
            message: "Invalid params: tools/call requires string 'name'.",
          },
        };
      }
      const toolName = params["name"];
      const toolArgs =
        typeof params["arguments"] === "object" && params["arguments"] !== null
          ? (params["arguments"] as Record<string, unknown>)
          : {};
      try {
        const output = executeChroneraToolCall(toolName, toolArgs);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(output) }],
            isError: false,
          },
        };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Tool execution failed.";
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: message }],
            isError: true,
          },
        };
      }
    }
    default:
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32601,
          message: `Method not found: "${req.method}".`,
        },
      };
  }
}

/**
 * Creates a reusable universal MCP JSON-RPC 2.0 handler pre-bound with `options`.
 */
export function createChroneraMcpHandler(
  options: Readonly<ChroneraMcpServerOptions> = {},
): (payload: unknown) => JsonRpcResponse | null {
  return (payload: unknown) => handleChroneraMcpRequest(payload, options);
}
