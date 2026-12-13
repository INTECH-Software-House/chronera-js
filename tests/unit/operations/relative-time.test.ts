import { describe, it, expect } from "vitest";
import {
  timeAgo,
  formatDistance,
  formatDistanceToNow,
  chronera,
  localDate,
  localTime,
  localDateTime,
  instantFromEpochMilliseconds,
  zonedDateTime,
  ChroneraError,
} from "../../../src/index.js";
import {
  withMockTime,
  setSystemTime,
  restoreSystemTime,
} from "../../../src/testing/index.js";

describe("Smart Relative Time & Humanizer (timeAgo / fromNow)", () => {
  const BASE_TIME = "2026-09-27T12:00:00.000Z";

  describe("English relative time formatting", () => {
    it("formats past times accurately in English", () => {
      const base = new Date(BASE_TIME).getTime();

      // Seconds
      expect(timeAgo(base, { relativeTo: base, locale: "en-US" })).toBe("now");
      expect(
        timeAgo(base - 10000, {
          relativeTo: base,
          locale: "en-US",
          numeric: "always",
        }),
      ).toBe("10 seconds ago");

      // Minutes
      expect(
        timeAgo(base - 5 * 60000, { relativeTo: base, locale: "en-US" }),
      ).toBe("5 minutes ago");

      // Hours
      expect(
        timeAgo(base - 3 * 3600000, { relativeTo: base, locale: "en-US" }),
      ).toBe("3 hours ago");

      // Days (yesterday)
      expect(
        timeAgo(base - 1 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("yesterday");
      expect(
        timeAgo(base - 4 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("4 days ago");

      // Months (no error when exceeding 28 days!)
      expect(
        timeAgo(base - 60 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("2 months ago");

      // Years
      expect(
        timeAgo(base - 400 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("last year");
      expect(
        timeAgo(base - 750 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("2 years ago");
    });

    it("formats future times accurately in English", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base + 5 * 60000, { relativeTo: base, locale: "en-US" }),
      ).toBe("in 5 minutes");

      expect(
        timeAgo(base + 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("tomorrow");

      expect(
        timeAgo(base + 3 * 86400000, { relativeTo: base, locale: "en-US" }),
      ).toBe("in 3 days");
    });

    it("formats compact notation in English", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base - 20000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("now");
      expect(
        timeAgo(base - 5 * 60000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("5m");
      expect(
        timeAgo(base - 2 * 3600000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("2h");
      expect(
        timeAgo(base - 5 * 86400000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("5d");
      expect(
        timeAgo(base - 90 * 86400000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("3mo");
      expect(
        timeAgo(base - 400 * 86400000, {
          relativeTo: base,
          compact: true,
          locale: "en",
        }),
      ).toBe("1y");
    });

    it("supports addSuffix: false in English", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base - 5 * 60000, {
          relativeTo: base,
          addSuffix: false,
          locale: "en-US",
        }),
      ).toBe("5 minutes");

      expect(
        timeAgo(base - 1 * 3600000, {
          relativeTo: base,
          addSuffix: false,
          locale: "en-US",
        }),
      ).toBe("1 hour");
    });
  });

  describe("Thai relative time natural formatting", () => {
    it("formats past times naturally in Thai", () => {
      const base = new Date(BASE_TIME).getTime();

      // Just now / เมื่อสักครู่
      expect(timeAgo(base - 15000, { relativeTo: base, locale: "th-TH" })).toBe(
        "เมื่อสักครู่",
      );

      // Minutes
      expect(
        timeAgo(base - 3 * 60000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("3 นาทีที่แล้ว");

      // Hours
      expect(
        timeAgo(base - 2 * 3600000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("2 ชั่วโมงที่แล้ว");

      // Days (เมื่อวานนี้)
      expect(
        timeAgo(base - 1 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("เมื่อวานนี้");
      expect(
        timeAgo(base - 4 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("4 วันที่แล้ว");

      // Months
      expect(
        timeAgo(base - 90 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("3 เดือนที่แล้ว");

      // Years
      expect(
        timeAgo(base - 400 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("1 ปีที่แล้ว");
    });

    it("formats future times naturally in Thai", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base + 5 * 60000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("อีก 5 นาที");

      expect(
        timeAgo(base + 1 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("พรุ่งนี้");

      expect(
        timeAgo(base + 2 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("มะรืนนี้");

      expect(
        timeAgo(base + 5 * 86400000, { relativeTo: base, locale: "th-TH" }),
      ).toBe("อีก 5 วัน");
    });

    it("formats compact notation in Thai", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base - 10000, {
          relativeTo: base,
          compact: true,
          locale: "th",
        }),
      ).toBe("เมื่อสักครู่");

      expect(
        timeAgo(base - 5 * 60000, {
          relativeTo: base,
          compact: true,
          locale: "th",
        }),
      ).toBe("5 นาที");

      expect(
        timeAgo(base - 2 * 3600000, {
          relativeTo: base,
          compact: true,
          locale: "th",
        }),
      ).toBe("2 ชม.");

      expect(
        timeAgo(base - 3 * 86400000, {
          relativeTo: base,
          compact: true,
          locale: "th",
        }),
      ).toBe("3 วัน");

      expect(
        timeAgo(base - 60 * 86400000, {
          relativeTo: base,
          compact: true,
          locale: "th",
        }),
      ).toBe("2 ด.");
    });

    it("supports addSuffix: false in Thai", () => {
      const base = new Date(BASE_TIME).getTime();

      expect(
        timeAgo(base - 5 * 60000, {
          relativeTo: base,
          addSuffix: false,
          locale: "th-TH",
        }),
      ).toBe("5 นาที");

      expect(
        timeAgo(base - 2 * 3600000, {
          relativeTo: base,
          addSuffix: false,
          locale: "th-TH",
        }),
      ).toBe("2 ชั่วโมง");
    });
  });

  describe("formatDistance and formatDistanceToNow", () => {
    it("computes distance between two arbitrary dates", () => {
      const d1 = "2026-09-27T10:00:00Z";
      const d2 = "2026-09-27T10:05:00Z";

      expect(formatDistance(d1, d2, { locale: "en-US" })).toBe("5 minutes ago");
      expect(formatDistance(d2, d1, { locale: "en-US" })).toBe("in 5 minutes");
    });

    it("formatDistanceToNow acts as an alias for timeAgo", () => {
      const past = new Date(Date.now() - 3600000);
      expect(formatDistanceToNow(past, { locale: "en-US" })).toBe("1 hour ago");
    });
  });

  describe("Fluent Chronera instance methods", () => {
    it("supports .fromNow(), .toNow(), and .timeAgo()", () => {
      withMockTime("2026-09-27T12:00:00.000Z", () => {
        const past = chronera("2026-09-27T11:45:00.000Z");
        expect(past.fromNow({ locale: "en-US" })).toBe("15 minutes ago");
        expect(past.timeAgo({ locale: "en-US" })).toBe("15 minutes ago");
        expect(past.fromNow({ locale: "th-TH" })).toBe("15 นาทีที่แล้ว");

        const future = chronera("2026-09-27T12:30:00.000Z");
        expect(future.fromNow({ locale: "en-US" })).toBe("in 30 minutes");
        expect(future.fromNow({ locale: "th-TH" })).toBe("อีก 30 นาที");

        // Compact
        expect(past.fromNow({ compact: true, locale: "en" })).toBe("15m");
      });
    });

    it("supports .from(ref) and .to(ref)", () => {
      const d1 = chronera("2026-09-27T10:00:00Z");
      const d2 = chronera("2026-09-27T10:10:00Z");

      expect(d1.from(d2, { locale: "en-US" })).toBe("10 minutes ago");
      expect(d1.to(d2, { locale: "en-US" })).toBe("in 10 minutes");
    });
  });

  describe("Integration with Chronera Testing Clock Mocking", () => {
    it("respects setSystemTime and restoreSystemTime", () => {
      setSystemTime("2026-10-15T08:00:00.000Z");
      try {
        const c = chronera("2026-10-15T07:50:00.000Z");
        expect(c.fromNow({ locale: "en-US" })).toBe("10 minutes ago");
        expect(c.fromNow({ locale: "th-TH" })).toBe("10 นาทีที่แล้ว");
      } finally {
        restoreSystemTime();
      }
    });
  });

  describe("Complete branch & locale unit coverage", () => {
    it("resolves all input types and throws on invalid relative-time input", () => {
      const base = Date.UTC(2026, 8, 27, 12, 0, 0);
      expect(
        timeAgo(instantFromEpochMilliseconds(base - 3600000), {
          relativeTo: base,
          locale: "en-US",
        }),
      ).toBe("1 hour ago");
      expect(
        timeAgo(
          zonedDateTime(
            instantFromEpochMilliseconds(base - 7200000),
            "Asia/Bangkok",
          ),
          { relativeTo: base, locale: "en-US" },
        ),
      ).toBe("2 hours ago");
      expect(
        timeAgo(localDate(2026, 9, 26), {
          relativeTo: localDate(2026, 9, 27),
          locale: "en-US",
        }),
      ).toBe("yesterday");
      expect(
        timeAgo(localDateTime(localDate(2026, 9, 27), localTime(10, 0, 0)), {
          relativeTo: localDateTime(
            localDate(2026, 9, 27),
            localTime(12, 0, 0),
          ),
          locale: "en-US",
        }),
      ).toBe("2 hours ago");
      expect(
        timeAgo("2026-09-26", { relativeTo: "2026-09-27", locale: "en-US" }),
      ).toBe("yesterday");
      expect(
        timeAgo("2026-09-27T11:00:00+07:00[Asia/Bangkok]", {
          relativeTo: "2026-09-27T12:00:00+07:00[Asia/Bangkok]",
          locale: "en-US",
        }),
      ).toBe("1 hour ago");
      expect(
        timeAgo({ toDate: () => new Date(base - 120000) } as unknown as Date, {
          relativeTo: base,
          locale: "en-US",
        }),
      ).toBe("2 minutes ago");
      expect(
        timeAgo({ valueOf: () => base - 120000 } as unknown as number, {
          relativeTo: base,
          locale: "en-US",
        }),
      ).toBe("2 minutes ago");
      expect(
        timeAgo(null, { relativeTo: undefined as unknown as Date }),
      ).toBeTypeOf("string");
      expect(() =>
        timeAgo({} as unknown as Date, { relativeTo: base }),
      ).toThrowError(ChroneraError);
    });

    it("supports unit override, compact variants, addSuffix=false, and Thai natural idioms across all units", () => {
      const base = Date.UTC(2026, 8, 27, 12, 0, 0);
      const deltas = [
        ["second", 30 * 1000],
        ["minute", 5 * 60 * 1000],
        ["hour", 2 * 3600 * 1000],
        ["day", 4 * 86400 * 1000],
        ["week", 2 * 7 * 86400 * 1000],
        ["month", 62 * 86400 * 1000],
        ["year", 400 * 86400 * 1000],
      ] as const;

      for (const [unit, delta] of deltas) {
        // Explicit unit override + compact EN & TH
        const enCompact = timeAgo(base - delta, {
          relativeTo: base,
          locale: "en",
          compact: true,
          unit,
        });
        expect(enCompact.length).toBeGreaterThan(0);

        const thCompact = timeAgo(base - delta, {
          relativeTo: base,
          locale: "th",
          compact: true,
          unit,
        });
        expect(thCompact.length).toBeGreaterThan(0);

        // addSuffix: false EN & TH
        expect(
          timeAgo(base - delta, {
            relativeTo: base,
            locale: "en",
            addSuffix: false,
            unit,
          }),
        ).toBeTypeOf("string");
        expect(
          timeAgo(base - delta, {
            relativeTo: base,
            locale: "th",
            addSuffix: false,
            unit,
          }),
        ).toBeTypeOf("string");

        // Thai past & future with explicit unit & numeric: "always"
        expect(
          timeAgo(base - delta, {
            relativeTo: base,
            locale: "th",
            unit,
            numeric: "always",
          }),
        ).toContain("ที่แล้ว");
        expect(
          timeAgo(base + delta, {
            relativeTo: base,
            locale: "th",
            unit,
            numeric: "always",
          }),
        ).toContain("อีก ");
      }

      // Thai auto idioms (-1, +1, +2 days) and exact future second (<45s -> เมื่อสักครู่)
      expect(
        timeAgo(base - 86400 * 1000, { relativeTo: base, locale: "th" }),
      ).toBe("เมื่อวานนี้");
      expect(
        timeAgo(base + 86400 * 1000, { relativeTo: base, locale: "th" }),
      ).toBe("พรุ่งนี้");
      expect(
        timeAgo(base + 2 * 86400 * 1000, { relativeTo: base, locale: "th" }),
      ).toBe("มะรืนนี้");
      expect(
        timeAgo(base - 10 * 1000, { relativeTo: base, locale: "th" }),
      ).toBe("เมื่อสักครู่");

      // English singular no-suffix & auto-threshold fallback to years
      expect(
        timeAgo(base - 60000, {
          relativeTo: base,
          locale: "en",
          addSuffix: false,
          unit: "minute",
        }),
      ).toBe("1 minute");
      expect(
        timeAgo(base - 400 * 86400 * 1000, {
          relativeTo: base,
          locale: "en",
          compact: true,
        }),
      ).toBe("1y");
      expect(
        timeAgo(base - 400 * 86400 * 1000, {
          relativeTo: base,
          locale: "th",
          compact: true,
        }),
      ).toBe("1 ปี");
    });
  });
});
