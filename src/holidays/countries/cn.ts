import type { HolidayCalendar } from "../types.js";

/**
 * Statutory Public Holidays for the People's Republic of China 🇨🇳
 * 中华人民共和国法定节假日 (Solar + Astronomical Lunisolar Spring Festival, Qingming, Dragon Boat & Mid-Autumn).
 */
export const chinaHolidays: HolidayCalendar = {
  country: "CN",
  countryName: "China",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "cn-new-year",
      month: 1,
      day: 1,
      name: "元旦",
      nameEn: "New Year's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "lunar",
      id: "cn-spring-festival",
      lunarMonth: 1,
      lunarDay: 1,
      durationDays: 3,
      name: "春节",
      nameEn: "Chinese New Year (Spring Festival)",
    },
    {
      type: "solar-term",
      id: "cn-qingming",
      longitudeDegrees: 15,
      name: "清明节",
      nameEn: "Qingming Festival (Tomb-Sweeping Day)",
    },
    {
      type: "fixed",
      id: "cn-labor-day",
      month: 5,
      day: 1,
      name: "劳动节",
      nameEn: "International Labour Day",
      observed: "weekend-to-monday",
    },
    {
      type: "lunar",
      id: "cn-dragon-boat",
      lunarMonth: 5,
      lunarDay: 5,
      name: "端午节",
      nameEn: "Dragon Boat Festival",
    },
    {
      type: "lunar",
      id: "cn-mid-autumn",
      lunarMonth: 8,
      lunarDay: 15,
      name: "中秋节",
      nameEn: "Mid-Autumn Festival",
    },
    {
      type: "fixed",
      id: "cn-national-day-1",
      month: 10,
      day: 1,
      name: "国庆节",
      nameEn: "National Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "cn-national-day-2",
      month: 10,
      day: 2,
      name: "国庆节假期",
      nameEn: "National Day Holiday Day 2",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "cn-national-day-3",
      month: 10,
      day: 3,
      name: "国庆节假期",
      nameEn: "National Day Holiday Day 3",
      observed: "weekend-to-monday",
    },
  ],
};
