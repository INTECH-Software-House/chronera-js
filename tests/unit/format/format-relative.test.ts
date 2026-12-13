import { describe, expect, it } from "vitest";
import { formatRelative } from "../../../src/format/format-relative.js";
import { parseLocalDate } from "../../../src/parse/parse-local-date.js";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";

describe("formatRelative", () => {
  it("formats relative days with auto numeric", () => {
    const d1 = parseLocalDate("2026-09-02");
    const d2 = parseLocalDate("2026-09-03");

    const res = formatRelative(d2, {
      relativeTo: d1,
      locale: "en-US",
      numeric: "auto",
    });
    expect(res).toBe("tomorrow");
  });

  it("formats relative seconds with instant", () => {
    const i1 = instantFromEpochMilliseconds(10000);
    const i2 = instantFromEpochMilliseconds(40000);

    const res = formatRelative(i2, {
      relativeTo: i1,
      locale: "en-US",
      numeric: "always",
    });
    expect(res).toBe("in 30 seconds");
  });

  it("supports explicit unit overrides, auto scaling across minute/hour/day/week/month/year, and errors", () => {
    const d1 = parseLocalDate("2026-01-01");
    const d2 = parseLocalDate("2027-03-15");

    for (const unit of [
      "second",
      "minute",
      "hour",
      "day",
      "week",
      "month",
      "year",
    ] as const) {
      expect(
        formatRelative(d2, { relativeTo: d1, unit, locale: "en-US" }),
      ).toBeTypeOf("string");
    }

    // Auto scaling across Instant ms (minute, hour) and LocalDate days (day, week, month, year)
    const t0 = instantFromEpochMilliseconds(0);
    expect(
      formatRelative(instantFromEpochMilliseconds(180_000), { relativeTo: t0 }),
    ).toContain("minutes");
    expect(
      formatRelative(instantFromEpochMilliseconds(7_200_000), {
        relativeTo: t0,
      }),
    ).toContain("hours");
    expect(
      formatRelative(parseLocalDate("2026-01-15"), { relativeTo: d1 }),
    ).toContain("weeks");
    expect(() =>
      formatRelative(parseLocalDate("2026-04-15"), { relativeTo: d1 }),
    ).toThrow();

    // Error paths
    expect(() =>
      formatRelative(d1, {} as unknown as { relativeTo: typeof d1 }),
    ).toThrow();
    expect(() => formatRelative(d1, { relativeTo: t0 })).toThrow();
    expect(() => formatRelative(t0, { relativeTo: d1 })).toThrow();
    expect(() =>
      formatRelative({ kind: "other" } as unknown as typeof d1, {
        relativeTo: d1,
      }),
    ).toThrow();
    expect(() =>
      formatRelative(d1, {
        relativeTo: d2,
        unit: "quarter" as unknown as "day",
      }),
    ).toThrow();
  });
});
