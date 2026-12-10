import { buildThaiSharedFixedRules, createThaiLunarRule } from "./th-lunar.js";

import type { HolidayCalendar } from "../types.js";

/**
 * Official Public Holidays for Thailand 🇹🇭
 * Enforces Cabinet Substituted Holiday Rules (วันหยุดราชการตามมติคณะรัฐมนตรี).
 */
export const thailandHolidays: HolidayCalendar = {
  country: "TH",
  countryName: "Thailand",
  defaultWeekendDays: [6, 7], // Saturday, Sunday
  rules: [
    ...buildThaiSharedFixedRules("th"),
    createThaiLunarRule(
      "makhaBucha",
      "th-makha-bucha",
      "วันมาฆบูชา",
      "Makha Bucha Day",
      "TH",
    ),
    createThaiLunarRule(
      "royalPloughing",
      "th-royal-ploughing",
      "วันพืชมงคลจรดพระนังคัลแรกนาขวัญ",
      "Royal Ploughing Ceremony",
      "TH",
    ),
    createThaiLunarRule(
      "visakhaBucha",
      "th-visakha-bucha",
      "วันวิสาขบูชา",
      "Wisakha Bucha Day",
      "TH",
    ),
    createThaiLunarRule(
      "asarnhaBucha",
      "th-asarnha-bucha",
      "วันอาสาฬหบูชา",
      "Asarnha Bucha Day",
      "TH",
    ),
    createThaiLunarRule(
      "khaoPhansa",
      "th-khao-phansa",
      "วันเข้าพรรษา",
      "Buddhist Lent Day",
      "TH",
    ),
  ],
};
