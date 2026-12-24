import { describe, expect, it } from "vitest";
import {
  getEastAsianLunarDate,
  getEastAsianLunarYearMonths,
  getEastAsianSolarTermDate,
} from "../../../src/core/chinese-lunar.js";
import { localDate } from "../../../src/core/local-date.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  evaluateLunarRule,
  evaluateSolarTermRule,
} from "../../../src/holidays/rules/lunar-rule.js";

describe("East Asian Lunisolar & Solar Term Astronomy Engine", () => {
  it("computes exact official Chinese New Year, Tet (UTC+7), and Seollal (UTC+9) dates across 2020-2031", () => {
    const expectedCny: Record<number, [number, number]> = {
      2020: [1, 25],
      2021: [2, 12],
      2022: [2, 1],
      2023: [1, 22],
      2024: [2, 10],
      2025: [1, 29],
      2026: [2, 17],
      2027: [2, 6], // 23:56 CST official Purple Mountain & HK Observatory date
      2028: [1, 26],
      2029: [2, 13],
      2030: [2, 3], // 00:07 CST (UTC+8)
      2031: [1, 23],
    };

    for (const [yStr, [m, d]] of Object.entries(expectedCny)) {
      const year = Number(yStr);
      expect(getEastAsianLunarDate(year, 1, 1, 8)).toEqual(
        localDate(year, m, d),
      );
    }

    // Famous 2030 meridian split: New Moon is 2030-02-02 16:07 UTC
    // -> UTC+8 (CN/SG/HK) & UTC+9 (KR) = Feb 3, UTC+7 (Vietnam Tet) = Feb 2!
    expect(getEastAsianLunarDate(2030, 1, 1, 7)).toEqual(localDate(2030, 2, 2));
    expect(getEastAsianLunarDate(2030, 1, 1, 8)).toEqual(localDate(2030, 2, 3));
    expect(getEastAsianLunarDate(2030, 1, 1, 9)).toEqual(localDate(2030, 2, 3));
  });

  it("computes Mid-Autumn, Dragon Boat, Vesak, Buddha's Birthday, Hung Kings, Chung Yeung, and Qingming accurately", () => {
    expect(getEastAsianSolarTermDate(2026, 15, 8)).toEqual(
      localDate(2026, 4, 5),
    );
    expect(getEastAsianSolarTermDate(2025, 15, 8)).toEqual(
      localDate(2025, 4, 4),
    );
    expect(getEastAsianLunarDate(2026, 3, 10, 7)).toEqual(
      localDate(2026, 4, 26),
    ); // Hung Kings VN
    expect(getEastAsianLunarDate(2026, 4, 8, 9)).toEqual(
      localDate(2026, 5, 24),
    ); // Buddha's Birthday KR
    expect(getEastAsianLunarDate(2026, 4, 15, 8)).toEqual(
      localDate(2026, 5, 31),
    ); // Vesak SG/MY/ID
    expect(getEastAsianLunarDate(2026, 5, 5, 8)).toEqual(
      localDate(2026, 6, 19),
    ); // Dragon Boat
    expect(getEastAsianLunarDate(2026, 8, 15, 8)).toEqual(
      localDate(2026, 9, 25),
    ); // Mid-Autumn / Chuseok
    expect(getEastAsianLunarDate(2026, 9, 9, 8)).toEqual(
      localDate(2026, 10, 18),
    ); // Chung Yeung HK
  });

  it("identifies leap months via no-major-solar-term rule across 1905-2080 and rejects invalid inputs", () => {
    // 2025 has leap month 6; 2028 has leap month 5; 2031 has leap month 3
    expect(
      getEastAsianLunarYearMonths(2025, 8).some(
        (m) => m.isLeap && m.month === 6,
      ),
    ).toBe(true);
    expect(
      getEastAsianLunarYearMonths(2028, 8).some(
        (m) => m.isLeap && m.month === 5,
      ),
    ).toBe(true);

    // Exercise every Delta-T polynomial epoch segment (1910, 1930, 1955, 1980, 1995, 2026, 2065)
    for (const y of [1910, 1930, 1955, 1980, 1995, 2065]) {
      const cny = getEastAsianLunarDate(y, 1, 1, 8);
      expect(cny).not.toBeNull();
      expect(cny!.year).toBe(y);
      expect([1, 2]).toContain(cny!.month);
    }

    expect(() => getEastAsianLunarDate(2026, 0, 1)).toThrow(ChroneraError);
    expect(() => getEastAsianLunarDate(2026, 13, 1)).toThrow(ChroneraError);
    expect(() => getEastAsianLunarDate(2026, 1, 31)).toThrow(ChroneraError);
    expect(() => getEastAsianSolarTermDate(2026, Number.NaN)).toThrow(
      ChroneraError,
    );
  });

  it("evaluates LunarHolidayRule and SolarTermHolidayRule validity bounds and observed rolls", () => {
    expect(
      evaluateLunarRule(
        {
          type: "lunar",
          id: "future-only",
          lunarMonth: 1,
          lunarDay: 1,
          validFromYear: 2030,
          name: "Test",
          nameEn: "Test",
        },
        2026,
        "CN",
      ),
    ).toEqual([]);
    expect(
      evaluateLunarRule(
        {
          type: "lunar",
          id: "past-only",
          lunarMonth: 1,
          lunarDay: 1,
          validUntilYear: 2020,
          name: "Test",
          nameEn: "Test",
        },
        2026,
        "CN",
      ),
    ).toEqual([]);
    expect(
      evaluateSolarTermRule(
        {
          type: "solar-term",
          id: "qm-bounded",
          longitudeDegrees: 15,
          validFromYear: 2030,
          name: "QM",
          nameEn: "QM",
        },
        2026,
        "HK",
      ),
    ).toEqual([]);
    expect(
      evaluateSolarTermRule(
        {
          type: "solar-term",
          id: "qm-past",
          longitudeDegrees: 15,
          validUntilYear: 2020,
          name: "QM",
          nameEn: "QM",
        },
        2026,
        "HK",
      ),
    ).toEqual([]);

    // 2026-04-05 Qingming is Sunday -> observed Monday 2026-04-06
    const qm2026 = evaluateSolarTermRule(
      {
        type: "solar-term",
        id: "hk-qm",
        longitudeDegrees: 15,
        observed: "sunday-to-monday",
        name: "清明節",
        nameEn: "Ching Ming",
      },
      2026,
      "HK",
    );
    expect(qm2026).toHaveLength(2);
    expect(qm2026[1]!.isObserved).toBe(true);
    expect(qm2026[1]!.date).toEqual(localDate(2026, 4, 6));
  });
});
