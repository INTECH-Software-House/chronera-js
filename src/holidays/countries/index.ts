import { thailandHolidays } from "./th.js";
import { thailandBankHolidays } from "./th-bank.js";
import { japanHolidays } from "./jp.js";
import { saudiArabiaHolidays } from "./sa.js";
import { uaeHolidays } from "./ae.js";
import { iranHolidays } from "./ir.js";
import { taiwanHolidays } from "./tw.js";
import { indiaHolidays } from "./in.js";
import { singaporeHolidays } from "./sg.js";
import { unitedStatesHolidays } from "./us.js";
import { unitedKingdomHolidays } from "./gb.js";
import { germanyHolidays } from "./de.js";
import { franceHolidays } from "./fr.js";
import { australiaHolidays } from "./au.js";
import { chinaHolidays } from "./cn.js";
import { hongKongHolidays } from "./hk.js";
import { malaysiaHolidays } from "./my.js";
import { indonesiaHolidays } from "./id.js";
import { vietnamHolidays } from "./vn.js";
import { philippinesHolidays } from "./ph.js";
import { southKoreaHolidays } from "./kr.js";
import { canadaHolidays } from "./ca.js";
import { switzerlandHolidays } from "./ch.js";
import { netherlandsHolidays } from "./nl.js";
import { brazilHolidays } from "./br.js";
import { newZealandHolidays } from "./nz.js";

import type { CountryCode, HolidayCalendar } from "../types.js";

export const BUILT_IN_HOLIDAYS: Record<CountryCode, HolidayCalendar> = {
  TH: thailandHolidays,
  JP: japanHolidays,
  SA: saudiArabiaHolidays,
  AE: uaeHolidays,
  IR: iranHolidays,
  TW: taiwanHolidays,
  IN: indiaHolidays,
  SG: singaporeHolidays,
  US: unitedStatesHolidays,
  GB: unitedKingdomHolidays,
  DE: germanyHolidays,
  FR: franceHolidays,
  AU: australiaHolidays,
  CN: chinaHolidays,
  HK: hongKongHolidays,
  MY: malaysiaHolidays,
  ID: indonesiaHolidays,
  VN: vietnamHolidays,
  PH: philippinesHolidays,
  KR: southKoreaHolidays,
  CA: canadaHolidays,
  CH: switzerlandHolidays,
  NL: netherlandsHolidays,
  BR: brazilHolidays,
  NZ: newZealandHolidays,
};

export {
  thailandHolidays,
  thailandBankHolidays,
  japanHolidays,
  saudiArabiaHolidays,
  uaeHolidays,
  iranHolidays,
  taiwanHolidays,
  indiaHolidays,
  singaporeHolidays,
  unitedStatesHolidays,
  unitedKingdomHolidays,
  germanyHolidays,
  franceHolidays,
  australiaHolidays,
  chinaHolidays,
  hongKongHolidays,
  malaysiaHolidays,
  indonesiaHolidays,
  vietnamHolidays,
  philippinesHolidays,
  southKoreaHolidays,
  canadaHolidays,
  switzerlandHolidays,
  netherlandsHolidays,
  brazilHolidays,
  newZealandHolidays,
};
