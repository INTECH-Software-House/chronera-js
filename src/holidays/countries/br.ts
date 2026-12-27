import type { HolidayCalendar } from "../types.js";

/**
 * Federal National & FEBRABAN Banking Holidays for Brazil 🇧🇷
 * Includes Carnaval (Mon/Tue), Corpus Christi, and Dia da Consciência Negra (Federal Law 14.759/2023).
 */
export const brazilHolidays: HolidayCalendar = {
  country: "BR",
  countryName: "Brazil",
  defaultWeekendDays: [6, 7],
  rules: [
    {
      type: "fixed",
      id: "br-new-year",
      month: 1,
      day: 1,
      name: "Confraternização Universal",
      nameEn: "New Year's Day",
    },
    {
      type: "easter",
      id: "br-carnival-monday",
      offsetDays: -48,
      name: "Carnaval (Segunda-feira)",
      nameEn: "Carnival Monday",
    },
    {
      type: "easter",
      id: "br-carnival-tuesday",
      offsetDays: -47,
      name: "Carnaval (Terça-feira)",
      nameEn: "Carnival Tuesday",
    },
    {
      type: "easter",
      id: "br-good-friday",
      offsetDays: -2,
      name: "Sexta-feira Santa",
      nameEn: "Good Friday",
    },
    {
      type: "fixed",
      id: "br-tiradentes",
      month: 4,
      day: 21,
      name: "Tiradentes",
      nameEn: "Tiradentes Day",
    },
    {
      type: "fixed",
      id: "br-labour-day",
      month: 5,
      day: 1,
      name: "Dia do Trabalho",
      nameEn: "Labour Day",
    },
    {
      type: "easter",
      id: "br-corpus-christi",
      offsetDays: 60,
      name: "Corpus Christi",
      nameEn: "Corpus Christi",
    },
    {
      type: "fixed",
      id: "br-independence-day",
      month: 9,
      day: 7,
      name: "Independência do Brasil",
      nameEn: "Independence Day",
    },
    {
      type: "fixed",
      id: "br-our-lady-aparecida",
      month: 10,
      day: 12,
      name: "Nossa Senhora Aparecida",
      nameEn: "Our Lady of Aparecida",
    },
    {
      type: "fixed",
      id: "br-all-souls",
      month: 11,
      day: 2,
      name: "Finados",
      nameEn: "All Souls' Day",
    },
    {
      type: "fixed",
      id: "br-republic-day",
      month: 11,
      day: 15,
      name: "Proclamação da República",
      nameEn: "Republic Proclamation Day",
    },
    {
      type: "fixed",
      id: "br-black-awareness",
      month: 11,
      day: 20,
      name: "Dia Nacional de Zumbi e da Consciência Negra",
      nameEn: "Black Awareness Day",
      validFromYear: 2024,
    },
    {
      type: "fixed",
      id: "br-christmas",
      month: 12,
      day: 25,
      name: "Natal",
      nameEn: "Christmas Day",
    },
  ],
};
