import { describe, it, expect } from "vitest";
import { formatDurationClock } from "../../../src/format/index.js";

describe("formatDurationClock", () => {
  it("formats clock, compact, and verbose styles across English and Thai", () => {
    expect(formatDurationClock(125_000)).toBe("02:05");
    expect(formatDurationClock(125_000, { alwaysShowHours: true })).toBe(
      "00:02:05",
    );
    expect(formatDurationClock(3_725_250, { includeMilliseconds: true })).toBe(
      "01:02:05.250",
    );
    expect(formatDurationClock(93_725_000)).toBe("1d 02:02:05");
    expect(formatDurationClock(93_725_000, { showDays: false })).toBe(
      "26:02:05",
    );
    expect(formatDurationClock(-125_000)).toBe("-02:05");

    expect(
      formatDurationClock(93_725_000, { format: "compact", locale: "en" }),
    ).toBe("1d 2h 2m 5s");
    expect(
      formatDurationClock(93_725_000, { format: "compact", locale: "th" }),
    ).toBe("1 วัน 2 ชม. 2 นาที 5 วิ");
    expect(
      formatDurationClock(93_725_000, { format: "verbose", locale: "en" }),
    ).toBe("1 day, 2 hours, 2 minutes, 5 seconds");
    expect(
      formatDurationClock(93_725_000, { format: "verbose", locale: "th" }),
    ).toBe("1 วัน 2 ชั่วโมง 2 นาที 5 วินาที");
    expect(formatDurationClock(0, { format: "compact" })).toBe("0s");

    expect(() => formatDurationClock(Number.NaN)).toThrow();
  });
});
