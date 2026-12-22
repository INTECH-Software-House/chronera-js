import type { HolidayCalendar } from "../types.js";

/**
 * Statutory Solar Public Holidays for South Korea 🇰🇷
 * Act on Public Holidays (공휴일에 관한 법률) with substitute holiday (대체공휴일) substitution.
 */
export const southKoreaHolidays: HolidayCalendar = {
  country: "KR",
  countryName: "South Korea",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "kr-new-year",
      month: 1,
      day: 1,
      name: "신정",
      nameEn: "New Year's Day",
      observed: "none",
    },
    {
      type: "fixed",
      id: "kr-independence-movement-day",
      month: 3,
      day: 1,
      name: "삼일절",
      nameEn: "Independence Movement Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "kr-childrens-day",
      month: 5,
      day: 5,
      name: "어린이날",
      nameEn: "Children's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "kr-memorial-day",
      month: 6,
      day: 6,
      name: "현충일",
      nameEn: "Memorial Day",
      observed: "none",
    },
    {
      type: "fixed",
      id: "kr-liberation-day",
      month: 8,
      day: 15,
      name: "광복절",
      nameEn: "Liberation Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "kr-national-foundation-day",
      month: 10,
      day: 3,
      name: "개천절",
      nameEn: "National Foundation Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "kr-hangul-day",
      month: 10,
      day: 9,
      name: "한글날",
      nameEn: "Hangul Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "kr-christmas",
      month: 12,
      day: 25,
      name: "기독탄신일",
      nameEn: "Christmas Day",
      observed: "weekend-to-monday",
    },
  ],
};
