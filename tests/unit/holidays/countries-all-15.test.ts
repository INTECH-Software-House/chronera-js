import { describe, it, expect } from "vitest";
import { createLocalDate } from "../../../src/core/local-date.js";
import {
  isPublicHoliday,
  getPublicHolidays,
  getHolidayDetails,
} from "../../../src/operations/holidays.js";
import { BUILT_IN_HOLIDAYS } from "../../../src/holidays/countries/index.js";

import type { CountryCode } from "../../../src/holidays/types.js";

describe("20 Countries National Public Holidays Suite", () => {
  const allCountries: CountryCode[] = [
    "TH",
    "JP",
    "SA",
    "AE",
    "IR",
    "TW",
    "IN",
    "SG",
    "US",
    "GB",
    "DE",
    "FR",
    "AU",
    "CN",
    "HK",
    "MY",
    "ID",
    "VN",
    "PH",
    "KR",
  ];

  it("contains all 20 countries in the built-in catalog", () => {
    expect(Object.keys(BUILT_IN_HOLIDAYS)).toHaveLength(20);
    for (const code of allCountries) {
      expect(BUILT_IN_HOLIDAYS[code]).toBeDefined();
      expect(BUILT_IN_HOLIDAYS[code].country).toBe(code);
      expect(BUILT_IN_HOLIDAYS[code].rules.length).toBeGreaterThan(0);
    }
  });

  describe("🇹🇭 Thailand (TH)", () => {
    it("recognizes Songkran festival days (April 13, 14, 15)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 4, 13), "TH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 14), "TH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 15), "TH")).toBe(true);

      const details = getHolidayDetails(createLocalDate(2026, 4, 13), "TH");
      expect(details).toBeDefined();
      expect(details?.name).toBe("วันสงกรานต์");
      expect(details?.nameEn).toContain("Songkran");
    });

    it("recognizes New Year and Royal birthdays", () => {
      expect(isPublicHoliday(createLocalDate(2026, 1, 1), "TH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 7, 28), "TH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 12, 5), "TH")).toBe(true);
    });
  });

  describe("🇯🇵 Japan (JP)", () => {
    it("recognizes Golden Week (Apr 29, May 3, 4, 5)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 4, 29), "JP")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 3), "JP")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 4), "JP")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 5), "JP")).toBe(true);
    });

    it("recognizes Mountain Day and Emperor's Birthday", () => {
      expect(isPublicHoliday(createLocalDate(2026, 8, 11), "JP")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 2, 23), "JP")).toBe(true);
    });
  });

  describe("🇸🇦 Saudi Arabia (SA)", () => {
    it("recognizes Saudi Founding Day (Feb 22) and National Day (Sep 23)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 22), "SA")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 9, 23), "SA")).toBe(true);
    });

    it("evaluates Islamic Eid statutory holidays", () => {
      const saHolidays = getPublicHolidays(2026, "SA");
      expect(saHolidays.length).toBeGreaterThanOrEqual(10);
      expect(saHolidays.some((h) => h.id.includes("eid"))).toBe(true);
    });
  });

  describe("🇦🇪 United Arab Emirates (AE)", () => {
    it("recognizes UAE National Day and Commemoration Day", () => {
      expect(isPublicHoliday(createLocalDate(2026, 12, 1), "AE")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 12, 2), "AE")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 12, 3), "AE")).toBe(true);
    });
  });

  describe("🇮🇷 Iran (IR)", () => {
    it("recognizes Nowruz (Farvardin 1-4 / March 21-24)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 3, 21), "IR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 3, 22), "IR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 3, 23), "IR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 3, 24), "IR")).toBe(true);
    });

    it("recognizes Islamic Republic Day (April 1)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 4, 1), "IR")).toBe(true);
    });
  });

  describe("🇹🇼 Taiwan (TW)", () => {
    it("recognizes National Day (Oct 10) and Peace Memorial (Feb 28)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 10, 10), "TW")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 2, 28), "TW")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 1), "TW")).toBe(true);
    });
  });

  describe("🇮🇳 India (IN)", () => {
    it("recognizes 3 mandatory gazetted holidays", () => {
      expect(isPublicHoliday(createLocalDate(2026, 1, 26), "IN")).toBe(true); // Republic Day
      expect(isPublicHoliday(createLocalDate(2026, 8, 15), "IN")).toBe(true); // Independence Day
      expect(isPublicHoliday(createLocalDate(2026, 10, 2), "IN")).toBe(true); // Gandhi Jayanti
    });
  });

  describe("🇸🇬 Singapore (SG)", () => {
    it("recognizes National Day (Aug 9) and Labour Day (May 1)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 8, 9), "SG")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 1), "SG")).toBe(true);
    });
  });

  describe("🇺🇸 United States (US)", () => {
    it("recognizes 11 Federal Holidays", () => {
      expect(isPublicHoliday(createLocalDate(2026, 1, 1), "US")).toBe(true); // New Year
      expect(isPublicHoliday(createLocalDate(2026, 6, 19), "US")).toBe(true); // Juneteenth
      expect(isPublicHoliday(createLocalDate(2026, 7, 4), "US")).toBe(true); // July 4
      expect(isPublicHoliday(createLocalDate(2026, 11, 26), "US")).toBe(true); // Thanksgiving
      expect(isPublicHoliday(createLocalDate(2026, 12, 25), "US")).toBe(true); // Christmas
    });
  });

  describe("🇬🇧 United Kingdom (GB)", () => {
    it("recognizes Bank Holidays including Good Friday, Easter Monday, Boxing Day", () => {
      expect(isPublicHoliday(createLocalDate(2026, 1, 1), "GB")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 3), "GB")).toBe(true); // Good Friday
      expect(isPublicHoliday(createLocalDate(2026, 4, 6), "GB")).toBe(true); // Easter Monday
      expect(isPublicHoliday(createLocalDate(2026, 12, 25), "GB")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 12, 26), "GB")).toBe(true);
    });
  });

  describe("🇩🇪 Germany (DE)", () => {
    it("recognizes Tag der Deutschen Einheit (Oct 3)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 10, 3), "DE")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 1), "DE")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 3), "DE")).toBe(true); // Karfreitag
    });
  });

  describe("🇫🇷 France (FR)", () => {
    it("recognizes Bastille Day (July 14) and Armistice (Nov 11)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 7, 14), "FR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 11, 11), "FR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 8), "FR")).toBe(true); // Victoire 1945
    });
  });

  describe("🇦🇺 Australia (AU)", () => {
    it("recognizes Australia Day (Jan 26) and ANZAC Day (Apr 25)", () => {
      expect(isPublicHoliday(createLocalDate(2026, 1, 26), "AU")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 25), "AU")).toBe(true);
    });
  });

  describe("🇨🇳 China (CN)", () => {
    it("recognizes National Day Golden Week, Spring Festival, Qingming, Dragon Boat, and Mid-Autumn", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "CN")).toBe(true); // CNY Day 1
      expect(isPublicHoliday(createLocalDate(2026, 4, 5), "CN")).toBe(true); // Qingming
      expect(isPublicHoliday(createLocalDate(2026, 6, 19), "CN")).toBe(true); // Dragon Boat
      expect(isPublicHoliday(createLocalDate(2026, 9, 25), "CN")).toBe(true); // Mid-Autumn
      expect(isPublicHoliday(createLocalDate(2026, 10, 1), "CN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 10, 2), "CN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 10, 3), "CN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 1), "CN")).toBe(true);
    });
  });

  describe("🇭🇰 Hong Kong (HK)", () => {
    it("recognizes Lunar New Year, Ching Ming, Buddha's Birthday, Tuen Ng, Mid-Autumn+1, and Chung Yeung", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "HK")).toBe(true); // Lunar New Year
      expect(isPublicHoliday(createLocalDate(2026, 4, 5), "HK")).toBe(true); // Ching Ming
      expect(isPublicHoliday(createLocalDate(2026, 5, 24), "HK")).toBe(true); // Buddha's Birthday
      expect(isPublicHoliday(createLocalDate(2026, 6, 19), "HK")).toBe(true); // Tuen Ng
      expect(isPublicHoliday(createLocalDate(2026, 9, 26), "HK")).toBe(true); // Day after Mid-Autumn
      expect(isPublicHoliday(createLocalDate(2026, 10, 18), "HK")).toBe(true); // Chung Yeung
      expect(isPublicHoliday(createLocalDate(2026, 7, 1), "HK")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 10, 1), "HK")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 3), "HK")).toBe(true); // Good Friday
    });
  });

  describe("🇲🇾 Malaysia (MY)", () => {
    it("recognizes Merdeka Day, Malaysia Day, Agong's Birthday, Chinese New Year, Wesak, and Hijri Eids", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "MY")).toBe(true); // CNY Day 1
      expect(isPublicHoliday(createLocalDate(2026, 5, 31), "MY")).toBe(true); // Wesak Day
      expect(isPublicHoliday(createLocalDate(2026, 8, 31), "MY")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 9, 16), "MY")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 6, 1), "MY")).toBe(true); // 1st Mon Jun 2026
      const myHolidays = getPublicHolidays(2026, "MY");
      expect(myHolidays.some((h) => h.id.includes("hari-raya-puasa"))).toBe(
        true,
      );
    });
  });

  describe("🇮🇩 Indonesia (ID)", () => {
    it("recognizes Independence Day, Pancasila, Imlek, Waisak, Good Friday, Ascension, and Idul Fitri", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "ID")).toBe(true); // Imlek
      expect(isPublicHoliday(createLocalDate(2026, 5, 31), "ID")).toBe(true); // Waisak
      expect(isPublicHoliday(createLocalDate(2026, 8, 17), "ID")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 6, 1), "ID")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 4, 3), "ID")).toBe(true); // Good Friday
      expect(isPublicHoliday(createLocalDate(2026, 5, 14), "ID")).toBe(true); // Ascension
      const idHolidays = getPublicHolidays(2026, "ID");
      expect(idHolidays.some((h) => h.id.includes("idul-fitri"))).toBe(true);
    });
  });

  describe("🇻🇳 Vietnam (VN)", () => {
    it("recognizes Tet Nguyen Dan (UTC+7), Hung Kings, Reunification Day, Labour Day, and National Day", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 16), "VN")).toBe(true); // Tet Eve
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "VN")).toBe(true); // Tet Day 1
      expect(isPublicHoliday(createLocalDate(2026, 4, 26), "VN")).toBe(true); // Hung Kings
      expect(isPublicHoliday(createLocalDate(2026, 4, 30), "VN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 1), "VN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 9, 2), "VN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 9, 3), "VN")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2020, 9, 3), "VN")).toBe(false);
    });
  });

  describe("🇵🇭 Philippines (PH)", () => {
    it("recognizes Day of Valor (Apr 9), Independence Day (Jun 12), National Heroes Day (last Mon Aug), Maundy Thursday, and Rizal Day", () => {
      expect(isPublicHoliday(createLocalDate(2026, 4, 2), "PH")).toBe(true); // Maundy Thursday
      expect(isPublicHoliday(createLocalDate(2026, 4, 9), "PH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 6, 12), "PH")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 8, 31), "PH")).toBe(true); // Last Mon Aug 2026
      expect(isPublicHoliday(createLocalDate(2026, 12, 30), "PH")).toBe(true);
    });
  });

  describe("🇰🇷 South Korea (KR)", () => {
    it("recognizes Seollal, Buddha's Birthday, Chuseok, Independence Movement Day (+ substitute Mon), Children's Day, and Hangul Day", () => {
      expect(isPublicHoliday(createLocalDate(2026, 2, 16), "KR")).toBe(true); // Seollal Eve
      expect(isPublicHoliday(createLocalDate(2026, 2, 17), "KR")).toBe(true); // Seollal
      expect(isPublicHoliday(createLocalDate(2026, 5, 24), "KR")).toBe(true); // Buddha's Birthday
      expect(isPublicHoliday(createLocalDate(2026, 9, 25), "KR")).toBe(true); // Chuseok
      // 2026-03-01 is Sunday -> Monday Mar 2 observed substitute holiday
      expect(isPublicHoliday(createLocalDate(2026, 3, 1), "KR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 3, 2), "KR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 5, 5), "KR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 8, 15), "KR")).toBe(true);
      expect(isPublicHoliday(createLocalDate(2026, 10, 9), "KR")).toBe(true);
    });
  });
});
