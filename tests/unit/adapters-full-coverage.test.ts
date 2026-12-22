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
import { withMockTime } from "../../src/testing/index.js";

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
});
