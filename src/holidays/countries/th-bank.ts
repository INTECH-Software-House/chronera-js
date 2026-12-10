import { buildThaiSharedFixedRules, createThaiLunarRule } from "./th-lunar.js";

import type { HolidayCalendar } from "../types.js";

/**
 * Official Bank of Thailand (BOT / ธปท.) Financial Institutions Holidays Calendar.
 * วันหยุดตามประเพณีของสถาบันการเงินและสถาบันการเงินเฉพาะกิจ ตามประกาศธนาคารแห่งประเทศไทย.
 *
 * Distinct from Civil/Government Holidays:
 * - National Labour Day (May 1): Bank HOLIDAY (Government offices OPEN)
 * - Royal Ploughing Ceremony (วันพืชมงคล): Bank OPEN (Government offices CLOSED)
 * - Buddhist Lent Day (วันเข้าพรรษา): Bank OPEN (Government offices CLOSED)
 * - Mid-Year Closing Day (July 1): Abolished by BOT since 2019 (Bank OPEN)
 */
export const thailandBankHolidays: HolidayCalendar = {
  country: "TH-BOT",
  countryName: "Bank of Thailand (Financial Institutions)",
  defaultWeekendDays: [6, 7], // Saturday, Sunday
  rules: [
    ...buildThaiSharedFixedRules("th-bank"),
    createThaiLunarRule(
      "makhaBucha",
      "th-bank-makha-bucha",
      "วันมาฆบูชา",
      "Makha Bucha Day",
      "TH-BOT",
    ),
    createThaiLunarRule(
      "visakhaBucha",
      "th-bank-visakha-bucha",
      "วันวิสาขบูชา",
      "Wisakha Bucha Day",
      "TH-BOT",
    ),
    createThaiLunarRule(
      "asarnhaBucha",
      "th-bank-asarnha-bucha",
      "วันอาสาฬหบูชา",
      "Asarnha Bucha Day",
      "TH-BOT",
    ),
  ],
};
