import { describe, expect, it } from "vitest";
import { chronera } from "../../../src/chronera.js";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { localDate } from "../../../src/core/local-date.js";
import {
  createChroneraPrismaExtension,
  formatPrismaSqlDate,
  formatPrismaSqlTimestamp,
  fromPrismaDate,
  fromPrismaDateTime,
  toPrismaChronera,
  toPrismaDate,
  toPrismaDateTime,
} from "../../../src/prisma/index.js";

describe("Prisma Adapter & Zero-Drift Serializers", () => {
  it("serializes and deserializes Prisma @db.Date at strict UTC midnight", () => {
    const ld = localDate(2026, 10, 29);
    const dbDate = toPrismaDate(ld);
    expect(dbDate.getUTCFullYear()).toBe(2026);
    expect(dbDate.getUTCMonth()).toBe(9);
    expect(dbDate.getUTCDate()).toBe(29);
    expect(dbDate.getUTCHours()).toBe(0);
    expect(dbDate.getUTCMinutes()).toBe(0);

    expect(fromPrismaDate(dbDate)).toEqual(ld);
    expect(fromPrismaDate("2026-10-29")).toEqual(ld);
    expect(toPrismaDate(chronera("2026-10-29")).toISOString()).toBe(
      "2026-10-29T00:00:00.000Z",
    );
  });

  it("serializes and deserializes Prisma DateTime / Instant and raw SQL helpers", () => {
    const iso = "2026-10-29T14:30:00.000Z";
    const inst = instantFromEpochMilliseconds(Date.parse(iso));
    const jsDate = toPrismaDateTime(inst);
    expect(jsDate).toBeInstanceOf(Date);
    expect(jsDate.toISOString()).toBe(iso);

    expect(fromPrismaDateTime(jsDate).epochMilliseconds).toBe(
      inst.epochMilliseconds,
    );
    expect(fromPrismaDateTime(iso).epochMilliseconds).toBe(
      inst.epochMilliseconds,
    );
    expect(fromPrismaDateTime(inst.epochMilliseconds).epochMilliseconds).toBe(
      inst.epochMilliseconds,
    );

    const wrapped = toPrismaChronera(jsDate);
    expect(wrapped.format("YYYY-MM-DD")).toBe("2026-10-29");

    expect(formatPrismaSqlDate("2026-10-29")).toBe("2026-10-29");
    expect(formatPrismaSqlTimestamp(inst)).toBe(iso);
  });

  it("createChroneraPrismaExtension exposes typed helpers with default and custom names", () => {
    const extDefault = createChroneraPrismaExtension();
    expect(extDefault.name).toBe("chronera-dates");
    expect(extDefault.client.$toLocalDate("2026-01-15")).toEqual(
      localDate(2026, 1, 15),
    );
    expect(extDefault.client.$toPrismaDate("2026-01-15").toISOString()).toBe(
      "2026-01-15T00:00:00.000Z",
    );
    expect(
      extDefault.client.$toInstant("2026-01-15T00:00:00.000Z")
        .epochMilliseconds,
    ).toBe(Date.parse("2026-01-15T00:00:00.000Z"));
    expect(
      extDefault.client.$toChronera("2026-01-15").format("YYYY-MM-DD"),
    ).toBe("2026-01-15");

    const extCustom = createChroneraPrismaExtension({ name: "intech-prisma" });
    expect(extCustom.name).toBe("intech-prisma");
  });
});
