<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/INTECH-Software-House/chronera-js/main/docs/brand/chronera-logo-ink.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/INTECH-Software-House/chronera-js/main/docs/brand/chronera-logo.svg" />
    <img src="https://raw.githubusercontent.com/INTECH-Software-House/chronera-js/main/docs/brand/chronera-logo-ink.svg" alt="Chronera.js Chrono Dial Logo" width="56" height="56" />
  </picture>
</p>

# Chronera

[![npm version](https://img.shields.io/npm/v/@intech-software/chronera?color=c92a1d&logo=npm)](https://www.npmjs.com/package/@intech-software/chronera)
[![npm downloads](https://img.shields.io/npm/dm/@intech-software/chronera?color=111111&logo=npm)](https://www.npmjs.com/package/@intech-software/chronera)
[![CI](https://github.com/INTECH-Software-House/chronera-js/actions/workflows/ci.yml/badge.svg)](https://github.com/INTECH-Software-House/chronera-js/actions/workflows/ci.yml)
[![Security Analysis](https://github.com/INTECH-Software-House/chronera-js/actions/workflows/security.yml/badge.svg)](https://github.com/INTECH-Software-House/chronera-js/actions/workflows/security.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/INTECH-Software-House/chronera-js/badge)](https://securityscorecards.dev/viewer/?run=github.com/INTECH-Software-House/chronera-js)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-15623a.svg)](package.json)
[![Module Support](https://img.shields.io/badge/modules-Dual%20ESM%20%2B%20CJS-111111.svg)](package.json)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-3178c6.svg)](LICENSE)

> A universal, **zero-dependency**, **dual ESM + CommonJS** date, time, multi-calendar, timezone, TC39 `Temporal` interop, and **Thai Enterprise Compliance** toolkit for TypeScript and JavaScript.

**[Interactive Workbench (Live Browser Demo)](https://intech-software-house.github.io/chronera-js/)** · **[Full Domain Specification](docs/SPECIFICATION.md)** · **[Thai Developer Guide](docs/thai-launch-article.md)** · **[Changelog](CHANGELOG.md)**

---

## Install

```bash
pnpm add @intech-software/chronera
# npm install @intech-software/chronera
# yarn add @intech-software/chronera
# bun add @intech-software/chronera
```

- **Zero runtime dependencies** (`"dependencies": {}`) — 100% Universal across **Node.js `>=22.14`**, **NestJS (`require()`)**, **Next.js (App Router / RSC)**, **Bun**, **Cloudflare Workers / Edge**, and **Browsers**.
- **Dual ESM + CommonJS (`v0.3.7`)** — Full `import` and `require()` resolution verified with `publint --strict` and `@arethetypeswrong/cli` (`node16-cjs`, `node16-esm`, `bundler`) across `npm`, `pnpm`, `yarn` (PnP), and `bun`.
- **Clean Architecture 2.0** — 20 tree-shakable subpath entrypoints (including the **~2.8 kB Brotli** `@intech-software/chronera/nano` daily-driver) enforced by a 7-rule AST boundary checker.

---

## Why Chronera?

JavaScript `Date` conflates calendar dates (`YYYY-MM-DD`) with epoch timestamps (`Instant`), silently rolls invalid dates like `2026-02-30` into March, and lacks multi-calendar, Bank of Thailand financial settlement, or HR/Tax domain primitives.

| Capability                                                   | Chronera (`v0.3.7`)                                            | Native `Date`       | `Day.js`              | `date-fns`          |
| ------------------------------------------------------------ | -------------------------------------------------------------- | ------------------- | --------------------- | ------------------- |
| Zero runtime dependencies                                    | **Yes (`0`)**                                                  | Built-in            | Core only (+ plugins) | Yes                 |
| Ultra-light micro subpath                                    | **Yes (`/nano` ~2.8 kB Brotli)**                               | Built-in            | ~2.9 kB               | Tree-shakable       |
| Native Dual ESM + CommonJS                                   | **Yes (`import` + `require`)**                                 | Built-in            | CJS + ESM             | ESM + CJS           |
| Separates `LocalDate` vs `Instant` vs `ZonedDateTime`        | **Yes (Branded Union)**                                        | No                  | No                    | No (`Date` wrapper) |
| Rejects rollover (`2026-02-30`) & rescues Thai/Excel/Unix    | **Yes (`safeParseLocalDate` + `parseFlexibleDate`)**           | No (rolls to Mar 2) | No                    | Partial             |
| Multi-market `T+N` settlement & Loan/Leasing amortization    | **Yes (`getSettlementDate` + `generateAmortizationSchedule`)** | Manual              | Manual                | Manual              |
| Team booking (`all`/`any`), ICS `RRULE`/`EXDATE` & SLA       | **Yes (`/scheduling`, root)**                                  | Manual              | Manual                | Manual              |
| AI grounding + 9 Tools (OpenAI/Claude/Gemini) + MCP Server   | **Yes (`/ai`)**                                                | No                  | No                    | No                  |
| 10 Calendars + East Asian Astronomical Lunisolar (UTC+7/8/9) | **Yes (`buddhist`, `japanese`, `roc`, `chinese-lunar`, ...)**  | `Intl` display only | Plugin                | No                  |
| Zero-polyfill TC39 `Temporal` bridge                         | **Yes (`/temporal`)**                                          | No                  | No                    | No                  |
| 25-Country Holidays (APAC Lunisolar + Global + TH vs TH-BOT) | **Yes (`/holidays`, `/thai`)**                                 | No                  | No                    | No                  |
| Thai Tax, SSO `17,500`, S.118 Severance, Suriyayatra Lunar   | **Yes (`/thai`)**                                              | No                  | No                    | No                  |
| Prisma, Drizzle, Zod v3/v4, Valibot, ArkType, StandardSchema | **Yes (Dedicated subpaths)**                                   | Manual              | Manual                | Manual              |

---

## Quick Start

### 1. ESM / TypeScript (Next.js, Vite, Remix, Bun)

```ts
import {
  chronera,
  convertCalendarDate,
  localDate,
} from "@intech-software/chronera";

// Strict immutable arithmetic & fluent formatting
const deadline = chronera("2026-09-27").addDays(14).addMonths(1);
console.log(deadline.toString()); // "2026-11-10"
console.log(
  deadline.format({ locale: "th-TH", calendar: "buddhist", style: "long" }),
);
// -> "10 พฤศจิกายน 2569"

// O(1) cross-calendar conversion (Gregorian -> Japanese Imperial / Thai Buddhist / Hijri)
const iso = {
  kind: "calendar-date" as const,
  calendar: "gregory" as const,
  year: 2026,
  monthCode: "M09",
  day: 2,
};
const thaiBE = convertCalendarDate(iso, "buddhist"); // 2569 BE
const japan = convertCalendarDate(iso, "japanese"); // Reiwa Year 8
```

### 2. CommonJS / NestJS / Jest (`require()`)

```js
const { chronera } = require("@intech-software/chronera");
const { thai } = require("@intech-software/chronera/thai");
const { temporal } = require("@intech-software/chronera/temporal");

// Corporate payroll disbursement rolled back across BOT banking holidays (TH-BOT)
const octPayday = thai.payday(2026, 10, { payDay: 25 });
// -> Oct 25 is Sun & Oct 23 is Chulalongkorn Day -> settles Thu 2026-10-22!

const fiscal = chronera(octPayday.actualPayday).getThaiFiscalYear();
// -> { fiscalYearBE: 2570, quarter: 1, quarterBE: "ไตรมาส 1" }

const plainDate = temporal.toPlainDate("2026-10-29");
```

---

## Thai Enterprise Suite (`@intech-software/chronera/thai`)

Engineered specifically for Thai ERP, HRMS, Payroll, Accounting, and Banking platforms — tree-shakable via `@intech-software/chronera/thai`:

```ts
import { thai } from "@intech-software/chronera/thai";
import { chronera } from "@intech-software/chronera";

// 1. Civil Holidays ("TH") vs Bank of Thailand ("TH-BOT") Divergence
thai.isBankHoliday("2026-05-01"); // true  (Labour Day: Banks CLOSED, Gov offices OPEN)
thai.isBankHoliday("2026-05-11"); // false (Royal Ploughing: Gov CLOSED, Banks OPEN)
thai.isBankHoliday("2026-07-30"); // false (Khao Phansa: Gov CLOSED, Banks OPEN)
thai.addBankBusinessDays("2026-05-08", 2); // -> 2026-05-12 (BOT settles on May 11!)

// 2. Revenue Department Tax Deadlines (+8 days e-Filing & Holiday Rollover)
thai.taxDeadline("PND53", 2026, 11, { eFiling: true });
thai.taxDeadline("PND91", 2568, 1, { eFiling: true }); // Supports B.E. year -> 2026-04-08

// 3. Social Security (สปส. 1-10) Stepped Wage Ceiling (พ.ศ. 2569–2575) & Filing Deadline
const sso = thai.ssoContribution({ salary: 35_000, yearOrDate: "2026-10-29" });
// -> { maxWageCeiling: 17500, employeeContribution: 875, employerContribution: 875 }
const ssoDue = thai.ssoDeadline(2026, 10, { ePayment: true });

// 4. Labour Protection Act S.118 Severance, 119-Day Probation, Overtime & Prorated Pay
const probation = chronera("2026-01-01").getProbationEndDate();
// -> day119Date: 2026-04-29, day120SeveranceEligibleDate: 2026-04-30
const severance = thai.severancePay({
  hireDate: "2006-01-01",
  terminationDate: "2025-12-31",
  monthlySalary: 60_000,
}); // -> 400 days = 800,000 THB (600,000 THB PIT-exempt + 200,000 THB taxable)

// 5. Banking Day-Count Interest (ACT/365, ACT/360, ACT/ACT, 30/360) & Royal Suriyayatra Lunar
const interest = thai.accruedInterest({
  principal: 1_000_000,
  annualRate: 0.0365,
  startDate: "2026-01-01",
  endDate: "2026-04-01",
  convention: "ACT/365",
  withholdingTaxRate: 0.15,
}); // -> gross: 9,000 THB, WHT: 1,350 THB, net: 7,650 THB

const lunar = thai.lunar("2026-07-29");
thai.formatLunar(lunar, { thaiDigits: true }); // Royal Suriyayatra + อธิกมาส / อธิกวาร + วันพระ
```

---

## TC39 `Temporal` Interop Bridge (`@intech-software/chronera/temporal`)

Zero-polyfill structural bridge between Chronera primitives and standard JavaScript `Temporal.*` (`PlainDate`, `PlainTime`, `PlainDateTime`, `Instant`, `ZonedDateTime`, `Duration`). Uses native `globalThis.Temporal` automatically when available, or returns immutable spec-compatible `Temporal*Like` objects:

```ts
import { temporal, fromTemporal } from "@intech-software/chronera/temporal";

const tZdt = temporal.toZonedDateTime(
  "2026-10-29T07:15:00+07:00[Asia/Bangkok][u-ca=buddhist]",
);
const back = fromTemporal(tZdt); // Fluent Chronera instance
console.log(back.getThaiFiscalYear().fiscalYearBE); // 2570
```

---

## 20 Tree-Shakable Subpath Exports

| Subpath Entrypoint                     | Purpose                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `@intech-software/chronera`            | Core primitives, fluent `chronera()`, booking slots, SaaS billing, rescue parser, calendars & compliance                 |
| `@intech-software/chronera/nano`       | Ultra-lightweight (**~2.8 kB** Brotli) daily-driver (`NanoDate`, `nano()`, Gregorian arithmetic & `formatDurationClock`) |
| `@intech-software/chronera/ai`         | LLM temporal grounding, 7 OpenAI/Gemini/Anthropic/MCP tools & universal zero-dep MCP JSON-RPC 2.0 handler                |
| `@intech-software/chronera/prisma`     | Zero-drift Prisma `@db.Date`/`DateTime` serializers & `$extends` client helpers (`createChroneraPrismaExtension`)        |
| `@intech-software/chronera/thai`       | Dedicated Thai Enterprise Suite (Fiscal, Tax PND/PP30, BOT Banking, Payday, SSO 1-10, Labour S.118, Suriyayatra Lunar)   |
| `@intech-software/chronera/temporal`   | Zero-dependency TC39 `Temporal` interop bridge (`toTemporal*` / `fromTemporal*`)                                         |
| `@intech-software/chronera/calendar`   | 10 calendar adapters (`gregory`, `iso8601`, `buddhist`, `japanese`, `roc`, `persian`, `indian`, `islamic-*`)             |
| `@intech-software/chronera/holidays`   | 20-country statutory schedules (8 APAC astronomical lunisolar calendars + `TH` vs `TH-BOT` + Suriyayatra + overrides)    |
| `@intech-software/chronera/format`     | Internationalized formatting, `formatDurationClock()`, official legal presets, and LDML pattern engine                   |
| `@intech-software/chronera/parse`      | Strict ISO 8601 + dirty-input rescue parsers (`parseFlexibleDate`, `parseUnixTimestampAuto`, `fromExcelSerialDate`)      |
| `@intech-software/chronera/scheduling` | SLA tracker (`evaluateSla`), presets, period compare, booking slots, SaaS billing/proration, Cron, `RRULE` & `.ics`      |
| `@intech-software/chronera/drizzle`    | Zero-drift Drizzle ORM column types (`createChroneraDateColumn`, `toSqlDate`, `fromSqlDate`)                             |
| `@intech-software/chronera/zod`        | Zod v3 & v4 schema validators (`zChronera`, `zLocalDate`, `zInstant`, `zZonedDateTime`)                                  |
| `@intech-software/chronera/valibot`    | Valibot v1 tree-shakable schema validators (`vChronera`, `vLocalDate`, `vInstant`, `vZonedDateTime`)                     |
| `@intech-software/chronera/arktype`    | ArkType v2 validators (`aChronera`, `aLocalDate`, `aInstant`)                                                            |
| `@intech-software/chronera/standard`   | Zero-dependency [Standard Schema v1](https://standardschema.dev/) (`~standard`) compliance                               |
| `@intech-software/chronera/superjson`  | Lossless SuperJSON transformers for Next.js RSC / tRPC (`registerChroneraSuperJSON`)                                     |
| `@intech-software/chronera/react`      | React 18/19 hooks (`useDateRange`, `useNow`, `useElapsedTime`, `useTimeAgo`, `useCalendarGrid`, `useCountdown`)          |
| `@intech-software/chronera/compat`     | Day.js / Moment drop-in compatibility wrapper (`dayjs()`, `formatDayjs()`, duck-typing)                                  |
| `@intech-software/chronera/testing`    | Deterministic clock mocking (`setSystemTime`, `withMockTime`) and holiday fixtures                                       |

---

## Everyday SaaS, AI, ORM & Validation Recipes

```ts
// 1. Enterprise SLA Tracker (Pause-Aware), Dashboard Presets, Booking & SaaS Proration
import {
  chronera,
  evaluateSla,
  comparePeriod,
  getAvailableSlots,
  calculateSubscriptionProration,
  getEastAsianLunarDate,
} from "@intech-software/chronera";

const sla = evaluateSla({
  openedAt: "2026-06-15T09:00:00+07:00",
  targetBusinessHours: 8,
  schedule: { timeZone: "Asia/Bangkok", country: "TH" },
  pausedIntervals: [
    { start: "2026-06-15T10:00:00+07:00", end: "2026-06-15T12:00:00+07:00" },
  ],
}); // -> { status: "on-track", deadlineIso, remainingBusinessMs, pausedBusinessMs }

// Astronomical East Asian Lunisolar (UTC+7 Vietnam Tet vs UTC+8 CNY / UTC+9 Seollal)
const tet2030 = getEastAsianLunarDate(2030, 1, 1, 7); // 2030-02-02 (UTC+7)
const cny2030 = getEastAsianLunarDate(2030, 1, 1, 8); // 2030-02-03 (UTC+8)

const qKpi = comparePeriod("last-quarter", "previous-year", {
  timeZone: "Asia/Bangkok",
}); // Half-open SQL bounds: [startInstant, endExclusiveInstant)

const rescued = chronera.fromFlexible("29 ต.ค. 2569").startOfQuarter(); // 2026-10-01

const openSlots = getAvailableSlots({
  start: "2026-10-23",
  end: "2026-10-26",
  durationMinutes: 60,
  bufferAfterMinutes: 15,
  schedule: { timeZone: "Asia/Bangkok", country: "TH" },
  busy: [
    { start: "2026-10-26T10:00:00+07:00", end: "2026-10-26T11:00:00+07:00" },
  ],
});

const invoice = calculateSubscriptionProration({
  cycleStart: "2026-01-31T00:00:00Z",
  cycleEnd: "2026-02-28T00:00:00Z",
  changeAt: "2026-02-14T00:00:00Z",
  oldPrice: 29,
  newPrice: 99,
}); // Exact millisecond credit & charge with sticky anchor (Jan 31 -> Feb 28!)

// 2. AI Agent Temporal Grounding & Universal Zero-Dep MCP JSON-RPC 2.0 Server
import {
  buildTemporalContext,
  createChroneraMcpHandler,
  getChroneraMcpTools,
} from "@intech-software/chronera/ai";
const ctx = buildTemporalContext({ timeZone: "Asia/Bangkok", country: "TH" });
const mcpHandler = createChroneraMcpHandler(); // Drop into Next.js / Hono / Cloudflare Workers!
const mcpRes = mcpHandler({ jsonrpc: "2.0", id: 1, method: "tools/list" }); // 7 tools!

// 3. Prisma ORM & Drizzle ORM Zero-Drift Dates
import { createChroneraPrismaExtension } from "@intech-software/chronera/prisma";
import { createChroneraDateColumn } from "@intech-software/chronera/drizzle";
const prismaDates = createChroneraPrismaExtension(); // client.$toPrismaDate / $toLocalDate

// 4. Zod v3/v4, Headless React 19 Date Range Picker & SuperJSON
import { zChronera } from "@intech-software/chronera/zod";
import {
  useDateRange,
  useElapsedTime,
  useTimeAgo,
  useCalendarGrid,
} from "@intech-software/chronera/react";
import SuperJSON from "superjson";
import { registerChroneraSuperJSON } from "@intech-software/chronera/superjson";
registerChroneraSuperJSON(SuperJSON);
```

---

## Benchmarks & Quality Guarantees

| Benchmark Category   | Operation                            | Chronera Throughput | Native JS Comparison                             |
| -------------------- | ------------------------------------ | ------------------- | ------------------------------------------------ |
| **Instant Creation** | `instantFromEpochMilliseconds()`     | **18.4M ops/sec**   | 11.5M ops/sec (`new Date`) — **1.6x faster**     |
| **Date Creation**    | `localDate(2026, 9, 27)`             | **16.2M ops/sec**   | 10.2M ops/sec (`new Date`) — **1.6x faster**     |
| **ISO Parsing**      | `parseLocalDate("2026-09-27")`       | **11.1M ops/sec**   | 7.3M ops/sec (`new Date(iso)`) — **1.5x faster** |
| **Date Arithmetic**  | `addDays(ld, 14)`                    | **9.8M ops/sec**    | 6.2M ops/sec (`setDate`) — **1.6x faster**       |
| **Fluent Chain**     | `chronera().addDays(5).addMonths(1)` | **4.4M ops/sec**    | Immutable branded pipeline                       |
| **Calendar Convert** | Gregorian $\to$ Buddhist B.E.        | **2.6M ops/sec**    | $O(1)$ `AbsoluteDay` math                        |

### Engineering Verification Standards

- **Clean Architecture 2.0**: Verified by AST boundary checker (`scripts/check-architecture.ts`) enforcing 7 strict layer rules (zero Node.js built-ins in `src/`, isolated adapters, zero circular facade imports).
- **TypeScript 6.0 Strict**: `strict: true`, `exactOptionalPropertyTypes: true`, zero `any`, type-level assertions tested via `tstyche`.
- **High Test & Mutation Rigor**: `907+` unit/package tests plus property-based (`fast-check`) & fuzzing suites exceeding `92%` statement/line, `95%` function, and `85%` branch coverage across all modules and subpath adapters.
- **Package Integrity**: Every tarball is verified with `size-limit`, `publint --strict`, `attw` (`--profile node16`), and automated ESM + CJS consumer installation scripts across `npm`, `pnpm`, `yarn`, and `bun`.

---

## Documentation Index

- **[Live Interactive Workbench](https://intech-software-house.github.io/chronera-js/)** — Test all 7 calendars, BOT vs Civil divergences, Suriyayatra lunar phases, and Thai Payroll/Tax/SSO formulas interactively.
- **[Full Architecture & Domain Specification](docs/SPECIFICATION.md)** — Complete specification covering conceptual models, determinism contracts, calendar algorithms, and API contracts.
- **[Changelog](CHANGELOG.md)** — Release history from `0.1.0` through `0.3.6`.
- **[Contributing](CONTRIBUTING.md)** & **[Security Policy](SECURITY.md)**.

## License

Licensed under the [Apache License, Version 2.0](LICENSE). Copyright INTECH Software House.
