import {
  chronera,
  calendarDate,
  convertCalendarDate,
  formatDate,
  getBankHolidays,
  getDayOfYear,
  getEastAsianLunarDate,
  getEastAsianSolarTermDate,
  getIsoWeek,
  getPublicHolidays,
  isBankBusinessDay,
  isBusinessDay,
  safeParseFlexibleDate,
  safeParseLocalDate,
  toJulianDayNumber,
  toModifiedJulianDay,
} from "./chronera/index.js";
import { thai } from "./chronera/thai/index.js";
import { temporal } from "./chronera/temporal/index.js";

const $ = (id) => document.getElementById(id);

const I18N = {
  en: {
    eyebrow:
      "LIVE RUNTIME SPECIFICATION · ZERO RUNTIME DEPENDENCIES · 20 TREE-SHAKABLE SUBPATHS",
    heroTitle:
      "Precision Horology for Enterprise Dates, Multi-Calendars & Thai Compliance.",
    heroSub:
      "Every calculation below runs live in your browser via native ES Modules directly from the published Chronera build. No backend mock, no polyfills, no Date rollover surprises.",
    tab1: "Multi-Calendar & Temporal",
    tab2: "TH vs TH-BOT & Suriyayatra",
    tab3: "Thai Payroll, Tax, SSO & Banking",
    tab4: "Dual ESM/CJS & Stack Recipes",
  },
  th: {
    eyebrow:
      "รันไทม์จริงในเบราว์เซอร์ · 0 DEPENDENCIES · 20 TREE-SHAKABLE SUBPATHS",
    heroTitle:
      "เครื่องมือวันเวลาองค์กร ปฏิทินพหุวัฒนธรรม และกฎระเบียบไทย ที่แม่นยำระดับนาฬิกาสวิส",
    heroSub:
      "ทุกการคำนวณด้านล่างประมวลผลสดด้วย ES Module จาก Chronera Build จริง ไม่มีการจำลองค่า รองรับทั้ง ESM (Next.js) และ CommonJS require() (NestJS / Jest)",
    tab1: "ปฏิทิน 7 ระบบ & TC39 Temporal",
    tab2: "วันหยุดราชการ vs ธปท. & คัมภีร์สุริยยาตร์",
    tab3: "คำนวณเงินเดือน ภาษี ประกันสังคม ม.118",
    tab4: "ESM/CJS & โค้ดพร้อมใช้งานจริง",
  },
};

const RECIPES = {
  nano: `// @intech-software/chronera/nano (~2.8 kB Brotli) + Settlement, Amortization & Team Slots (v0.3.7)
import { nano, formatDurationClock } from "@intech-software/chronera/nano";
import {
  getSettlementDate,
  generateAmortizationSchedule,
  findTeamAvailableSlots,
  icsToBusyIntervals,
  parseNaturalDateRange,
  evaluateSla,
} from "@intech-software/chronera";

// Ultra-light immutable chain + cross-border T+2 settlement audit
const due = nano("2026-01-31").addMonths(1); // "2026-02-28"
const fx = getSettlementDate("2026-04-10", 2, ["US", "TH-BOT"]);
// -> { settlementIsoDate: "2026-04-17", skippedDays: [wknd + Songkran] }

// Penny-reconciled loan / Thai hire-purchase amortization schedule
const loan = generateAmortizationSchedule({
  principal: 500_000, annualRate: 0.03, installments: 48,
  startDate: "2026-01-13", method: "flat-rate", calendars: ["TH-BOT"],
});

// Expand recurring ICS + EXDATE straight into multi-timezone team booking
const busy = icsToBusyIntervals(rawIcsFeed, { start: "2026-06-15", end: "2026-06-19" });
const slots = findTeamAvailableSlots({
  start: "2026-06-15", end: "2026-06-19", durationMinutes: 60, mode: "all",
  displayTimeZone: "Asia/Bangkok",
  resources: [
    { id: "bkk", schedule: { timeZone: "Asia/Bangkok", country: "TH" }, busy },
    { id: "ldn", schedule: { timeZone: "Europe/London", country: "GB" } },
  ],
});

// Natural language EN/TH date ranges (25 built-in countries)
const q2 = parseNaturalDateRange("ไตรมาส 2 ปี 2569"); // 2026-04-01..2026-06-30`,
  ai: `// @intech-software/chronera/ai — 9 Tools (OpenAI/Anthropic/Gemini) + MCP JSON-RPC 2.0 (v0.3.7)
import {
  buildTemporalContext,
  createChroneraMcpHandler,
  getChroneraAiTools,
  getChroneraAnthropicTools,
  getChroneraGeminiTools,
  getChroneraMcpTools,
} from "@intech-software/chronera/ai";

// Inject live timezone + Thai Fiscal BE + upcoming holidays into system prompt
const ctx = buildTemporalContext({ timeZone: "Asia/Bangkok", country: "TH" });
const openaiTools = getChroneraAiTools();        // 9 tools (incl. settlement & team slots)
const claudeTools = getChroneraAnthropicTools(); // Anthropic input_schema
const geminiTools = getChroneraGeminiTools();    // @google/genai functionDeclarations
const mcpTools    = getChroneraMcpTools();       // Model Context Protocol inputSchema

// Universal zero-dependency MCP JSON-RPC 2.0 handler (Next.js / Workers / Hono)
const handleMcp = createChroneraMcpHandler({ serverName: "chronera-mcp" });
const rpcResponse = handleMcp({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: "chronera_settlement_date",
    arguments: { tradeDate: "2026-04-10", settlementDays: 2, calendars: ["US", "TH-BOT"] },
  },
});`,
  prisma: `// @intech-software/chronera/prisma + Drizzle Zero-Drift ORM
import { createChroneraPrismaExtension, toPrismaDate } from "@intech-software/chronera/prisma";
import { createChroneraDateColumn } from "@intech-software/chronera/drizzle";

const ext = createChroneraPrismaExtension();
// const prisma = new PrismaClient().$extends(ext);
// Guaranteed UTC-midnight Date without +07:00 off-by-1-day DB corruption
const dbDate = toPrismaDate("2026-10-29");`,
  nestjs: `// NestJS / CommonJS / Jest (Native Dual CJS Support in v0.3.5)
const { Injectable } = require("@nestjs/common");
const { chronera } = require("@intech-software/chronera");
const { thai } = require("@intech-software/chronera/thai");

@Injectable()
class PayrollSettlementService {
  computeMonthlyBatch(yearCE, month, salaryTHB) {
    const payday = thai.payday(yearCE, month, { payDay: 25 });
    const sso = thai.ssoContribution({
      salary: salaryTHB,
      year: yearCE,
    });
    const fiscal = chronera(payday.actualPayday).getThaiFiscalYear();

    return {
      actualPayday: payday.actualPayday,
      daysShifted: payday.daysShifted,
      employeeSSO: sso.employeeContribution,
      fiscalYearBE: fiscal.fiscalYearBE,
    };
  }
}`,
  nextjs: `// Next.js App Router / Server Actions (ESM Tree-Shaken)
import { thai } from "@intech-software/chronera/thai";
import { chronera } from "@intech-software/chronera";

export async function getComplianceSummary(dateIso: string) {
  const instance = chronera(dateIso);
  return {
    thaiOfficial: thai.formatOfficial(dateIso, {
      thaiDigits: true,
      withWeekday: true,
    }),
    fiscal: instance.getThaiFiscalYear(),
    lunar: thai.formatLunar(instance.getThaiLunarDate()),
    pnd53eFiling: thai.taxDeadline("PND53", 2026, 11, { eFiling: true }),
    ssoDeadline: thai.ssoDeadline(2026, 11, { ePayment: true }),
  };
}`,
  zod: `// Zod v4 + Standard Schema v1 (TanStack Form / tRPC / Hono)
import { z } from "zod";
import { zChronera, zLocalDate } from "@intech-software/chronera/zod";
import { standardLocalDate } from "@intech-software/chronera/standard";

// Rejects 2026-02-30, enforces future BOT banking business days
export const SettlementRequestSchema = z.object({
  settlementDate: zLocalDate({ businessDay: "TH-BOT", future: true }),
  invoiceDate: zChronera({ max: "2027-12-31" }),
});

// Zero-dependency Standard Schema (~standard v1)
export const TanStackDateField = standardLocalDate({
  businessDay: "TH",
});`,
  drizzle: `// Drizzle ORM (Zero Timezone Drift DATE Columns)
import { pgTable, serial, customType } from "drizzle-orm/pg-core";
import {
  createChroneraDateColumn,
  toSqlDate,
  fromSqlDate,
} from "@intech-software/chronera/drizzle";

const chroneraDate = createChroneraDateColumn(customType);

export const payrollRuns = pgTable("payroll_runs", {
  id: serial("id").primaryKey(),
  scheduledPayday: chroneraDate("scheduled_payday").notNull(),
  actualPayday: chroneraDate("actual_payday").notNull(),
});

// Guaranteed "YYYY-MM-DD" without midnight UTC off-by-1-day drift
const sqlStr = toSqlDate("2026-10-22");
const hydrated = fromSqlDate(sqlStr);`,
  temporal: `// TC39 Temporal Interop Bridge (Zero-Polyfill Auto-Detection)
import { chronera } from "@intech-software/chronera";
import {
  temporal,
  toTemporalPlainDate,
  toTemporalZonedDateTime,
  fromTemporal,
} from "@intech-software/chronera/temporal";

// Uses native globalThis.Temporal if supported, else frozen Temporal*Like
const plainDate = toTemporalPlainDate("2026-10-29");
const zoned = toTemporalZonedDateTime(
  "2026-10-29T07:15:00+07:00[Asia/Bangkok]",
);

// Roundtrip into Chronera fluent domain model
const back = fromTemporal(zoned);
console.log(chronera(back).getThaiFiscalYear().fiscalYearBE); // 2570
console.log(temporal.isSupported());`,
};

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function makeBadge(text, variant = "") {
  const span = document.createElement("span");
  span.className = variant ? `badge ${variant}` : "badge";
  span.textContent = text;
  return span;
}

function renderKvGrid(container, entries) {
  clearChildren(container);
  for (const [label, value, badgeVariant] of entries) {
    const cell = document.createElement("div");
    cell.className = "kv-cell";
    const lbl = document.createElement("div");
    lbl.className = "kv-label";
    lbl.textContent = label;
    const val = document.createElement("div");
    val.className = "kv-value";
    if (badgeVariant) {
      val.appendChild(makeBadge(String(value), badgeVariant));
    } else {
      val.textContent = String(value);
    }
    cell.append(lbl, val);
    container.appendChild(cell);
  }
}

function isoDateStr(d) {
  if (!d) return "—";
  return `${String(d.year).padStart(4, "0")}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

/* ---------------- Tab 01: Multi-Calendar & Temporal ---------------- */
function updateCalendarTab() {
  const rawDate = $("calDateInput").value || "2026-10-29";
  const tz = $("calTzInput").value || "Asia/Bangkok";
  const parsed = safeParseLocalDate(rawDate);
  if (!parsed.success) return;

  const ld = parsed.value;
  const srcCal = calendarDate({
    calendar: "gregory",
    year: ld.year,
    monthCode: `M${pad2(ld.month)}`,
    month: ld.month,
    day: ld.day,
  });

  const jdn = toJulianDayNumber(ld);
  const mjd = toModifiedJulianDay(ld);
  const isoWk = getIsoWeek(ld);
  const doy = getDayOfYear(ld);
  $("calPivotMeta").textContent =
    `JDN ${jdn} · MJD ${mjd} · W${pad2(isoWk.weekNumber)} · DOY ${doy.dayOfYear}`;

  const systems = [
    ["gregory", "Gregorian (ISO)"],
    ["buddhist", "Thai Buddhist (พ.ศ.)"],
    ["japanese", "Japanese Imperial"],
    ["roc", "Minguo (ROC Taiwan)"],
    ["persian", "Persian (Solar Hijri)"],
    ["indian", "Indian National"],
    ["islamic-civil", "Islamic Hijri (Civil)"],
  ];

  const tbody = $("calLedgerBody");
  clearChildren(tbody);
  for (const [id, label] of systems) {
    const conv = convertCalendarDate(srcCal, id);
    const tr = document.createElement("tr");

    const tdSys = document.createElement("td");
    tdSys.className = "mono";
    tdSys.textContent = label;

    const tdOut = document.createElement("td");
    tdOut.className = "mono";
    const mCode = conv.value.monthCode ?? `M${pad2(conv.value.month ?? 1)}`;
    tdOut.textContent = `${conv.value.year}-${mCode}-${pad2(conv.value.day)}`;

    const tdEra = document.createElement("td");
    tdEra.className = "mono";
    tdEra.textContent = `${conv.value.era ?? "—"} · Y${conv.value.year}`;

    const tdStat = document.createElement("td");
    tdStat.appendChild(
      makeBadge(
        conv.metadata.deterministic ? "DETERMINISTIC" : "OBSERVATIONAL",
        conv.metadata.deterministic ? "badge-pass" : "badge-warn",
      ),
    );

    tr.append(tdSys, tdOut, tdEra, tdStat);
    tbody.appendChild(tr);
  }

  const ch = chronera(ld);
  const fy = ch.getThaiFiscalYear();
  const zdtObj = ch.toZoned(tz, "buddhist");
  const ixdtf = zdtObj.toIXDTF();
  const tPd = temporal.toPlainDate(ld, { useNative: false });
  const tZdt = temporal.toZonedDateTime(ixdtf, undefined, undefined, {
    useNative: false,
  });

  renderKvGrid($("calPresetsGrid"), [
    [
      "THAI OFFICIAL (ROYAL GAZETTE)",
      thai.formatOfficial(ld, { thaiDigits: true, withWeekday: true }),
    ],
    [
      "JAPANESE IMPERIAL OFFICIAL",
      formatDate(ld, { preset: "japanese-official" }),
    ],
    [
      "TAIWAN ROC / GERMAN DIN",
      `${formatDate(ld, { preset: "taiwan-official" })} · ${formatDate(ld, { preset: "german-din-standard" })}`,
    ],
    [
      "THAI FISCAL YEAR (ปีงบฯ)",
      `FY ${fy.fiscalYearBE} (${fy.fiscalYearCE}) · Q${fy.quarter}`,
      "badge-accent",
    ],
  ]);

  $("temporalSupportBadge").textContent = temporal.isSupported()
    ? "NATIVE TEMPORAL DETECTED"
    : "STRUCTURAL BRIDGE ACTIVE";

  $("calTemporalOutput").textContent = [
    `// RFC 9557 IXDTF Projection`,
    `chronera("${rawDate}").toZoned("${tz}", "buddhist").toIXDTF()`,
    `=> "${ixdtf}"`,
    ``,
    `// TC39 Temporal.PlainDate`,
    JSON.stringify(
      {
        toString: tPd.toString(),
        year: tPd.year,
        monthCode: tPd.monthCode,
        day: tPd.day,
        calendarId: tPd.calendarId,
      },
      null,
      2,
    ),
    ``,
    `// TC39 Temporal.ZonedDateTime`,
    JSON.stringify(
      {
        toString: tZdt.toString(),
        timeZoneId: tZdt.timeZoneId,
        offset: tZdt.offset,
        epochMilliseconds: tZdt.epochMilliseconds,
      },
      null,
      2,
    ),
  ].join("\n");
}

/* ---------------- Tab 02: 20-Country APAC Lunisolar, TH vs TH-BOT & Suriyayatra ---------------- */
function updateHolidaysTab() {
  const countryMode = $("holCountrySelect").value || "TH-COMPARE";
  const year = Number.parseInt($("holYearInput").value, 10) || 2026;
  const filter = $("holFilterSelect").value;
  const tbody = $("holCompareBody");
  clearChildren(tbody);

  let rendered = 0;
  if (countryMode === "TH-COMPARE") {
    $("holTableTitle").textContent =
      "CIVIL (TH) VS BANK OF THAILAND (TH-BOT) SCHEDULE";
    $("holCol3Head").textContent = "TH (CIVIL)";
    $("holCol4Head").textContent = "TH-BOT (BANK)";

    const civil = getPublicHolidays(year, "TH");
    const bank = getBankHolidays(year, "TH");
    const bankByDate = new Map(bank.map((h) => [isoDateStr(h.date), h]));
    const civilByDate = new Map(civil.map((h) => [isoDateStr(h.date), h]));
    const allDates = Array.from(
      new Set([...civilByDate.keys(), ...bankByDate.keys()]),
    ).sort();

    for (const dStr of allDates) {
      const c = civilByDate.get(dStr);
      const b = bankByDate.get(dStr);
      const differs = Boolean(c) !== Boolean(b);
      if (filter === "diff" && !differs) continue;

      rendered++;
      const tr = document.createElement("tr");

      const tdDate = document.createElement("td");
      tdDate.className = "mono";
      tdDate.textContent = dStr;

      const tdName = document.createElement("td");
      tdName.textContent = (b ?? c).localName ?? (b ?? c).name;

      const tdCivil = document.createElement("td");
      tdCivil.appendChild(
        c
          ? makeBadge(c.isObserved ? "OBSERVED OFF" : "CIVIL OFF", "badge-warn")
          : makeBadge("CIVIL OPEN", "badge-pass"),
      );

      const tdBank = document.createElement("td");
      tdBank.appendChild(
        b
          ? makeBadge(
              b.isObserved ? "BOT OBSERVED OFF" : "BOT CLOSED",
              "badge-warn",
            )
          : makeBadge("BOT OPEN", "badge-pass"),
      );

      tr.append(tdDate, tdName, tdCivil, tdBank);
      tbody.appendChild(tr);
    }
  } else {
    $("holTableTitle").textContent =
      `${countryMode} STATUTORY & LUNISOLAR SCHEDULE (${year})`;
    $("holCol3Head").textContent = "ENGLISH NAME";
    $("holCol4Head").textContent = "CLASSIFICATION";

    const list = getPublicHolidays(year, countryMode);
    for (const h of list) {
      if (filter === "diff" && !h.isObserved) continue;
      rendered++;
      const tr = document.createElement("tr");

      const tdDate = document.createElement("td");
      tdDate.className = "mono";
      tdDate.textContent = isoDateStr(h.date);

      const tdLocal = document.createElement("td");
      tdLocal.textContent = h.localName ?? h.name;

      const tdEn = document.createElement("td");
      tdEn.textContent = h.nameEn ?? h.name;

      const tdType = document.createElement("td");
      tdType.appendChild(
        makeBadge(
          h.isObserved ? "OBSERVED SUBSTITUTE" : "STATUTORY OFF",
          h.isObserved ? "badge-accent" : "badge-warn",
        ),
      );

      tr.append(tdDate, tdLocal, tdEn, tdType);
      tbody.appendChild(tr);
    }
  }
  $("holCountTag").textContent = `${rendered} DATES`;

  const lunarRaw = $("lunarDateInput").value || "2026-07-29";
  const lunarParsed = safeParseLocalDate(lunarRaw);
  if (lunarParsed.success) {
    const ld = lunarParsed.value;
    const lunar = thai.lunar(ld);
    const phrase = thai.formatLunar(lunar, { thaiDigits: true });
    const wpList = thai.wanPhraInMonth(ld.year, ld.month);
    const cnyUtc8 = getEastAsianLunarDate(year, 1, 1, 8);
    const tetUtc7 = getEastAsianLunarDate(year, 1, 1, 7);
    const qingming = getEastAsianSolarTermDate(year, 15, 8);
    const midAutumn = getEastAsianLunarDate(year, 8, 15, 8);

    renderKvGrid($("lunarTelemetryGrid"), [
      ["LUNAR PHRASE (คัมภีร์สุริยยาตร์)", phrase],
      [
        "WAN PHRA STATUS (วันพระ)",
        lunar.isWanPhra ? lunar.wanPhraTitle || "WAN PHRA" : "Regular Day",
        lunar.isWanPhra ? "badge-accent" : "badge-pass",
      ],
      [
        `APAC LUNISOLAR (${year} MERIDIAN)`,
        `CNY(UTC+8): ${isoDateStr(cnyUtc8)} · Tết(UTC+7): ${isoDateStr(tetUtc7)}`,
      ],
      [
        `SOLAR TERM & MID-AUTUMN (${year})`,
        `Qingming(15°): ${isoDateStr(qingming)} · Mid-Autumn: ${isoDateStr(midAutumn)}`,
      ],
    ]);

    $("wanPhraMonthTag").textContent =
      `${ld.year}-${pad2(ld.month)} (${wpList.length} DAYS)`;
    $("wanPhraListOutput").textContent = wpList
      .map((item) => {
        const info = thai.lunar(item);
        return `${isoDateStr(item)}  |  ${thai.formatLunar(info, { thaiDigits: true }).padEnd(26)}  |  ${info.wanPhraTitle ?? "วันพระ"}`;
      })
      .join("\n");
  }
}

/* ---------------- Tab 03: Thai Enterprise Calculators ---------------- */
function updateEnterpriseTab() {
  // 1. Payday
  const payYear = Number.parseInt($("payYear").value, 10) || 2026;
  const payMonth = Number.parseInt($("payMonth").value, 10) || 10;
  const payDayRaw = $("payDayType").value;
  const payDayOpt =
    payDayRaw === "eom" ? "eom" : Number.parseInt(payDayRaw, 10);
  const pd = thai.payday(payYear, payMonth, { payDay: payDayOpt });

  renderKvGrid($("paydayResultGrid"), [
    ["SCHEDULED DATE", isoDateStr(pd.scheduledDate)],
    [
      "ACTUAL PAYDAY (TH-BOT)",
      isoDateStr(pd.actualPayday),
      pd.isAdjusted ? "badge-accent" : "badge-pass",
    ],
    ["DAYS SHIFTED", `${pd.daysShifted} days`],
    ["FISCAL YEAR B.E.", `${pd.yearBE} (${pd.yearCE})`],
  ]);

  // 2. Tax
  const taxForm = $("taxForm").value;
  const taxYear = Number.parseInt($("taxYear").value, 10) || 2026;
  const taxMonth = Math.min(
    12,
    Math.max(1, Number.parseInt($("taxMonth").value, 10) || 11),
  );
  const eFiling = $("taxEFiling").value === "true";
  const tx = thai.taxDeadline(taxForm, taxYear, taxMonth, { eFiling });

  renderKvGrid($("taxResultGrid"), [
    ["STANDARD DUE DATE", isoDateStr(tx.standardDeadline)],
    [
      "LEGAL ADJUSTED DEADLINE",
      isoDateStr(tx.adjustedDeadline),
      tx.isExtended ? "badge-warn" : "badge-pass",
    ],
    [
      "HOLIDAY EXTENSION",
      tx.isExtended ? `+${tx.extensionDays} days` : "On schedule",
    ],
    ["DESCRIPTION", tx.description],
  ]);

  // 3. SSO + Labour S.118
  const salary = Math.max(0, Number.parseFloat($("empSalary").value) || 0);
  const hireDate = $("empHireDate").value || "2021-01-01";
  const termDate = $("empTermDate").value || "2026-10-29";
  const termYear = Number.parseInt(termDate.slice(0, 4), 10) || 2026;

  const sso = thai.ssoContribution({ salary, year: termYear });
  const prob = thai.probation(hireDate);
  const sev = thai.severancePay({
    hireDate,
    terminationDate: termDate,
    monthlySalary: salary,
  });

  renderKvGrid($("ssoLabourGrid"), [
    [
      `SSO SECTION 33 (${sso.effectiveYearBE} CAP: ${sso.maxWageCeiling.toLocaleString()} THB)`,
      `Employee: ${sso.employeeContribution.toLocaleString()} THB · Employer: ${sso.employerContribution.toLocaleString()} THB`,
    ],
    [
      "PROBATION 119TH / 120TH DAY",
      `119d: ${isoDateStr(prob.day119Date)} · 120d: ${isoDateStr(prob.day120SeveranceEligibleDate)}`,
    ],
    [
      `SEVERANCE TIER (${sev.tier})`,
      `${sev.severanceDays} days · ${sev.severanceAmount.toLocaleString()} THB`,
      sev.severanceAmount > 0 ? "badge-accent" : "badge-pass",
    ],
    [
      "REVENUE TAX EXEMPT (400D / 600K)",
      `Exempt: ${sev.taxExemptAmount.toLocaleString()} THB · Taxable: ${sev.taxableAmount.toLocaleString()} THB`,
    ],
  ]);

  // 4. Banking Interest
  const principal = Math.max(
    0,
    Number.parseFloat($("bankPrincipal").value) || 1_000_000,
  );
  const annualRatePct = Math.max(
    0,
    Number.parseFloat($("bankRate").value) || 3.65,
  );
  const convention = $("bankConvention").value;
  const interest = thai.accruedInterest({
    principal,
    annualRate: annualRatePct / 100,
    startDate: "2026-01-01",
    endDate: "2026-04-01",
    convention,
    withholdingTaxRate: 0.15,
  });

  renderKvGrid($("bankInterestGrid"), [
    [
      "90-DAY PERIOD GROSS INTEREST",
      `${interest.grossInterest.toLocaleString()} THB`,
    ],
    ["15% WITHHOLDING TAX", `${interest.withholdingTax.toLocaleString()} THB`],
    [
      "NET INTEREST PAYOUT",
      `${interest.netInterest.toLocaleString()} THB`,
      "badge-pass",
    ],
    [
      "DAY COUNT / DENOMINATOR",
      `${interest.days} days (${interest.denominator})`,
    ],
  ]);
}

/* ---------------- Tab 04: Recipes & Live Validator ---------------- */
let activeRecipeKey = "nano";

function updateRecipeTab() {
  $("recipeCodeBlock").textContent = RECIPES[activeRecipeKey] || RECIPES.nano;
  const raw = $("liveParseInput").value;
  const strictRes = safeParseLocalDate(raw);
  const flexRes = safeParseFlexibleDate(raw);

  if (strictRes.success) {
    const ld = strictRes.value;
    const isCivBiz = isBusinessDay(ld, { holidays: "TH" });
    const isBotBiz = isBankBusinessDay(ld, "TH-BOT");
    renderKvGrid($("liveParseGrid"), [
      ["STRICT ISO PARSER", `VALID (${isoDateStr(ld)})`, "badge-pass"],
      [
        "RESCUE PARSER (v0.3.4)",
        flexRes.success ? flexRes.value.detectedFormat : "N/A",
        "badge-pass",
      ],
      ["CIVIL BUSINESS DAY (TH)", isCivBiz ? "OPEN" : "HOLIDAY / WEEKEND"],
      ["BANK SETTLEMENT (TH-BOT)", isBotBiz ? "OPEN" : "BANK CLOSED"],
    ]);
  } else if (flexRes.success) {
    const fx = flexRes.value;
    if (fx.kind === "local-date") {
      const ld = fx.value;
      const isCivBiz = isBusinessDay(ld, { holidays: "TH" });
      const isBotBiz = isBankBusinessDay(ld, "TH-BOT");
      renderKvGrid($("liveParseGrid"), [
        [
          "STRICT ISO PARSER",
          `REJECTED (${strictRes.error.code})`,
          "badge-accent",
        ],
        [
          "RESCUE PARSER (v0.3.4)",
          `RESCUED -> ${isoDateStr(ld)} (${fx.detectedFormat})`,
          "badge-pass",
        ],
        ["CIVIL BUSINESS DAY (TH)", isCivBiz ? "OPEN" : "HOLIDAY / WEEKEND"],
        ["BANK SETTLEMENT (TH-BOT)", isBotBiz ? "OPEN" : "BANK CLOSED"],
      ]);
    } else {
      renderKvGrid($("liveParseGrid"), [
        [
          "STRICT ISO PARSER",
          `REJECTED (${strictRes.error.code})`,
          "badge-accent",
        ],
        [
          "RESCUE PARSER (v0.3.4)",
          `INSTANT -> ${new Date(fx.value.epochMilliseconds).toISOString()} (${fx.detectedFormat})`,
          "badge-pass",
        ],
        ["EPOCH MILLISECONDS", `${fx.value.epochMilliseconds}`],
        ["FORMAT", fx.detectedFormat],
      ]);
    }
  } else {
    renderKvGrid($("liveParseGrid"), [
      [
        "STRICT ISO PARSER",
        `REJECTED (${strictRes.error.code})`,
        "badge-accent",
      ],
      [
        "RESCUE PARSER (v0.3.4)",
        `REJECTED (${flexRes.error.code})`,
        "badge-accent",
      ],
      ["REASON", flexRes.error.message],
    ]);
  }
}

/* ---------------- Shell Initialization ---------------- */
function applyLanguage(lang) {
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (dict[k]) el.textContent = dict[k];
  });
  document.documentElement.lang = lang;
  localStorage.setItem("chronera-lang", lang);
}

function updateLiveClock() {
  const now = new Date();
  const h = pad2(now.getHours());
  const m = pad2(now.getMinutes());
  const s = pad2(now.getSeconds());
  $("liveClock").textContent = `${h}:${m}:${s}`;
}

function wireEvents() {
  // Tabs
  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".panel");
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.setAttribute("aria-selected", "false"));
      panels.forEach((p) => p.classList.remove("active"));
      btn.setAttribute("aria-selected", "true");
      const targetId = btn.getAttribute("aria-controls");
      $(targetId).classList.add("active");
    });
  });

  // Language & Theme toggles
  let currentLang = localStorage.getItem("chronera-lang") || "en";
  applyLanguage(currentLang);
  $("langToggle").addEventListener("click", () => {
    currentLang = currentLang === "en" ? "th" : "en";
    applyLanguage(currentLang);
  });

  $("themeToggle").addEventListener("click", () => {
    const root = document.documentElement;
    const isInk = root.getAttribute("data-theme") === "ink";
    root.setAttribute("data-theme", isInk ? "paper" : "ink");
    $("themeToggle").textContent = isInk ? "THEME: PAPER" : "THEME: INK";
  });

  $("copyInstall").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("installCmd").textContent);
      $("copyInstall").textContent = "COPIED";
      setTimeout(() => {
        $("copyInstall").textContent = "COPY";
      }, 1500);
    } catch {
      $("copyInstall").textContent = "READY";
    }
  });

  $("copyRecipeBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("recipeCodeBlock").textContent);
      $("copyRecipeBtn").textContent = "COPIED";
      setTimeout(() => {
        $("copyRecipeBtn").textContent = "COPY SNIPPET";
      }, 1500);
    } catch {
      $("copyRecipeBtn").textContent = "DONE";
    }
  });

  // Tab 01 events
  $("calDateInput").addEventListener("input", updateCalendarTab);
  $("calTzInput").addEventListener("change", updateCalendarTab);
  $("calPresetRow")
    .querySelectorAll(".chip-btn")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        $("calPresetRow")
          .querySelectorAll(".chip-btn")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        $("calDateInput").value = btn.getAttribute("data-date");
        updateCalendarTab();
      });
    });

  // Tab 02 events
  $("holCountrySelect").addEventListener("change", updateHolidaysTab);
  $("holYearInput").addEventListener("change", updateHolidaysTab);
  $("holFilterSelect").addEventListener("change", updateHolidaysTab);
  $("lunarDateInput").addEventListener("input", updateHolidaysTab);

  // Tab 03 events
  [
    "payYear",
    "payMonth",
    "payDayType",
    "taxForm",
    "taxYear",
    "taxMonth",
    "taxEFiling",
    "empSalary",
    "empHireDate",
    "empTermDate",
    "bankPrincipal",
    "bankRate",
    "bankConvention",
  ].forEach((id) => {
    $(id).addEventListener("input", updateEnterpriseTab);
    $(id).addEventListener("change", updateEnterpriseTab);
  });

  // Tab 04 events
  $("recipeSelector")
    .querySelectorAll(".chip-btn")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        $("recipeSelector")
          .querySelectorAll(".chip-btn")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeRecipeKey = btn.getAttribute("data-recipe");
        updateRecipeTab();
      });
    });
  $("liveParseInput").addEventListener("input", updateRecipeTab);
}

wireEvents();
updateLiveClock();
setInterval(updateLiveClock, 1000);
updateCalendarTab();
updateHolidaysTab();
updateEnterpriseTab();
updateRecipeTab();
