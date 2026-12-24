import { describe, expect, it } from "vitest";
import * as v from "valibot";
import { type } from "arktype";
import { chronera } from "../../src/chronera.js";
import { localDate } from "../../src/core/local-date.js";
import { instantFromEpochMilliseconds } from "../../src/core/instant.js";
import {
  chroneraBusinessDay,
  chroneraFuture,
  chroneraMax,
  chroneraMin,
  chroneraNotPublicHoliday,
  chroneraPast,
  chroneraWeekday,
  chroneraWeekend,
  toChronera as vToChronera,
  toInstant as vToInstant,
  toLocalDate as vToLocalDate,
  toZonedDateTime as vToZonedDateTime,
  vChronera,
  vInstant,
  vLocalDate,
  vZonedDateTime,
} from "../../src/valibot/index.js";
import {
  aChronera,
  aInstant,
  aLocalDate,
  aZonedDateTime,
  toChronera as aToChronera,
  toInstant as aToInstant,
  toLocalDate as aToLocalDate,
} from "../../src/arktype/index.js";
import {
  chroneraDateConfig,
  chroneraInstantConfig,
  chroneraTimestampConfig,
  createChroneraDateColumn,
  createChroneraInstantColumn,
  createChroneraTimestampColumn,
  fromSqlDate,
  fromSqlTimestamp,
  toSqlDate,
  toSqlTimestamp,
} from "../../src/drizzle/index.js";
import { thai } from "../../src/thai/index.js";
import {
  advanceSystemTimeBy,
  getSystemTime,
  isSystemTimeMocked,
  mockBusinessDay,
  mockDateRange,
  mockHoliday,
  restoreSystemTime,
  setSystemTime,
  withMockTime,
} from "../../src/testing/index.js";
import {
  standardChronera,
  standardInstant,
  standardLocalDate,
  standardZonedDateTime,
} from "../../src/standard/index.js";
import {
  zChronera,
  zInstant,
  zLocalDate,
  zZonedDateTime,
} from "../../src/zod/index.js";

describe("Full Adapter & Subpath Coverage (Valibot, ArkType, Drizzle, Thai)", () => {
  it("covers Valibot v1.6 pipes, transforms, actions, and primitive schemas", () => {
    const pipeSchema = v.pipe(
      v.unknown(),
      vToChronera("bad date"),
      chroneraMin("2026-01-01"),
      chroneraMax("2026-12-31"),
      chroneraBusinessDay("TH"),
      chroneraNotPublicHoliday("TH"),
      chroneraWeekday(),
    );
    expect(v.safeParse(pipeSchema, "2026-10-29").success).toBe(true);
    expect(v.safeParse(pipeSchema, chronera("2026-10-29")).success).toBe(true);
    expect(v.safeParse(pipeSchema, null).success).toBe(false);
    expect(v.safeParse(pipeSchema, "not-a-date").success).toBe(false);
    expect(v.safeParse(pipeSchema, "2026-04-13").success).toBe(false);

    const weekendPipe = v.pipe(v.unknown(), vToChronera(), chroneraWeekend());
    expect(v.safeParse(weekendPipe, "2026-10-24").success).toBe(true);
    expect(v.safeParse(weekendPipe, "2026-10-26").success).toBe(false);

    const boolBizPipe = v.pipe(
      v.unknown(),
      vToChronera(),
      chroneraBusinessDay(true),
    );
    expect(v.safeParse(boolBizPipe, "2026-10-26").success).toBe(true);

    withMockTime("2026-06-15T12:00:00Z", () => {
      const futurePipe = v.pipe(v.unknown(), vToChronera(), chroneraFuture());
      const pastPipe = v.pipe(v.unknown(), vToChronera(), chroneraPast());
      expect(v.safeParse(futurePipe, "2026-06-20T00:00:00Z").success).toBe(
        true,
      );
      expect(v.safeParse(futurePipe, "2026-06-01T00:00:00Z").success).toBe(
        false,
      );
      expect(v.safeParse(pastPipe, "2026-06-01T00:00:00Z").success).toBe(true);
      expect(v.safeParse(pastPipe, "2026-06-20T00:00:00Z").success).toBe(false);
    });

    const ldPipe = v.pipe(v.unknown(), vToChronera(), vToLocalDate());
    expect(v.parse(ldPipe, "2026-10-29")).toEqual(localDate(2026, 10, 29));

    const instPipe = v.pipe(v.unknown(), vToChronera(), vToInstant());
    expect(v.parse(instPipe, "2026-10-29T00:00:00Z").epochMilliseconds).toBe(
      Date.parse("2026-10-29T00:00:00Z"),
    );

    const zdtPipe = v.pipe(
      v.unknown(),
      vToChronera(),
      vToZonedDateTime("Asia/Bangkok"),
    );
    expect(v.parse(zdtPipe, "2026-10-29T00:00:00Z").timeZone).toBe(
      "Asia/Bangkok",
    );

    // vChronera / vLocalDate / vInstant / vZonedDateTime edge paths
    const cSchema = vChronera({
      min: "2026-01-01",
      max: "2026-12-31",
      businessDay: "TH",
    });
    expect(v.safeParse(cSchema, chronera("2026-10-29")).success).toBe(true);
    expect(v.safeParse(cSchema, null).success).toBe(false);
    expect(v.safeParse(cSchema, "bad").success).toBe(false);
    expect(v.safeParse(cSchema, "2026-04-13").success).toBe(false);

    const ldSchema = vLocalDate({ min: "2026-01-01" });
    expect(v.safeParse(ldSchema, "2026-10-29").success).toBe(true);
    expect(v.safeParse(ldSchema, undefined).success).toBe(false);
    expect(v.safeParse(ldSchema, "bad").success).toBe(false);
    expect(v.safeParse(ldSchema, "2025-01-01").success).toBe(false);

    expect(v.parse(vInstant(), "2026-10-29T00:00:00Z").kind).toBe("instant");
    expect(
      v.parse(vZonedDateTime("Asia/Bangkok"), "2026-10-29T00:00:00Z").timeZone,
    ).toBe("Asia/Bangkok");
  });

  it("covers ArkType schemas, constraints, and standalone pipe transforms", () => {
    const schemaC = aChronera({
      min: "2026-01-01",
      max: "2026-12-31",
      businessDay: true,
      weekday: true,
    });
    expect(schemaC("2026-10-29")).toBeInstanceOf(
      chronera("2026-10-29").constructor,
    );
    expect(schemaC(chronera("2026-10-29"))).toBeInstanceOf(
      chronera("2026-10-29").constructor,
    );
    expect(schemaC(null) instanceof type.errors).toBe(true);
    expect(schemaC("2026-04-13") instanceof type.errors).toBe(true);

    const schemaWeekend = aLocalDate({ weekend: true });
    expect(schemaWeekend("2026-10-24")).toEqual(localDate(2026, 10, 24));
    expect(schemaWeekend("2026-10-26") instanceof type.errors).toBe(true);
    expect(schemaWeekend(undefined) instanceof type.errors).toBe(true);

    withMockTime("2026-06-15T12:00:00Z", () => {
      const fut = aInstant({ future: true, businessDay: "TH-BOT" });
      const pst = aZonedDateTime({ past: true });
      expect(fut("2026-06-16T00:00:00Z")).toHaveProperty("kind", "instant");
      expect(pst("2026-06-10T00:00:00Z")).toHaveProperty(
        "kind",
        "zoned-date-time",
      );
    });

    const pipeC = type("unknown").pipe(aToChronera);
    const pipeLd = type("unknown").pipe(aToLocalDate);
    const pipeInst = type("unknown").pipe(aToInstant);

    expect(pipeC(chronera("2026-10-29")).toString()).toBe("2026-10-29");
    expect(pipeC("2026-10-29").toString()).toBe("2026-10-29");
    expect(pipeC("bad") instanceof type.errors).toBe(true);

    expect(pipeLd("2026-10-29")).toEqual(localDate(2026, 10, 29));
    expect(pipeLd(null) instanceof type.errors).toBe(true);

    expect(pipeInst("2026-10-29T00:00:00Z")).toHaveProperty("kind", "instant");
    expect(pipeInst("bad") instanceof type.errors).toBe(true);
  });

  it("covers Drizzle SQL serializers, configs, and customType factories", () => {
    const jsDate = new Date(2026, 9, 29);
    expect(toSqlDate(jsDate)).toBe("2026-10-29");
    expect(toSqlDate(localDate(2026, 10, 29))).toBe("2026-10-29");
    expect(toSqlDate(chronera("2026-10-29"))).toBe("2026-10-29");
    expect(toSqlDate("2026-10-29T00:00:00Z")).toBe("2026-10-29");
    expect(fromSqlDate(" 2026-10-29 ").toString()).toBe("2026-10-29");

    const epoch = Date.parse("2026-10-29T12:00:00.000Z");
    expect(toSqlTimestamp(epoch)).toBe("2026-10-29T12:00:00.000Z");
    expect(toSqlTimestamp(new Date(epoch))).toBe("2026-10-29T12:00:00.000Z");
    expect(toSqlTimestamp(instantFromEpochMilliseconds(epoch))).toBe(
      "2026-10-29T12:00:00.000Z",
    );
    expect(fromSqlTimestamp("2026-10-29T12:00:00.000Z").toISOString()).toBe(
      "2026-10-29T12:00:00.000Z",
    );

    expect(chroneraDateConfig.dataType()).toBe("date");
    expect(chroneraDateConfig.toDriver("2026-10-29")).toBe("2026-10-29");
    expect(chroneraDateConfig.fromDriver("2026-10-29").toString()).toBe(
      "2026-10-29",
    );

    expect(chroneraTimestampConfig.dataType()).toBe("timestamp with time zone");
    expect(chroneraTimestampConfig.toDriver(epoch)).toBe(
      "2026-10-29T12:00:00.000Z",
    );
    expect(
      chroneraTimestampConfig
        .fromDriver("2026-10-29T12:00:00.000Z")
        .toISOString(),
    ).toBe("2026-10-29T12:00:00.000Z");

    expect(chroneraInstantConfig.dataType()).toBe("timestamp with time zone");
    expect(chroneraInstantConfig.toDriver(epoch)).toBe(
      "2026-10-29T12:00:00.000Z",
    );
    expect(
      chroneraInstantConfig.fromDriver("2026-10-29T12:00:00.000Z")
        .epochMilliseconds,
    ).toBe(epoch);

    const mockCustomType = (cfg: unknown) => cfg;
    expect(createChroneraDateColumn(mockCustomType)).toBe(chroneraDateConfig);
    expect(createChroneraTimestampColumn(mockCustomType)).toBe(
      chroneraTimestampConfig,
    );
    expect(createChroneraInstantColumn(mockCustomType)).toBe(
      chroneraInstantConfig,
    );
  });

  it("covers Thai subpath bank arithmetic, custom holidays, and formatters", () => {
    expect(thai.addBankBusinessDays("2026-05-08", 2)).toEqual(
      localDate(2026, 5, 12),
    );
    expect(thai.diffInBankBusinessDays("2026-05-12", "2026-05-08")).toBe(2);

    thai.registerHolidays(["2026-11-11"]);
    thai.excludeHolidays(["2026-11-11"]);
    thai.clearHolidays();

    expect(
      thai.formatOfficial("2026-10-29", {
        thaiDigits: true,
        withWeekday: true,
      }),
    ).toContain("๒๕๖๙");
    expect(thai.formatOfficial("2026-10-29")).toContain("2569");
    expect(thai.formatShortDate("2026-10-29", { thaiDigits: true })).toContain(
      "๒๕๖๙",
    );
    expect(thai.formatShortDate("2026-10-29")).toContain("2569");
    expect(thai.formatSlashDate("2026-10-29", { thaiDigits: true })).toContain(
      "๒๕๖๙",
    );
    expect(thai.formatSlashDate("2026-10-29")).toContain("2569");
  });

  it("covers Standard Schema v1 (~standard) factories, pass-through, and error branches", () => {
    const sC = standardChronera({
      min: "2026-01-01",
      businessDay: "TH",
      invalidMessage: "custom invalid",
    });
    expect(sC["~standard"].version).toBe(1);
    expect(sC["~standard"].vendor).toBe("chronera");

    const okStr = sC["~standard"].validate("2026-10-29");
    expect("value" in okStr && okStr.value.toString()).toBe("2026-10-29");

    const inst = chronera("2026-10-29");
    const okInst = sC["~standard"].validate(inst);
    expect("value" in okInst && okInst.value).toBe(inst);

    const nullRes = sC["~standard"].validate(null);
    expect("issues" in nullRes && nullRes.issues?.[0]?.message).toBe(
      "custom invalid",
    );

    const badRes = sC["~standard"].validate("not-a-date");
    expect("issues" in badRes && badRes.issues?.[0]?.message).toBe(
      "custom invalid",
    );

    const holidayRes = sC["~standard"].validate("2026-04-13");
    expect("issues" in holidayRes && holidayRes.issues!.length).toBeGreaterThan(
      0,
    );

    const sLd = standardLocalDate();
    expect("issues" in sLd["~standard"].validate(undefined)).toBe(true);
    expect("issues" in sLd["~standard"].validate("bad-date")).toBe(true);
    const ldOk = sLd["~standard"].validate("2026-10-29");
    expect("value" in ldOk && ldOk.value).toEqual(localDate(2026, 10, 29));

    const sInst = standardInstant();
    const instOk = sInst["~standard"].validate("2026-10-29T00:00:00Z");
    expect("value" in instOk && instOk.value.kind).toBe("instant");

    const sZdtDefault = standardZonedDateTime();
    const zdtUtc = sZdtDefault["~standard"].validate("2026-10-29T00:00:00Z");
    expect("value" in zdtUtc && zdtUtc.value.timeZone).toBe("UTC");

    const sZdtBkk = standardZonedDateTime("Asia/Bangkok");
    const zdtBkk = sZdtBkk["~standard"].validate("2026-10-29T00:00:00Z");
    expect("value" in zdtBkk && zdtBkk.value.timeZone).toBe("Asia/Bangkok");
  });

  it("covers Testing subpath mock clock, async/sync/error withMockTime, and mock generators", async () => {
    expect(isSystemTimeMocked()).toBe(false);
    setSystemTime("2026-06-15T10:00:00Z");
    expect(isSystemTimeMocked()).toBe(true);
    expect(getSystemTime().toISOString()).toBe("2026-06-15T10:00:00.000Z");

    advanceSystemTimeBy(3_600_000);
    expect(getSystemTime().toISOString()).toBe("2026-06-15T11:00:00.000Z");

    restoreSystemTime();
    expect(isSystemTimeMocked()).toBe(false);

    const asyncVal = await withMockTime("2026-07-01T00:00:00Z", async () => {
      await Promise.resolve();
      return getSystemTime().toISOString();
    });
    expect(asyncVal).toBe("2026-07-01T00:00:00.000Z");
    expect(isSystemTimeMocked()).toBe(false);

    expect(() =>
      withMockTime("2026-07-02T00:00:00Z", () => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(isSystemTimeMocked()).toBe(false);

    const bizDefault = mockBusinessDay();
    expect(bizDefault.isBusinessDay("TH")).toBe(true);
    const bizSg = mockBusinessDay({ country: "SG", year: 2026, startMonth: 2 });
    expect(bizSg.isBusinessDay("SG")).toBe(true);

    const holDefault = mockHoliday();
    expect(holDefault.country).toBe("TH");
    expect(holDefault.date.isPublicHoliday("TH")).toBe(true);
    const holKr = mockHoliday({ country: "KR", year: 2026 });
    expect(holKr.country).toBe("KR");
    expect(holKr.date.isPublicHoliday("KR")).toBe(true);

    const rangeDefault = mockDateRange();
    expect(rangeDefault).toHaveLength(7);
    expect(rangeDefault[0]!.toString()).toBe("2026-10-01");

    const rangeCustom = mockDateRange({
      start: "2026-01-01",
      count: 3,
      stepDays: 2,
    });
    expect(rangeCustom.map((d) => d.toString())).toEqual([
      "2026-01-01",
      "2026-01-03",
      "2026-01-05",
    ]);
  });

  it("covers Zod v3/v4 schemas across all 4 factories, pass-through, and custom/default errors", () => {
    const zc = zChronera({
      min: "2026-01-01",
      businessDay: "TH",
      invalidMessage: "bad zod date",
    });
    expect(zc.safeParse("2026-10-29").success).toBe(true);
    expect(zc.safeParse(chronera("2026-10-29")).success).toBe(true);

    const zcNull = zc.safeParse(null);
    expect(zcNull.success).toBe(false);
    const zcBad = zc.safeParse("not-a-date");
    expect(zcBad.success).toBe(false);
    const zcHol = zc.safeParse("2026-04-13");
    expect(zcHol.success).toBe(false);

    const zcDefault = zChronera();
    expect(zcDefault.safeParse(undefined).success).toBe(false);
    expect(zcDefault.safeParse("not-a-date").success).toBe(false);

    const zld = zLocalDate({ min: "2026-06-01" });
    expect(zld.parse("2026-10-29")).toEqual(localDate(2026, 10, 29));
    expect(zld.safeParse(null).success).toBe(false);
    expect(zld.safeParse("not-a-date").success).toBe(false);
    expect(zld.safeParse("2026-01-01").success).toBe(false);

    const zldCustom = zLocalDate({ invalidMessage: "bad ld" });
    expect(zldCustom.safeParse("not-a-date").success).toBe(false);

    const zi = zInstant();
    expect(zi.parse("2026-10-29T00:00:00Z").kind).toBe("instant");

    const zzUtc = zZonedDateTime();
    expect(zzUtc.parse("2026-10-29T00:00:00Z").timeZone).toBe("UTC");

    const zzBkk = zZonedDateTime("Asia/Bangkok");
    expect(zzBkk.parse("2026-10-29T00:00:00Z").timeZone).toBe("Asia/Bangkok");
  });
});
