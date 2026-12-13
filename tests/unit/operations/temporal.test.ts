import { describe, it, expect } from "vitest";
import {
  chronera,
  localDate,
  localTime,
  localDateTime,
  calendarDate,
  instantFromEpochMilliseconds,
  zonedDateTime,
  temporal,
  fromTemporal,
  isTemporalSupported,
  isTemporalObject,
  toTemporalPlainDate,
  toTemporalPlainTime,
  toTemporalPlainDateTime,
  toTemporalInstant,
  toTemporalZonedDateTime,
  toTemporalDuration,
  fromTemporalPlainDate,
  fromTemporalPlainTime,
  fromTemporalPlainDateTime,
  fromTemporalInstant,
  fromTemporalZonedDateTime,
  fromTemporalDuration,
  type Instant,
  type LocalDate,
  type LocalTime,
  type TemporalNamespaceLike,
} from "../../../src/index.js";

describe("TC39 Temporal Interop Bridge", () => {
  describe("PlainDate conversions", () => {
    it("converts LocalDate, CalendarDate, Chronera, Date, and ISO string to TemporalPlainDateLike", () => {
      const ld = localDate(2026, 10, 29);
      const pd = toTemporalPlainDate(ld, { useNative: false });
      expect(pd.year).toBe(2026);
      expect(pd.month).toBe(10);
      expect(pd.day).toBe(29);
      expect(pd.monthCode).toBe("M10");
      expect(pd.calendarId).toBe("iso8601");
      expect(pd.isoYear).toBe(2026);
      expect(pd.isoMonth).toBe(10);
      expect(pd.isoDay).toBe(29);
      expect(pd.toString()).toBe("2026-10-29");
      expect(pd.toJSON()).toBe("2026-10-29");
      expect(isTemporalObject(pd)).toBe(true);
      expect(() => pd.valueOf()).toThrow(TypeError);

      // Roundtrip back to LocalDate
      const roundtrip = fromTemporalPlainDate(pd);
      expect(roundtrip).toEqual(ld);
    });

    it("preserves non-Gregorian calendar annotation on CalendarDate", () => {
      const cd = calendarDate({
        calendar: "buddhist",
        year: 2569,
        monthCode: "M10",
        month: 10,
        day: 29,
      });
      const pd = toTemporalPlainDate(cd, { useNative: false });
      expect(pd.calendarId).toBe("buddhist");
      expect(pd.toString()).toBe("2026-10-29[u-ca=buddhist]");

      const roundtrip = fromTemporalPlainDate(pd.toString());
      expect(roundtrip).toEqual(localDate(2026, 10, 29));
    });

    it("converts Chronera fluent instance via .toTemporalPlainDate()", () => {
      const c = chronera("2026-10-29");
      const pd = c.toTemporalPlainDate({ useNative: false });
      expect(pd.toString()).toBe("2026-10-29");
    });
  });

  describe("PlainTime conversions", () => {
    it("converts LocalTime and ISO time string to TemporalPlainTimeLike", () => {
      const lt = localTime(14, 30, 45, 250);
      const pt = toTemporalPlainTime(lt, { useNative: false });
      expect(pt.hour).toBe(14);
      expect(pt.minute).toBe(30);
      expect(pt.second).toBe(45);
      expect(pt.millisecond).toBe(250);
      expect(pt.microsecond).toBe(0);
      expect(pt.nanosecond).toBe(0);
      expect(pt.toString()).toBe("14:30:45.25");
      expect(isTemporalObject(pt)).toBe(true);

      const roundtrip = fromTemporalPlainTime(pt);
      expect(roundtrip).toEqual(lt);

      const fromStr = fromTemporalPlainTime("09:05:00");
      expect(fromStr).toEqual(localTime(9, 5, 0, 0));
    });
  });

  describe("PlainDateTime conversions", () => {
    it("converts LocalDateTime and ISO string to TemporalPlainDateTimeLike", () => {
      const ldt = localDateTime(
        localDate(2026, 10, 29),
        localTime(8, 15, 30, 0),
      );
      const pdt = toTemporalPlainDateTime(ldt, { useNative: false });
      expect(pdt.year).toBe(2026);
      expect(pdt.month).toBe(10);
      expect(pdt.day).toBe(29);
      expect(pdt.hour).toBe(8);
      expect(pdt.minute).toBe(15);
      expect(pdt.second).toBe(30);
      expect(pdt.toString()).toBe("2026-10-29T08:15:30");
      expect(isTemporalObject(pdt)).toBe(true);

      const roundtrip = fromTemporalPlainDateTime(pdt);
      expect(roundtrip).toEqual(ldt);

      const fromStr = fromTemporalPlainDateTime("2026-10-29T08:15:30");
      expect(fromStr).toEqual(ldt);
    });
  });

  describe("Instant conversions", () => {
    it("converts Instant, Date, and epochNanoseconds to TemporalInstantLike", () => {
      const ms = Date.UTC(2026, 9, 29, 7, 15, 0);
      const inst = instantFromEpochMilliseconds(ms);
      const ti = toTemporalInstant(inst, { useNative: false });

      expect(ti.epochMilliseconds).toBe(ms);
      expect(ti.epochNanoseconds).toBe(BigInt(ms) * 1_000_000n);
      expect(ti.toString()).toBe("2026-10-29T07:15:00.000Z");
      expect(isTemporalObject(ti)).toBe(true);

      const roundtrip = fromTemporalInstant(ti);
      expect(roundtrip).toEqual(inst);

      // Also test conversion from epochNanoseconds only
      const fromNs = fromTemporalInstant({
        epochNanoseconds: BigInt(ms) * 1_000_000n,
      });
      expect(fromNs).toEqual(inst);
    });
  });

  describe("ZonedDateTime conversions", () => {
    it("converts ZonedDateTime and RFC 9557 IXDTF string to TemporalZonedDateTimeLike", () => {
      const ms = Date.UTC(2026, 9, 29, 0, 15, 0); // 07:15 in Asia/Bangkok (+07:00)
      const zdt = zonedDateTime(
        instantFromEpochMilliseconds(ms),
        "Asia/Bangkok",
        "buddhist",
      );
      const tzdt = toTemporalZonedDateTime(zdt, undefined, undefined, {
        useNative: false,
      });

      expect(tzdt.timeZoneId).toBe("Asia/Bangkok");
      expect(tzdt.calendarId).toBe("buddhist");
      expect(tzdt.year).toBe(2026);
      expect(tzdt.month).toBe(10);
      expect(tzdt.day).toBe(29);
      expect(tzdt.hour).toBe(7);
      expect(tzdt.minute).toBe(15);
      expect(tzdt.offset).toBe("+07:00");
      expect(tzdt.offsetNanoseconds).toBe(7 * 3600 * 1_000_000_000);
      expect(tzdt.toString()).toBe(
        "2026-10-29T07:15:00+07:00[Asia/Bangkok][u-ca=buddhist]",
      );
      expect(isTemporalObject(tzdt)).toBe(true);

      const roundtrip = fromTemporalZonedDateTime(tzdt);
      expect(roundtrip).toEqual(zdt);
    });
  });

  describe("Duration conversions", () => {
    it("converts Duration and ISO 8601 duration strings to TemporalDurationLike", () => {
      const td = toTemporalDuration(
        { years: 1, months: 2, days: 3, hours: 4, minutes: 30 },
        { useNative: false },
      );
      expect(td.years).toBe(1);
      expect(td.months).toBe(2);
      expect(td.days).toBe(3);
      expect(td.hours).toBe(4);
      expect(td.minutes).toBe(30);
      expect(td.sign).toBe(1);
      expect(td.blank).toBe(false);
      expect(td.toString()).toBe("P1Y2M3DT4H30M");
      expect(isTemporalObject(td)).toBe(true);

      const roundtrip = fromTemporalDuration(td);
      expect(roundtrip).toEqual({
        years: 1,
        months: 2,
        days: 3,
        hours: 4,
        minutes: 30,
      });

      const zeroDur = toTemporalDuration({}, { useNative: false });
      expect(zeroDur.sign).toBe(0);
      expect(zeroDur.blank).toBe(true);
    });

    it("rejects mixed-sign durations per TC39 Temporal spec", () => {
      expect(() =>
        toTemporalDuration({ days: 5, hours: -2 }, { useNative: false }),
      ).toThrow();
    });
  });

  describe("Fluent Chronera & temporal namespace integration", () => {
    it("accepts Temporal*Like objects directly in chronera() and fromTemporal() without calling .valueOf()", () => {
      const pd = temporal.toPlainDate("2026-10-29", { useNative: false });
      const c1 = chronera(pd);
      expect(c1.toLocalDate()).toEqual(localDate(2026, 10, 29));

      const tzdt = temporal.toZonedDateTime(
        "2026-10-29T07:15:00+07:00[Asia/Bangkok]",
        undefined,
        undefined,
        { useNative: false },
      );
      const c2 = fromTemporal(tzdt);
      expect(c2.kind).toBe("zoned-date-time");
      expect(c2.toZonedDateTime().timeZone).toBe("Asia/Bangkok");
    });

    it("delegates to a provided custom/native Temporal namespace when passed in options", () => {
      let calledPlainDateFrom = false;
      const mockTemporal: TemporalNamespaceLike = {
        PlainDate: {
          from(item: unknown) {
            calledPlainDateFrom = true;
            return toTemporalPlainDate(String(item), { useNative: false });
          },
        },
        Instant: {
          fromEpochMilliseconds(ms: number) {
            return toTemporalInstant(ms, { useNative: false });
          },
          from(item: unknown) {
            return toTemporalInstant(String(item), { useNative: false });
          },
        },
        ZonedDateTime: {
          from(item: unknown) {
            return toTemporalZonedDateTime(String(item), undefined, undefined, {
              useNative: false,
            });
          },
        },
      };

      expect(isTemporalSupported(mockTemporal)).toBe(true);
      const res = toTemporalPlainDate("2026-10-29", { temporal: mockTemporal });
      expect(calledPlainDateFrom).toBe(true);
      expect(res.toString()).toBe("2026-10-29");

      expect(isTemporalSupported({})).toBe(false);
    });

    it("covers all input coercion branches, validation errors, and native namespace delegation", () => {
      const ld = localDate(2026, 10, 29);
      const lt = localTime(9, 5, 0, 0);
      const ldt = localDateTime(ld, lt);
      const inst = instantFromEpochMilliseconds(Date.UTC(2026, 9, 29, 9, 5, 0));
      const zdt = zonedDateTime(inst, "Asia/Bangkok", "buddhist");
      const cal = calendarDate({
        calendar: "buddhist",
        year: 2569,
        monthCode: "M10",
        month: 10,
        day: 29,
      });

      // isTemporalObject guards
      expect(isTemporalObject(null)).toBe(false);
      expect(isTemporalObject(ld)).toBe(false);
      expect(
        isTemporalObject({ epochMilliseconds: 0, epochNanoseconds: 0n }),
      ).toBe(true);
      expect(isTemporalObject({ sign: 0, blank: true })).toBe(true);
      expect(
        isTemporalObject({
          hour: 1,
          minute: 2,
          second: 3,
          microsecond: 0,
          nanosecond: 0,
        }),
      ).toBe(true);
      expect(
        isTemporalObject({
          year: 2026,
          month: 1,
          day: 1,
          calendarId: "iso8601",
        }),
      ).toBe(true);
      expect(isTemporalObject({})).toBe(false);

      // toTemporalPlainDate all types + error paths
      expect(toTemporalPlainDate(ldt, { useNative: false }).toString()).toBe(
        "2026-10-29",
      );
      expect(
        toTemporalPlainDate(zdt, { useNative: false }).toString(),
      ).toContain("u-ca=buddhist");
      expect(toTemporalPlainDate(inst, { useNative: false }).toString()).toBe(
        "2026-10-29",
      );
      expect(
        toTemporalPlainDate(new Date(inst.epochMilliseconds), {
          useNative: false,
        }).toString(),
      ).toBe("2026-10-29");
      expect(
        toTemporalPlainDate(inst.epochMilliseconds, {
          useNative: false,
        }).toString(),
      ).toBe("2026-10-29");
      expect(
        toTemporalPlainDate("2026-10-29T09:05:00Z", {
          useNative: false,
        }).toString(),
      ).toBe("2026-10-29");
      expect(
        toTemporalPlainDate("2026-10-29T07:00:00+07:00[Asia/Bangkok]", {
          useNative: false,
        }).toString(),
      ).toBe("2026-10-29");
      expect(() => toTemporalPlainDate(lt as unknown as LocalDate)).toThrow();
      expect(() => toTemporalPlainDate({} as unknown as LocalDate)).toThrow();
      expect(() => toTemporalPlainDate(true as unknown as LocalDate)).toThrow();

      // toTemporalPlainTime all types + error paths
      expect(toTemporalPlainTime(ldt, { useNative: false }).hour).toBe(9);
      expect(toTemporalPlainTime(zdt, { useNative: false }).hour).toBe(16);
      expect(toTemporalPlainTime(inst, { useNative: false }).hour).toBe(9);
      expect(
        toTemporalPlainTime(chronera(inst), { useNative: false }).hour,
      ).toBe(9);
      expect(
        toTemporalPlainTime(new Date(inst.epochMilliseconds), {
          useNative: false,
        }).hour,
      ).toBe(9);
      expect(
        toTemporalPlainTime(inst.epochMilliseconds, { useNative: false }).hour,
      ).toBe(9);
      expect(
        toTemporalPlainTime("2026-10-29T09:05:00+00:00[UTC]", {
          useNative: false,
        }).hour,
      ).toBe(9);
      expect(
        toTemporalPlainTime("2026-10-29T09:05:00Z", { useNative: false }).hour,
      ).toBe(9);
      expect(() => toTemporalPlainTime(ld as unknown as LocalTime)).toThrow();
      expect(() => toTemporalPlainTime({} as unknown as LocalTime)).toThrow();
      expect(() =>
        toTemporalPlainTime(false as unknown as LocalTime),
      ).toThrow();

      // toTemporalPlainDateTime all types + error paths
      expect(toTemporalPlainDateTime(ld, { useNative: false }).hour).toBe(0);
      expect(
        toTemporalPlainDateTime(zdt, { useNative: false }).toString(),
      ).toContain("u-ca=buddhist");
      expect(toTemporalPlainDateTime(inst, { useNative: false }).hour).toBe(9);
      expect(
        toTemporalPlainDateTime(cal, { useNative: false }).calendarId,
      ).toBe("buddhist");
      expect(
        toTemporalPlainDateTime("2026-10-29T11:22:33", { useNative: false })
          .hour,
      ).toBe(11);
      expect(
        toTemporalPlainDateTime("2026-10-29", { useNative: false }).hour,
      ).toBe(0);
      expect(() =>
        toTemporalPlainDateTime(lt as unknown as LocalDate),
      ).toThrow();

      // toTemporalInstant all types + error paths
      expect(
        toTemporalInstant(new Date(0), { useNative: false }).epochMilliseconds,
      ).toBe(0);
      expect(
        toTemporalInstant("2026-10-29T07:00:00+07:00[Asia/Bangkok]", {
          useNative: false,
        }).epochMilliseconds,
      ).toBe(Date.UTC(2026, 9, 29, 0, 0, 0));
      expect(
        toTemporalInstant(zdt, { useNative: false }).epochMilliseconds,
      ).toBe(inst.epochMilliseconds);
      expect(() => toTemporalInstant(ld as unknown as Instant)).toThrow();
      expect(() => toTemporalInstant({} as unknown as Instant)).toThrow();
      expect(() => toTemporalInstant(null as unknown as Instant)).toThrow();

      // toTemporalZonedDateTime from Instant & Date + fluent wrappers
      expect(
        toTemporalZonedDateTime(inst, undefined, undefined, {
          useNative: false,
        }).timeZoneId,
      ).toBe("UTC");
      expect(
        toTemporalZonedDateTime(chronera(zdt), undefined, undefined, {
          useNative: false,
        }).timeZoneId,
      ).toBe("Asia/Bangkok");
      expect(chronera(ldt).toTemporalPlainTime({ useNative: false }).hour).toBe(
        9,
      );
      expect(
        chronera(ldt).toTemporalPlainDateTime({ useNative: false }).hour,
      ).toBe(9);
      expect(
        chronera(inst).toTemporalInstant({ useNative: false })
          .epochMilliseconds,
      ).toBe(inst.epochMilliseconds);
      expect(
        chronera("2026-10-29").toTemporalZonedDateTime(
          "Asia/Bangkok",
          "gregory",
          { useNative: false },
        ).timeZoneId,
      ).toBe("Asia/Bangkok");

      // toTemporalDuration negative & string + error
      expect(toTemporalDuration("-P2D", { useNative: false }).sign).toBe(-1);
      expect(() => toTemporalDuration(null as unknown as string)).toThrow();

      // fromTemporal* extra edge cases & error branches
      expect(
        fromTemporalPlainDate({
          year: 2569,
          month: 10,
          day: 29,
          calendarId: "buddhist",
          toString: () => "2026-10-29[u-ca=buddhist]",
        }),
      ).toEqual(ld);
      expect(() => fromTemporalPlainDate(123 as unknown as string)).toThrow();
      expect(fromTemporalPlainTime({ hour: 7, minute: 30 })).toEqual(
        localTime(7, 30, 0, 0),
      );
      expect(() => fromTemporalPlainTime(123 as unknown as string)).toThrow();
      expect(fromTemporalPlainDateTime("2026-10-29T08:15:00")).toEqual(
        localDateTime(ld, localTime(8, 15, 0, 0)),
      );
      expect(() =>
        fromTemporalPlainDateTime(123 as unknown as string),
      ).toThrow();
      expect(
        fromTemporalInstant("2026-10-29T07:00:00+07:00[Asia/Bangkok]")
          .epochMilliseconds,
      ).toBe(Date.UTC(2026, 9, 29, 0, 0, 0));
      expect(
        fromTemporalInstant("2026-10-29T00:00:00Z").epochMilliseconds,
      ).toBe(Date.UTC(2026, 9, 29, 0, 0, 0));
      expect(
        fromTemporalInstant({ epochNanoseconds: 1_000_000n }).epochMilliseconds,
      ).toBe(1);
      expect(() => fromTemporalInstant({} as unknown as string)).toThrow();
      expect(
        fromTemporalZonedDateTime({
          epochMilliseconds: 0,
          timeZoneId: "UTC",
          calendarId: "iso8601",
        }).calendar,
      ).toBe("gregory");
      expect(() =>
        fromTemporalZonedDateTime({} as unknown as string),
      ).toThrow();
      expect(fromTemporalDuration("P3D")).toEqual({ days: 3 });
      expect(() => fromTemporalDuration(123 as unknown as string)).toThrow();
    });
  });
});
