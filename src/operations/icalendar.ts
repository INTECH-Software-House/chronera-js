import { ChroneraError } from "../errors/errors.js";
import {
  instantFromDate,
  instantFromEpochMilliseconds,
} from "../core/instant.js";
import { parseInstant } from "../parse/parse-instant.js";
import { parseLocalDate } from "../parse/parse-local-date.js";
import {
  projectInstantToZonedFields,
  validateTimeZone,
} from "../runtime/timezone.js";
import { zonedFieldsToInstant } from "./business-hours.js";
import type {
  Instant,
  LocalDate,
  LocalDateTime,
  TimeZoneId,
} from "../public-types.js";
import {
  parseRRule,
  parseZonedRRule,
  resolveIcsWallTime,
  rruleToString,
  type RRuleOptions,
} from "./rrule.js";

export interface ICSOrganizer {
  readonly name?: string | undefined;
  readonly email: string;
}

export interface ICSAttendee {
  readonly name?: string | undefined;
  readonly email: string;
  readonly role?:
    | "REQ-PARTICIPANT"
    | "OPT-PARTICIPANT"
    | "NON-PARTICIPANT"
    | string
    | undefined;
  readonly partstat?:
    "NEEDS-ACTION" | "ACCEPTED" | "DECLINED" | "TENTATIVE" | string | undefined;
}

export type ICSTransparency = "OPAQUE" | "TRANSPARENT";

export interface ICSAlarmInput {
  /** VALARM action (`"DISPLAY"` default, `"AUDIO"`, or `"EMAIL"`). */
  readonly action?: "DISPLAY" | "AUDIO" | "EMAIL" | undefined;
  /** Minutes before event start when the alarm triggers (must be >= 0, e.g. `15` -> `-PT15M`). */
  readonly triggerMinutesBefore: number;
  /** Optional alarm reminder description. */
  readonly description?: string | undefined;
}

export interface ParsedICSAlarm {
  readonly action: string;
  readonly trigger: string;
  readonly description?: string | undefined;
}

export interface ICSEventInput {
  readonly uid?: string | undefined;
  readonly title: string;
  readonly description?: string | undefined;
  readonly location?: string | undefined;
  readonly start: Date | Instant | LocalDate | LocalDateTime;
  readonly end?: Date | Instant | LocalDate | LocalDateTime | undefined;
  readonly durationMinutes?: number | undefined;
  readonly allDay?: boolean | undefined;
  readonly timeZone?: TimeZoneId | undefined;
  readonly status?: "CONFIRMED" | "TENTATIVE" | "CANCELLED" | undefined;
  readonly transp?: ICSTransparency | undefined;
  readonly recurrence?: string | RRuleOptions | undefined;
  readonly exdates?:
    readonly (Date | Instant | LocalDate | LocalDateTime)[] | undefined;
  readonly alarms?: readonly ICSAlarmInput[] | undefined;
  readonly organizer?: ICSOrganizer | undefined;
  readonly attendees?: readonly ICSAttendee[] | undefined;
  readonly url?: string | undefined;
}

export interface ICSCalendarOptions {
  readonly prodId?: string | undefined;
  readonly method?: "PUBLISH" | "REQUEST" | undefined;
  readonly calName?: string | undefined;
  readonly timeZone?: TimeZoneId | undefined;
}

export interface ParsedICSEvent {
  readonly uid: string;
  readonly summary: string;
  readonly description?: string | undefined;
  readonly location?: string | undefined;
  readonly start: Instant;
  readonly end?: Instant | undefined;
  readonly allDay: boolean;
  readonly timeZone?: TimeZoneId | undefined;
  readonly rrule?: string | undefined;
  readonly exdates?: readonly Instant[] | undefined;
  readonly transp?: ICSTransparency | undefined;
  readonly alarms?: readonly ParsedICSAlarm[] | undefined;
  readonly status?: string | undefined;
  readonly organizer?: ICSOrganizer | undefined;
  readonly attendees: readonly ICSAttendee[];
  readonly url?: string | undefined;
}

export interface ParsedICSCalendar {
  readonly prodId?: string | undefined;
  readonly version?: string | undefined;
  readonly method?: string | undefined;
  readonly calName?: string | undefined;
  readonly events: readonly ParsedICSEvent[];
}

export type ICSWindowBoundary = Date | Instant | LocalDate | string | number;

export interface ExpandIcsOptions {
  /** Inclusive window start boundary. */
  readonly start: ICSWindowBoundary;
  /** Inclusive window end boundary. */
  readonly end: ICSWindowBoundary;
  /** Maximum recurring occurrences inspected per VEVENT. Defaults to `500`. */
  readonly maxOccurrencesPerEvent?: number;
  /** Include events with `STATUS:CANCELLED`. Defaults to `false`. */
  readonly includeCancelled?: boolean;
  /** Include events with `TRANSP:TRANSPARENT` (free/show-as-available). Defaults to `true`. */
  readonly includeTransparent?: boolean;
}

export interface ExpandedICSOccurrence {
  readonly uid: string;
  readonly summary: string;
  readonly start: Instant;
  readonly end: Instant;
  readonly allDay: boolean;
  readonly isRecurring: boolean;
  readonly status?: string | undefined;
  readonly transp: ICSTransparency;
  readonly location?: string | undefined;
  readonly event: ParsedICSEvent;
}

export interface ICSBusyInterval {
  readonly start: Instant;
  readonly end: Instant;
}

function escapeICSText(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\n|\r/g, "\\n");
}

function unescapeICSText(str: string): string {
  return str
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function getUtf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

function foldLine(line: string): string {
  const MAX_OCTETS = 75;
  if (getUtf8ByteLength(line) <= MAX_OCTETS) {
    return line;
  }

  let result = "";
  let remaining = line;
  let isFirst = true;

  while (remaining.length > 0) {
    const limit = isFirst ? MAX_OCTETS : MAX_OCTETS - 1; // 1 space prefix on continuation lines
    let sliceLen = 0;
    let byteCount = 0;

    for (let i = 0; i < remaining.length; i++) {
      const code = remaining.charCodeAt(i);
      let charBytes = 1;
      let charChars = 1;
      if (code <= 0x7f) {
        charBytes = 1;
      } else if (code <= 0x7ff) {
        charBytes = 2;
      } else if (code >= 0xd800 && code <= 0xdbff) {
        charBytes = 4;
        charChars = 2;
      } else {
        charBytes = 3;
      }

      if (byteCount + charBytes > limit) break;
      byteCount += charBytes;
      sliceLen += charChars;
      if (charChars === 2) i++;
    }

    if (sliceLen === 0) sliceLen = 1;

    const chunk = remaining.slice(0, sliceLen);
    remaining = remaining.slice(sliceLen);

    if (isFirst) {
      result += chunk;
      isFirst = false;
    } else {
      result += `\r\n ${chunk}`;
    }
  }

  return result;
}

function toInstant(input: Date | Instant | LocalDate | LocalDateTime): Instant {
  if (input instanceof Date) return instantFromDate(input);
  if (typeof input === "object" && input !== null && "kind" in input) {
    if (input.kind === "instant") return input as Instant;
    if (input.kind === "local-date") {
      const ld = input as LocalDate;
      return instantFromEpochMilliseconds(
        Date.UTC(ld.year, ld.month - 1, ld.day, 0, 0, 0),
      );
    }
    if (input.kind === "local-date-time") {
      const ldt = input as LocalDateTime;
      return instantFromEpochMilliseconds(
        Date.UTC(
          ldt.date.year,
          ldt.date.month - 1,
          ldt.date.day,
          ldt.time.hour,
          ldt.time.minute,
          ldt.time.second,
          ldt.time.millisecond,
        ),
      );
    }
  }
  throw new ChroneraError(
    "CHRONERA_INVALID_INSTANT",
    "Invalid date/time input for iCalendar",
  );
}

function formatICSDate(
  inst: Instant,
  allDay = false,
  timeZone?: TimeZoneId,
): { line: string } {
  if (allDay) {
    const d = new Date(inst.epochMilliseconds);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return { line: `;VALUE=DATE:${y}${m}${day}` };
  }

  if (timeZone) {
    validateTimeZone(timeZone);
    const z = projectInstantToZonedFields(inst, timeZone);
    const y = String(z.year).padStart(4, "0");
    const m = String(z.month).padStart(2, "0");
    const day = String(z.day).padStart(2, "0");
    const h = String(z.hour).padStart(2, "0");
    const mi = String(z.minute).padStart(2, "0");
    const s = String(z.second).padStart(2, "0");
    return { line: `;TZID=${timeZone}:${y}${m}${day}T${h}${mi}${s}` };
  }

  const d = new Date(inst.epochMilliseconds);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const s = String(d.getUTCSeconds()).padStart(2, "0");
  return { line: `:${y}${m}${day}T${h}${mi}${s}Z` };
}

function generateUID(): string {
  const rnd = Math.random().toString(36).slice(2, 11);
  const ts = Date.now().toString(36);
  return `${ts}-${rnd}@chronera.intech`;
}

export function generateICS(
  eventsInput: ICSEventInput | readonly ICSEventInput[],
  calendarOptions?: ICSCalendarOptions,
): string {
  const events = Array.isArray(eventsInput) ? eventsInput : [eventsInput];
  if (events.length === 0) {
    throw new ChroneraError(
      "CHRONERA_INVALID_DATE",
      "generateICS expects at least one event",
    );
  }

  const lines: string[] = [];

  // VCALENDAR header
  lines.push("BEGIN:VCALENDAR");
  lines.push("VERSION:2.0");
  lines.push(
    `PRODID:${calendarOptions?.prodId ?? "-//INTECH Software House//Chronera Calendar//EN"}`,
  );
  lines.push("CALSCALE:GREGORIAN");
  lines.push(`METHOD:${calendarOptions?.method ?? "PUBLISH"}`);

  if (calendarOptions?.calName) {
    lines.push(`X-WR-CALNAME:${escapeICSText(calendarOptions.calName)}`);
  }
  if (calendarOptions?.timeZone) {
    lines.push(`X-WR-TIMEZONE:${calendarOptions.timeZone}`);
  }

  const nowStamp = formatICSDate(instantFromEpochMilliseconds(Date.now())).line;

  // VEVENT blocks
  for (const ev of events) {
    lines.push("BEGIN:VEVENT");
    const uid = ev.uid ?? generateUID();
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP${nowStamp}`);

    const startInst = toInstant(ev.start);
    const startFormatted = formatICSDate(startInst, ev.allDay, ev.timeZone);
    lines.push(`DTSTART${startFormatted.line}`);

    if (ev.end) {
      const endInst = toInstant(ev.end);
      const endFormatted = formatICSDate(endInst, ev.allDay, ev.timeZone);
      lines.push(`DTEND${endFormatted.line}`);
    } else if (ev.durationMinutes && ev.durationMinutes > 0) {
      const endMs = startInst.epochMilliseconds + ev.durationMinutes * 60000;
      const endInst = instantFromEpochMilliseconds(endMs);
      const endFormatted = formatICSDate(endInst, ev.allDay, ev.timeZone);
      lines.push(`DTEND${endFormatted.line}`);
    }

    lines.push(`SUMMARY:${escapeICSText(ev.title)}`);

    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeICSText(ev.description)}`);
    }
    if (ev.location) {
      lines.push(`LOCATION:${escapeICSText(ev.location)}`);
    }
    if (ev.status) {
      lines.push(`STATUS:${ev.status}`);
    }
    if (ev.transp) {
      lines.push(`TRANSP:${ev.transp}`);
    }
    if (ev.url) {
      lines.push(`URL:${ev.url}`);
    }

    if (ev.recurrence) {
      const rruleStr =
        typeof ev.recurrence === "string"
          ? ev.recurrence.startsWith("RRULE:")
            ? ev.recurrence
            : `RRULE:${ev.recurrence}`
          : rruleToString(ev.recurrence);
      lines.push(rruleStr);
    }

    if (ev.exdates && ev.exdates.length > 0) {
      for (const ex of ev.exdates) {
        const exInst = toInstant(ex);
        const exFormatted = formatICSDate(exInst, ev.allDay, ev.timeZone);
        lines.push(`EXDATE${exFormatted.line}`);
      }
    }

    if (ev.organizer) {
      const cn = ev.organizer.name
        ? `;CN=${escapeICSText(ev.organizer.name)}`
        : "";
      lines.push(`ORGANIZER${cn}:mailto:${ev.organizer.email}`);
    }

    if (ev.attendees) {
      for (const att of ev.attendees) {
        const cn = att.name ? `;CN=${escapeICSText(att.name)}` : "";
        const role = att.role ? `;ROLE=${att.role}` : "";
        const partstat = att.partstat ? `;PARTSTAT=${att.partstat}` : "";
        lines.push(`ATTENDEE${cn}${role}${partstat}:mailto:${att.email}`);
      }
    }

    if (ev.alarms && ev.alarms.length > 0) {
      for (const alarm of ev.alarms) {
        if (
          !Number.isFinite(alarm.triggerMinutesBefore) ||
          alarm.triggerMinutesBefore < 0
        ) {
          throw new ChroneraError(
            "CHRONERA_OUT_OF_RANGE",
            `VALARM triggerMinutesBefore must be >= 0; received ${alarm.triggerMinutesBefore}.`,
          );
        }
        const mins = Math.round(alarm.triggerMinutesBefore);
        lines.push("BEGIN:VALARM");
        lines.push(`ACTION:${alarm.action ?? "DISPLAY"}`);
        lines.push(`TRIGGER:-PT${mins}M`);
        lines.push(
          `DESCRIPTION:${escapeICSText(alarm.description ?? ev.title)}`,
        );
        lines.push("END:VALARM");
      }
    }

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  // Apply RFC 5545 line folding and CRLF endings
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function parseICS(icsContent: string): ParsedICSCalendar {
  if (!icsContent || typeof icsContent !== "string") {
    throw new ChroneraError(
      "CHRONERA_INVALID_DATE",
      "ICS content must be a non-empty string",
    );
  }

  // 1. Unfold lines (RFC 5545 Section 3.1: CRLF or LF followed by single space or tab)
  const unfolded = icsContent.replace(/\r?\n[ \t]/g, "");
  const rawLines = unfolded.split(/\r?\n/);

  let prodId: string | undefined;
  let version: string | undefined;
  let method: string | undefined;
  let calName: string | undefined;
  const events: ParsedICSEvent[] = [];

  let inEvent = false;
  let inAlarm = false;
  let currentEventProps: Record<string, string> = {};
  let currentEventTz: TimeZoneId | undefined;
  let currentEndTz: TimeZoneId | undefined;
  const currentAttendees: ICSAttendee[] = [];
  const currentExdates: Instant[] = [];
  const currentAlarms: ParsedICSAlarm[] = [];
  let currentAlarmProps: Record<string, string> = {};

  function extractTzid(keyParts: readonly string[]): TimeZoneId | undefined {
    for (const p of keyParts.slice(1)) {
      const eq = p.indexOf("=");
      if (eq === -1) continue;
      const pk = p.slice(0, eq).toUpperCase();
      if (pk === "TZID") {
        const pv = p.slice(eq + 1).trim();
        if (pv) return pv as TimeZoneId;
      }
    }
    return undefined;
  }

  function parseDateProp(
    val: string,
    tzid?: TimeZoneId,
  ): { instant: Instant; allDay: boolean } {
    const trimmedVal = val.trim();
    const dateTimeMatch = trimmedVal.match(
      /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/,
    );
    const dateMatch = trimmedVal.match(/(\d{4})(\d{2})(\d{2})$/);

    if (dateTimeMatch) {
      const y = parseInt(dateTimeMatch[1]!, 10);
      const mo = parseInt(dateTimeMatch[2]!, 10);
      const d = parseInt(dateTimeMatch[3]!, 10);
      const h = parseInt(dateTimeMatch[4]!, 10);
      const mi = parseInt(dateTimeMatch[5]!, 10);
      const s = parseInt(dateTimeMatch[6]!, 10);
      const isUtcZ = dateTimeMatch[7] === "Z";
      if (tzid && !isUtcZ) {
        validateTimeZone(tzid);
        const localMs = Date.UTC(y, mo - 1, d, h, mi, s);
        const msInDay = ((h * 60 + mi) * 60 + s) * 1000;
        return {
          instant:
            resolveIcsWallTime(localMs, tzid) ??
            zonedFieldsToInstant(y, mo, d, msInDay, tzid),
          allDay: false,
        };
      }
      return {
        instant: instantFromEpochMilliseconds(Date.UTC(y, mo - 1, d, h, mi, s)),
        allDay: false,
      };
    } else if (dateMatch) {
      const y = parseInt(dateMatch[1]!, 10);
      const mo = parseInt(dateMatch[2]!, 10);
      const d = parseInt(dateMatch[3]!, 10);
      return {
        instant: instantFromEpochMilliseconds(Date.UTC(y, mo - 1, d, 0, 0, 0)),
        allDay: true,
      };
    }
    throw new ChroneraError(
      "CHRONERA_PARSE_FAILED",
      `Cannot parse ICS date: "${val}"`,
    );
  }

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed === "BEGIN:VEVENT") {
      inEvent = true;
      inAlarm = false;
      currentEventProps = {};
      currentEventTz = undefined;
      currentEndTz = undefined;
      currentAttendees.length = 0;
      currentExdates.length = 0;
      currentAlarms.length = 0;
      continue;
    }

    if (inEvent && trimmed === "BEGIN:VALARM") {
      inAlarm = true;
      currentAlarmProps = {};
      continue;
    }

    if (inEvent && trimmed === "END:VALARM") {
      if (inAlarm && currentAlarmProps["TRIGGER"]) {
        currentAlarms.push({
          action: currentAlarmProps["ACTION"] ?? "DISPLAY",
          trigger: currentAlarmProps["TRIGGER"],
          description: currentAlarmProps["DESCRIPTION"]
            ? unescapeICSText(currentAlarmProps["DESCRIPTION"])
            : undefined,
        });
      }
      inAlarm = false;
      continue;
    }

    if (trimmed === "END:VEVENT") {
      if (inEvent && currentEventProps["SUMMARY"]) {
        const rawStart = currentEventProps["DTSTART"] ?? "";
        const parsedStart = parseDateProp(rawStart, currentEventTz);

        let endInst: Instant | undefined;
        if (currentEventProps["DTEND"]) {
          endInst = parseDateProp(
            currentEventProps["DTEND"],
            currentEndTz ?? currentEventTz,
          ).instant;
        }

        let organizer: ICSOrganizer | undefined;
        if (currentEventProps["ORGANIZER"]) {
          const orgVal = currentEventProps["ORGANIZER"];
          const mailMatch = orgVal.match(/mailto:(.*)$/i);
          const cnMatch = currentEventProps["ORGANIZER_CN"];
          organizer = {
            email: mailMatch ? mailMatch[1]!.trim() : orgVal,
            name: cnMatch ? unescapeICSText(cnMatch) : undefined,
          };
        }

        const rawTransp = currentEventProps["TRANSP"]?.toUpperCase();
        const transp: ICSTransparency | undefined =
          rawTransp === "TRANSPARENT"
            ? "TRANSPARENT"
            : rawTransp === "OPAQUE"
              ? "OPAQUE"
              : undefined;

        events.push({
          uid: currentEventProps["UID"] ?? generateUID(),
          summary: unescapeICSText(currentEventProps["SUMMARY"] ?? ""),
          description: currentEventProps["DESCRIPTION"]
            ? unescapeICSText(currentEventProps["DESCRIPTION"])
            : undefined,
          location: currentEventProps["LOCATION"]
            ? unescapeICSText(currentEventProps["LOCATION"])
            : undefined,
          start: parsedStart.instant,
          end: endInst,
          allDay: parsedStart.allDay,
          ...(currentEventTz ? { timeZone: currentEventTz } : {}),
          rrule: currentEventProps["RRULE"],
          ...(currentExdates.length > 0
            ? { exdates: [...currentExdates] }
            : {}),
          ...(transp ? { transp } : {}),
          ...(currentAlarms.length > 0 ? { alarms: [...currentAlarms] } : {}),
          status: currentEventProps["STATUS"],
          organizer,
          attendees: [...currentAttendees],
          url: currentEventProps["URL"],
        });
      }
      inEvent = false;
      inAlarm = false;
      continue;
    }

    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;

    const keyPart = trimmed.slice(0, colonIdx);
    const value = trimmed.slice(colonIdx + 1);

    if (!inEvent) {
      if (keyPart === "PRODID") prodId = value;
      else if (keyPart === "VERSION") version = value;
      else if (keyPart === "METHOD") method = value;
      else if (keyPart === "X-WR-CALNAME") calName = unescapeICSText(value);
    } else if (inAlarm) {
      const mainKey = keyPart.split(";")[0]!.toUpperCase();
      currentAlarmProps[mainKey] = value;
    } else {
      const keyParts = keyPart.split(";");
      const mainKey = keyParts[0]!.toUpperCase();

      if (mainKey === "ATTENDEE") {
        let cn: string | undefined;
        let role: string | undefined;
        let partstat: string | undefined;
        for (const p of keyParts.slice(1)) {
          const [pk, pv] = p.split("=");
          if (pk?.toUpperCase() === "CN")
            cn = pv ? unescapeICSText(pv) : undefined;
          if (pk?.toUpperCase() === "ROLE") role = pv;
          if (pk?.toUpperCase() === "PARTSTAT") partstat = pv;
        }
        const mailto = value.replace(/^mailto:/i, "").trim();
        currentAttendees.push({ email: mailto, name: cn, role, partstat });
      } else if (mainKey === "ORGANIZER") {
        currentEventProps["ORGANIZER"] = value;
        for (const p of keyParts.slice(1)) {
          const [pk, pv] = p.split("=");
          if (pk?.toUpperCase() === "CN")
            currentEventProps["ORGANIZER_CN"] = pv ?? "";
        }
      } else if (mainKey === "EXDATE") {
        const exTz = extractTzid(keyParts);
        for (const rawItem of value.split(",")) {
          const trimmedItem = rawItem.trim();
          if (trimmedItem) {
            currentExdates.push(parseDateProp(trimmedItem, exTz).instant);
          }
        }
      } else {
        if (mainKey === "DTSTART") {
          currentEventTz = extractTzid(keyParts);
        } else if (mainKey === "DTEND") {
          currentEndTz = extractTzid(keyParts);
        }
        currentEventProps[mainKey] = value;
      }
    }
  }

  return {
    prodId,
    version,
    method,
    calName,
    events,
  };
}

function resolveWindowMs(
  input: ICSWindowBoundary,
  boundary: "start" | "end",
): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new ChroneraError("CHRONERA_INVALID_INSTANT", "Invalid epoch ms.");
    }
    return input;
  }
  if (input instanceof Date) {
    const ms = input.getTime();
    if (!Number.isFinite(ms)) {
      throw new ChroneraError("CHRONERA_INVALID_DATE", "Invalid JS Date.");
    }
    return ms;
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const ld = parseLocalDate(trimmed);
      return boundary === "end"
        ? Date.UTC(ld.year, ld.month - 1, ld.day, 23, 59, 59, 999)
        : Date.UTC(ld.year, ld.month - 1, ld.day, 0, 0, 0, 0);
    }
    return parseInstant(trimmed).epochMilliseconds;
  }
  if (input.kind === "instant") {
    return input.epochMilliseconds;
  }
  return boundary === "end"
    ? Date.UTC(input.year, input.month - 1, input.day, 23, 59, 59, 999)
    : Date.UTC(input.year, input.month - 1, input.day, 0, 0, 0, 0);
}

function utcDateKey(epochMs: number): string {
  const d = new Date(epochMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/**
 * Expands all VEVENT items (both single and recurring `RRULE` events) within `[start, end]`,
 * honoring `EXDATE` exclusions, `STATUS:CANCELLED`, and `TRANSP:TRANSPARENT`.
 */
export function expandIcsEvents(
  calendarOrIcs: string | ParsedICSCalendar,
  options: Readonly<ExpandIcsOptions>,
): ExpandedICSOccurrence[] {
  const cal =
    typeof calendarOrIcs === "string" ? parseICS(calendarOrIcs) : calendarOrIcs;
  const winStartMs = resolveWindowMs(options.start, "start");
  const winEndMs = resolveWindowMs(options.end, "end");
  if (winEndMs < winStartMs) return [];

  const maxOccurrencesPerEvent = options.maxOccurrencesPerEvent ?? 500;
  const includeCancelled = options.includeCancelled ?? false;
  const includeTransparent = options.includeTransparent ?? true;

  const expanded: ExpandedICSOccurrence[] = [];

  for (const ev of cal.events) {
    const statusUpper = ev.status?.toUpperCase();
    if (!includeCancelled && statusUpper === "CANCELLED") continue;
    const transp: ICSTransparency = ev.transp ?? "OPAQUE";
    if (!includeTransparent && transp === "TRANSPARENT") continue;

    const durationMs =
      ev.end && ev.end.epochMilliseconds > ev.start.epochMilliseconds
        ? ev.end.epochMilliseconds - ev.start.epochMilliseconds
        : ev.allDay
          ? 86_400_000
          : 3_600_000;

    const exdateMs = new Set<number>();
    const exdateDayKeys = new Set<string>();
    if (ev.exdates) {
      for (const ex of ev.exdates) {
        exdateMs.add(ex.epochMilliseconds);
        if (ev.allDay) {
          exdateDayKeys.add(utcDateKey(ex.epochMilliseconds));
        }
      }
    }

    const isExcluded = (ms: number): boolean =>
      exdateMs.has(ms) || (ev.allDay && exdateDayKeys.has(utcDateKey(ms)));

    if (!ev.rrule) {
      const sMs = ev.start.epochMilliseconds;
      const eMs = sMs + durationMs;
      if (!isExcluded(sMs) && eMs > winStartMs && sMs <= winEndMs) {
        expanded.push({
          uid: ev.uid,
          summary: ev.summary,
          start: ev.start,
          end: instantFromEpochMilliseconds(eMs),
          allDay: ev.allDay,
          isRecurring: false,
          status: ev.status,
          transp,
          location: ev.location,
          event: ev,
        });
      }
      continue;
    }

    const job =
      ev.timeZone && !ev.allDay
        ? parseZonedRRule(ev.rrule, ev.start, {
            timeZone: ev.timeZone,
            endMs: winEndMs,
          })
        : parseRRule(ev.rrule, ev.start);
    const candidates = job.all(
      Math.min(5000, Math.max(maxOccurrencesPerEvent * 4, 500)),
    );
    let emitted = 0;

    for (const occStart of candidates) {
      const sMs = occStart.epochMilliseconds;
      if (sMs > winEndMs) break;
      const eMs = sMs + durationMs;
      if (eMs <= winStartMs) continue;
      if (isExcluded(sMs)) continue;

      expanded.push({
        uid: ev.uid,
        summary: ev.summary,
        start: occStart,
        end: instantFromEpochMilliseconds(eMs),
        allDay: ev.allDay,
        isRecurring: true,
        status: ev.status,
        transp,
        location: ev.location,
        event: ev,
      });
      emitted++;
      if (emitted >= maxOccurrencesPerEvent) break;
    }
  }

  expanded.sort(
    (a, b) => a.start.epochMilliseconds - b.start.epochMilliseconds,
  );
  return expanded;
}

/**
 * Converts an `.ics` feed (or parsed `ParsedICSCalendar`) directly into busy intervals
 * (expanding `RRULE`, honoring `EXDATE`, and ignoring `CANCELLED` & `TRANSPARENT` events)
 * ready to pass straight into `getAvailableSlots()` or `findTeamAvailableSlots()`.
 */
export function icsToBusyIntervals(
  calendarOrIcs: string | ParsedICSCalendar,
  options: Readonly<
    Omit<ExpandIcsOptions, "includeCancelled" | "includeTransparent">
  >,
): ICSBusyInterval[] {
  return expandIcsEvents(calendarOrIcs, {
    ...options,
    includeCancelled: false,
    includeTransparent: false,
  }).map((occ) => ({
    start: occ.start,
    end: occ.end,
  }));
}
