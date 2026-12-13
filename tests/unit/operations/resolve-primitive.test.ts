import { describe, it, expect } from "vitest";
import {
  resolvePrimitiveInput,
  primitiveToLocalDate,
  primitiveToInstant,
  primitiveToZonedDateTime,
  formatPrimitiveIsoDate,
  formatPrimitiveIsoTimestamp,
  formatPrimitiveIxdtf,
} from "../../../src/operations/resolve-primitive.js";
import { localDate } from "../../../src/core/local-date.js";
import { localTime } from "../../../src/core/local-time.js";
import { localDateTime } from "../../../src/core/local-date-time.js";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { calendarDate } from "../../../src/core/calendar-date.js";
import { zonedDateTime } from "../../../src/core/zoned-date-time.js";

describe("resolvePrimitiveInput & primitive conversion helpers", () => {
  it("resolves all primitive, domain, Temporal, and duck-typed inputs", () => {
    const ld = localDate(2026, 10, 29);
    const lt = localTime(14, 30, 0, 0);
    const ldt = localDateTime(ld, lt);
    const inst = instantFromEpochMilliseconds(Date.UTC(2026, 9, 29, 14, 30));
    const cd = calendarDate({
      calendar: "buddhist",
      year: 2569,
      monthCode: "M10",
      month: 10,
      day: 29,
    });
    const zdt = zonedDateTime(inst, "Asia/Bangkok", "buddhist");

    expect(resolvePrimitiveInput(ld)).toBe(ld);
    expect(resolvePrimitiveInput({ toLocalDate: () => ld, value: ld })).toBe(
      ld,
    );
    expect(resolvePrimitiveInput({ toLocalDate: () => ld })).toEqual(ld);
    expect(
      resolvePrimitiveInput("2026-10-29T07:00:00+07:00[Asia/Bangkok]").kind,
    ).toBe("zoned-date-time");
    expect(resolvePrimitiveInput("2026-10-29T07:00:00Z").kind).toBe("instant");
    expect(resolvePrimitiveInput("2026-10-29").kind).toBe("local-date");

    // Temporal-like objects (PlainDate, PlainDateTime, PlainTime, ZonedDateTime, Instant with ns/ms)
    expect(
      resolvePrimitiveInput({
        epochNanoseconds: BigInt(Date.UTC(2026, 9, 29)) * 1_000_000n,
        timeZoneId: "Asia/Bangkok",
        calendarId: "iso8601",
      }).kind,
    ).toBe("zoned-date-time");
    expect(
      resolvePrimitiveInput({
        epochNanoseconds: BigInt(Date.UTC(2026, 9, 29)) * 1_000_000n,
      }).kind,
    ).toBe("instant");
    expect(
      resolvePrimitiveInput({
        year: 2569,
        month: 10,
        day: 29,
        calendarId: "buddhist",
        toString: () => "2026-10-29[u-ca=buddhist]",
      }),
    ).toEqual(ld);
    expect(
      resolvePrimitiveInput({ year: 2026, month: 10, day: 29, hour: 8 }).kind,
    ).toBe("local-date-time");
    expect(resolvePrimitiveInput({ hour: 8, minute: 45 }).kind).toBe(
      "local-time",
    );

    // Duck-typed Moment / Dayjs / throwing valueOf fallback
    expect(resolvePrimitiveInput({ toDate: () => new Date(0) }).kind).toBe(
      "instant",
    );
    expect(
      resolvePrimitiveInput({ toISOString: () => "2026-10-29" }).kind,
    ).toBe("local-date");
    expect(resolvePrimitiveInput({ valueOf: () => new Date(0) }).kind).toBe(
      "instant",
    );
    expect(() =>
      resolvePrimitiveInput({
        valueOf: () => {
          throw new TypeError("Temporal disallowed");
        },
      }),
    ).toThrow();
    expect(() => resolvePrimitiveInput(Symbol("invalid"))).toThrow();

    // primitiveToLocalDate, primitiveToInstant, primitiveToZonedDateTime, formatting helpers
    expect(primitiveToLocalDate(ld)).toEqual(ld);
    expect(primitiveToLocalDate(ldt)).toEqual(ld);
    expect(primitiveToLocalDate(inst)).toEqual(ld);
    expect(primitiveToLocalDate(zdt)).toEqual(ld);
    expect(primitiveToLocalDate(cd)).toEqual(ld);
    expect(primitiveToLocalDate(lt).kind).toBe("local-date");

    expect(primitiveToInstant(inst)).toBe(inst);
    expect(primitiveToInstant(zdt)).toBe(inst);
    expect(primitiveToInstant(ld).kind).toBe("instant");
    expect(primitiveToInstant(cd).kind).toBe("instant");
    expect(primitiveToInstant(ldt).epochMilliseconds).toBe(
      inst.epochMilliseconds,
    );
    expect(primitiveToInstant(lt).kind).toBe("instant");

    expect(primitiveToZonedDateTime(zdt, "UTC", "gregory").timeZone).toBe(
      "UTC",
    );
    expect(primitiveToZonedDateTime(ld).timeZone).toBe("UTC");
    expect(formatPrimitiveIsoDate(ld)).toBe("2026-10-29");
    expect(formatPrimitiveIsoTimestamp(inst)).toContain("2026-10-29");
    expect(formatPrimitiveIxdtf(zdt)).toContain("[Asia/Bangkok]");
  });
});
