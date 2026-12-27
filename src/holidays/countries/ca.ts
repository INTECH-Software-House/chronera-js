import { absoluteDayFromGregorianFields } from "../../core/absolute-day.js";
import { getIsoDayOfWeek } from "../../core/iso-week.js";
import { localDate } from "../../core/local-date.js";

import type { HolidayCalendar, PublicHoliday } from "../types.js";

/**
 * Federal Statutory Public Holidays for Canada 🇨🇦
 * Includes Victoria Day (Monday preceding May 25) and National Day for Truth and Reconciliation (2021+).
 */
export const canadaHolidays: HolidayCalendar = {
  country: "CA",
  countryName: "Canada",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "ca-new-year",
      month: 1,
      day: 1,
      name: "New Year's Day",
      nameEn: "New Year's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "easter",
      id: "ca-good-friday",
      offsetDays: -2,
      name: "Good Friday",
      nameEn: "Good Friday",
    },
    {
      type: "custom",
      id: "ca-victoria-day",
      name: "Victoria Day",
      nameEn: "Victoria Day",
      evaluate: (year: number): readonly PublicHoliday[] => {
        // Last Monday strictly preceding May 25 (May 18..24)
        const dow = getIsoDayOfWeek(
          absoluteDayFromGregorianFields(year, 5, 24),
        ); // 1=Mon..7=Sun
        const day = 24 - (dow - 1);
        return [
          {
            id: "ca-victoria-day",
            date: localDate(year, 5, day),
            name: "Victoria Day",
            nameEn: "Victoria Day",
            country: "CA",
            isObserved: false,
          },
        ];
      },
    },
    {
      type: "fixed",
      id: "ca-canada-day",
      month: 7,
      day: 1,
      name: "Canada Day",
      nameEn: "Canada Day",
      observed: "weekend-to-monday",
    },
    {
      type: "floating",
      id: "ca-labour-day",
      month: 9,
      weekday: 1,
      occurrence: 1, // 1st Monday of September
      name: "Labour Day",
      nameEn: "Labour Day",
    },
    {
      type: "fixed",
      id: "ca-truth-reconciliation",
      month: 9,
      day: 30,
      name: "National Day for Truth and Reconciliation",
      nameEn: "National Day for Truth and Reconciliation",
      observed: "weekend-to-monday",
      validFromYear: 2021,
    },
    {
      type: "floating",
      id: "ca-thanksgiving",
      month: 10,
      weekday: 1,
      occurrence: 2, // 2nd Monday of October
      name: "Thanksgiving",
      nameEn: "Thanksgiving",
    },
    {
      type: "fixed",
      id: "ca-remembrance-day",
      month: 11,
      day: 11,
      name: "Remembrance Day",
      nameEn: "Remembrance Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "ca-christmas",
      month: 12,
      day: 25,
      name: "Christmas Day",
      nameEn: "Christmas Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "ca-boxing-day",
      month: 12,
      day: 26,
      name: "Boxing Day",
      nameEn: "Boxing Day",
      observed: "weekend-to-monday",
    },
  ],
};
