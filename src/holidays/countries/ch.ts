import type { HolidayCalendar } from "../types.js";

/**
 * Federal & Swiss Financial Center (Zurich/SIX) Public Holidays for Switzerland 🇨🇭
 */
export const switzerlandHolidays: HolidayCalendar = {
  country: "CH",
  countryName: "Switzerland",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "ch-new-year",
      month: 1,
      day: 1,
      name: "Neujahrstag",
      nameEn: "New Year's Day",
    },
    {
      type: "fixed",
      id: "ch-berchtoldstag",
      month: 1,
      day: 2,
      name: "Berchtoldstag",
      nameEn: "St. Berchtold's Day",
    },
    {
      type: "easter",
      id: "ch-good-friday",
      offsetDays: -2,
      name: "Karfreitag",
      nameEn: "Good Friday",
    },
    {
      type: "easter",
      id: "ch-easter-monday",
      offsetDays: 1,
      name: "Ostermontag",
      nameEn: "Easter Monday",
    },
    {
      type: "fixed",
      id: "ch-labour-day",
      month: 5,
      day: 1,
      name: "Tag der Arbeit",
      nameEn: "Labour Day",
    },
    {
      type: "easter",
      id: "ch-ascension-day",
      offsetDays: 39,
      name: "Auffahrt",
      nameEn: "Ascension Day",
    },
    {
      type: "easter",
      id: "ch-whit-monday",
      offsetDays: 50,
      name: "Pfingstmontag",
      nameEn: "Whit Monday",
    },
    {
      type: "fixed",
      id: "ch-national-day",
      month: 8,
      day: 1,
      name: "Bundesfeiertag",
      nameEn: "Swiss National Day",
    },
    {
      type: "fixed",
      id: "ch-christmas",
      month: 12,
      day: 25,
      name: "Weihnachtstag",
      nameEn: "Christmas Day",
    },
    {
      type: "fixed",
      id: "ch-stephens-day",
      month: 12,
      day: 26,
      name: "Stephanstag",
      nameEn: "St. Stephen's Day",
    },
  ],
};
