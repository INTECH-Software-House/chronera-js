import { ChroneraError } from "../errors/errors.js";

export interface DurationClockOptions {
  /**
   * Output style:
   * - `"clock"`: Zero-padded timer notation (e.g. `"02:05"`, `"01:02:05"`, `"1d 02:03:04"`). Default.
   * - `"compact"`: Compact dashboard badges (e.g. `"3d 4h 12m"`, `"3 วัน 4 ชม. 12 นาที"`).
   * - `"verbose"`: Human-readable words (e.g. `"3 days, 4 hours, 12 minutes"`, `"3 วัน 4 ชั่วโมง 12 นาที"`).
   */
  readonly format?: "clock" | "compact" | "verbose";
  /** Output language for `"compact"` and `"verbose"` styles (`"en"` | `"th"`). Defaults to `"en"`. */
  readonly locale?: "en" | "th" | string;
  /** Always render leading hours (`00:02:05` instead of `02:05`) in `"clock"` mode. Defaults to `false`. */
  readonly alwaysShowHours?: boolean;
  /** Include milliseconds (`01:02:05.250`) in `"clock"` mode. Defaults to `false`. */
  readonly includeMilliseconds?: boolean;
  /** Split periods `>= 24h` into days + remainder (`"1d 02:03:04"`) in `"clock"` mode. Defaults to `true`. */
  readonly showDays?: boolean;
}

const MS_SECOND = 1_000;
const MS_MINUTE = 60_000;
const MS_HOUR = 3_600_000;
const MS_DAY = 86_400_000;

const pad2 = (n: number): string => String(n).padStart(2, "0");

/**
 * Formats an elapsed duration in milliseconds into human stopwatch/clock (`"01:02:05"`),
 * compact SLA badge (`"3d 4h 12m"` / `"3 วัน 4 ชม. 12 นาที"`), or verbose text.
 */
export function formatDurationClock(
  milliseconds: number,
  options: Readonly<DurationClockOptions> = {},
): string {
  if (typeof milliseconds !== "number" || !Number.isFinite(milliseconds)) {
    throw new ChroneraError(
      "CHRONERA_OUT_OF_RANGE",
      `Invalid duration milliseconds: ${String(milliseconds)}.`,
    );
  }

  const sign = milliseconds < 0 ? "-" : "";
  const absMs = Math.abs(Math.trunc(milliseconds));
  const style = options.format ?? "clock";
  const isThai = (options.locale ?? "en").toLowerCase().startsWith("th");
  const showDays = options.showDays ?? true;

  const days = showDays ? Math.floor(absMs / MS_DAY) : 0;
  const remAfterDays = showDays ? absMs % MS_DAY : absMs;
  const hours = Math.floor(remAfterDays / MS_HOUR);
  const minutes = Math.floor((remAfterDays % MS_HOUR) / MS_MINUTE);
  const seconds = Math.floor((remAfterDays % MS_MINUTE) / MS_SECOND);
  const ms = remAfterDays % MS_SECOND;

  if (style === "clock") {
    const msSuffix = options.includeMilliseconds
      ? `.${String(ms).padStart(3, "0")}`
      : "";
    const core =
      days > 0 || hours > 0 || options.alwaysShowHours
        ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}${msSuffix}`
        : `${pad2(minutes)}:${pad2(seconds)}${msSuffix}`;

    if (days > 0) {
      return `${sign}${days}${isThai ? " วัน " : "d "}${core}`;
    }
    return `${sign}${core}`;
  }

  const parts: string[] = [];
  if (days > 0) {
    parts.push(
      isThai
        ? `${days} วัน`
        : style === "compact"
          ? `${days}d`
          : `${days} day${days === 1 ? "" : "s"}`,
    );
  }
  if (hours > 0) {
    parts.push(
      isThai
        ? style === "compact"
          ? `${hours} ชม.`
          : `${hours} ชั่วโมง`
        : style === "compact"
          ? `${hours}h`
          : `${hours} hour${hours === 1 ? "" : "s"}`,
    );
  }
  if (minutes > 0) {
    parts.push(
      isThai
        ? `${minutes} นาที`
        : style === "compact"
          ? `${minutes}m`
          : `${minutes} minute${minutes === 1 ? "" : "s"}`,
    );
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(
      isThai
        ? style === "compact"
          ? `${seconds} วิ`
          : `${seconds} วินาที`
        : style === "compact"
          ? `${seconds}s`
          : `${seconds} second${seconds === 1 ? "" : "s"}`,
    );
  }

  const sep = isThai ? " " : style === "compact" ? " " : ", ";
  return `${sign}${parts.join(sep)}`;
}
