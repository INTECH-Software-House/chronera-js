import type { HolidayCalendar } from "../types.js";

/**
 * Statutory Public Holidays for Vietnam 🇻🇳
 * Labour Code 2019 (Article 112): Solar + UTC+7 Lunisolar Tết Nguyên Đán & Hung Kings' Day.
 */
export const vietnamHolidays: HolidayCalendar = {
  country: "VN",
  countryName: "Vietnam",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "vn-new-year",
      month: 1,
      day: 1,
      name: "Tết Dương lịch",
      nameEn: "New Year's Day",
      observed: "weekend-to-monday",
    },
    {
      type: "lunar",
      id: "vn-tet-eve",
      lunarMonth: 1,
      lunarDay: 1,
      offsetDays: -1,
      utcOffsetHours: 7,
      name: "Giao thừa Tết Nguyên Đán",
      nameEn: "Vietnamese Lunar New Year's Eve (Tết Eve)",
    },
    {
      type: "lunar",
      id: "vn-tet",
      lunarMonth: 1,
      lunarDay: 1,
      durationDays: 4,
      utcOffsetHours: 7,
      name: "Tết Nguyên Đán",
      nameEn: "Vietnamese Lunar New Year (Tết)",
    },
    {
      type: "lunar",
      id: "vn-hung-kings",
      lunarMonth: 3,
      lunarDay: 10,
      utcOffsetHours: 7,
      observed: "weekend-to-monday",
      name: "Giỗ Tổ Hùng Vương",
      nameEn: "Hung Kings' Commemoration Day",
    },
    {
      type: "fixed",
      id: "vn-reunification-day",
      month: 4,
      day: 30,
      name: "Ngày Giải phóng miền Nam, thống nhất đất nước",
      nameEn: "Reunification Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "vn-labour-day",
      month: 5,
      day: 1,
      name: "Ngày Quốc tế Lao động",
      nameEn: "International Workers' Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "vn-national-day",
      month: 9,
      day: 2,
      name: "Ngày Quốc khánh",
      nameEn: "National Day",
      observed: "weekend-to-monday",
    },
    {
      type: "fixed",
      id: "vn-national-day-2",
      month: 9,
      day: 3,
      name: "Nghỉ lễ Quốc khánh (Ngày thứ hai)",
      nameEn: "National Day Holiday (Day 2)",
      observed: "weekend-to-monday",
      validFromYear: 2021,
    },
  ],
};
