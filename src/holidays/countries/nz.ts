import { localDate } from "../../core/local-date.js";

import type { HolidayCalendar, PublicHoliday } from "../types.js";

/**
 * Official gazetted Matariki public holiday Fridays (New Zealand Matariki Advisory Group, 2022–2035).
 */
const MATARIKI_DATES: Readonly<Record<number, readonly [number, number]>> = {
  2022: [6, 24],
  2023: [7, 14],
  2024: [6, 28],
  2025: [6, 20],
  2026: [7, 10],
  2027: [6, 25],
  2028: [7, 14],
  2029: [7, 6],
  2030: [6, 21],
  2031: [7, 11],
  2032: [7, 2],
  2033: [6, 24],
  2034: [7, 7],
  2035: [6, 29],
};

/**
 * Statutory National Public Holidays for New Zealand 🇳🇿
 * Enforces Mondayisation rules (Holidays Act 2003) and statutory Matariki holiday (2022+).
 */
export const newZealandHolidays: HolidayCalendar = {
  country: "NZ",
  countryName: "New Zealand",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "nz-new-year",
      month: 1,
      day: 1,
      name: "New Year's Day",
      nameEn: "New Year's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "nz-day-after-new-year",
      month: 1,
      day: 2,
      name: "Day after New Year's Day",
      nameEn: "Day after New Year's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "nz-waitangi-day",
      month: 2,
      day: 6,
      name: "Waitangi Day",
      nameEn: "Waitangi Day",
      observed: "weekend-to-monday",
    },
    {
      type: "easter",
      id: "nz-good-friday",
      offsetDays: -2,
      name: "Good Friday",
      nameEn: "Good Friday",
    },
    {
      type: "easter",
      id: "nz-easter-monday",
      offsetDays: 1,
      name: "Easter Monday",
      nameEn: "Easter Monday",
    },
    {
      type: "fixed",
      id: "nz-anzac-day",
      month: 4,
      day: 25,
      name: "ANZAC Day",
      nameEn: "ANZAC Day",
      observed: "weekend-to-monday",
    },
    {
      type: "floating",
      id: "nz-kings-birthday",
      month: 6,
      weekday: 1,
      occurrence: 1, // 1st Monday of June
      name: "King's Birthday",
      nameEn: "King's Birthday",
    },
    {
      type: "custom",
      id: "nz-matariki",
      name: "Matariki",
      nameEn: "Matariki",
      evaluate: (year: number): readonly PublicHoliday[] => {
        const entry = MATARIKI_DATES[year];
        if (!entry) return [];
        return [
          {
            id: "nz-matariki",
            date: localDate(year, entry[0], entry[1]),
            name: "Matariki",
            nameEn: "Matariki",
            country: "NZ",
            isObserved: false,
          },
        ];
      },
    },
    {
      type: "floating",
      id: "nz-labour-day",
      month: 10,
      weekday: 1,
      occurrence: 4, // 4th Monday of October
      name: "Labour Day",
      nameEn: "Labour Day",
    },
    {
      type: "fixed",
      id: "nz-christmas",
      month: 12,
      day: 25,
      name: "Christmas Day",
      nameEn: "Christmas Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "nz-boxing-day",
      month: 12,
      day: 26,
      name: "Boxing Day",
      nameEn: "Boxing Day",
      observed: "weekend-to-monday",
    },
  ],
};
