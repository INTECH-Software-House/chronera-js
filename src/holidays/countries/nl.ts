import { absoluteDayFromGregorianFields } from "../../core/absolute-day.js";
import { getIsoDayOfWeek } from "../../core/iso-week.js";
import { localDate } from "../../core/local-date.js";

import type { HolidayCalendar, PublicHoliday } from "../types.js";

/**
 * Official National Public Holidays (Feestdagen) for the Netherlands 🇳🇱
 * Enforces the statutory Koningsdag rule (April 27, shifted to Saturday April 26 if April 27 is Sunday).
 */
export const netherlandsHolidays: HolidayCalendar = {
  country: "NL",
  countryName: "Netherlands",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "nl-new-year",
      month: 1,
      day: 1,
      name: "Nieuwjaarsdag",
      nameEn: "New Year's Day",
    },
    {
      type: "easter",
      id: "nl-good-friday",
      offsetDays: -2,
      name: "Goede Vrijdag",
      nameEn: "Good Friday",
    },
    {
      type: "easter",
      id: "nl-easter-sunday",
      offsetDays: 0,
      name: "Eerste Paasdag",
      nameEn: "Easter Sunday",
    },
    {
      type: "easter",
      id: "nl-easter-monday",
      offsetDays: 1,
      name: "Tweede Paasdag",
      nameEn: "Easter Monday",
    },
    {
      type: "custom",
      id: "nl-kings-day",
      name: "Koningsdag",
      nameEn: "King's Day",
      evaluate: (year: number): readonly PublicHoliday[] => {
        const apr27 = localDate(year, 4, 27);
        const isSunday =
          getIsoDayOfWeek(absoluteDayFromGregorianFields(year, 4, 27)) === 7;
        return [
          {
            id: "nl-kings-day",
            date: isSunday ? localDate(year, 4, 26) : apr27,
            name: "Koningsdag",
            nameEn: "King's Day",
            country: "NL",
            isObserved: false,
            ...(isSunday ? { originalDate: apr27 } : {}),
          },
        ];
      },
    },
    {
      type: "fixed",
      id: "nl-liberation-day",
      month: 5,
      day: 5,
      name: "Bevrijdingsdag",
      nameEn: "Liberation Day",
    },
    {
      type: "easter",
      id: "nl-ascension-day",
      offsetDays: 39,
      name: "Hemelvaartsdag",
      nameEn: "Ascension Day",
    },
    {
      type: "easter",
      id: "nl-whit-sunday",
      offsetDays: 49,
      name: "Eerste Pinksterdag",
      nameEn: "Whit Sunday",
    },
    {
      type: "easter",
      id: "nl-whit-monday",
      offsetDays: 50,
      name: "Tweede Pinksterdag",
      nameEn: "Whit Monday",
    },
    {
      type: "fixed",
      id: "nl-christmas-1",
      month: 12,
      day: 25,
      name: "Eerste Kerstdag",
      nameEn: "Christmas Day",
    },
    {
      type: "fixed",
      id: "nl-christmas-2",
      month: 12,
      day: 26,
      name: "Tweede Kerstdag",
      nameEn: "Second Day of Christmas",
    },
  ],
};
