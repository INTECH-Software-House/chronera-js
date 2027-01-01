# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- **DST-Safe Recurring iCalendar (`TZID`) Expansion (`src/operations/icalendar.ts`, `src/operations/rrule.ts`, #53 / #54)**:
  - Preserves local wall-clock time across DST spring-forward and fall-back transitions (including half-hour shifts like `Australia/Lord_Howe` and extreme `UTC+14` `Pacific/Kiritimati` boundaries) when expanding recurring `TZID` `VEVENT` schedules, matching `EXDATE` exclusions and UTC `UNTIL` bounds accurately, resolving fall-back folds consistently to the earlier instant, and skipping non-existent spring-forward times without consuming `COUNT`.

### Changed

- **Ecosystem Dependencies & Security Hardening (`package.json`, `pnpm-workspace.yaml`, `.github/dependabot.yml`)**:
  - Updated `arktype` to `^3.0.11` and widened optional `peerDependencies.arktype` to `"^2.0.0 || ^3.0.0"` for warning-free ArkType v2 & v3 consumer support.
  - Updated `superjson` lockfile to `2.2.7` and documented Dependabot `tstyche` major ignore (`>=8` requires Node `>=24`, keeping `engines.node >= 22.14.0` support intact).
  - Resolved 5 transitive devDependency advisories (`GHSA-2xrw-5p2q-h55j` `js-yaml >=4.3.3`, `GHSA-p9q2-3w37-w9wr` / `GHSA-69rp-mmxg-f33g` / `GHSA-x3pc-7mcg-p4r2` `minimatch >=11.0.25` & `@isaacs/nonrecursive-glob-match >=1.1.11`), returning `pnpm audit --audit-level=low` to `0 vulnerabilities`.

## [0.3.7] - 2026-12-27

### Added

- **Multi-Market Cross-Border Settlement & Loan/Installment Amortization Engines (`src/operations/joint-settlement.ts`, `src/operations/amortization.ts`, `/scheduling`, `/thai`, root)**:
  - Introduces joint multi-calendar business day evaluation (`isJointBusinessDay`, `addJointBusinessDays`, `diffInJointBusinessDays`, `adjustJointBusinessDate`, `getJointHolidaysOnDate`, `getJointHolidays`, and `getSettlementDate`) supporting cross-border `T+0`/`T+1`/`T+2`/`T+N` settlement across multiple statutory/bank calendars simultaneously (e.g., `["US", "TH-BOT"]`, `["US", "SA"]` honoring mixed Fri/Sat + Sat/Sun weekends) with a complete skipped-day holiday/weekend audit trail.
  - Introduces penny-reconciled `generateAmortizationSchedule()` (plus `thai.settlement()` and `thai.amortization()` defaults on `TH-BOT` + `ACT/365F` + `modified-following`) supporting `"annuity"` (reducing-balance PMT), `"flat-rate"` (Thai hire-purchase / auto leasing), and `"interest-only"` (bullet / bond coupon) schedules across `monthly`, `quarterly`, `semiannual`, and `annual` frequencies with sticky end-of-month clamping and exact minor-unit final-installment reconciliation.
- **Multi-Resource Team Booking & RFC 5545 `.ics` Recurrence/EXDATE Free-Busy Engine (`src/operations/booking-slots.ts`, `src/operations/icalendar.ts`, `/scheduling`, root)**:
  - Introduces `findTeamAvailableSlots()` supporting both collective intersection (`mode: "all"`) and round-robin pooled dispatch (`mode: "any"` with per-slot `availableResourceIds`) across independent IANA timezones, working shifts, statutory holidays, buffers, and busy intervals.
  - Upgrades `generateICS()` and `parseICS()` with full `EXDATE`, `VALARM` (isolated from parent `VEVENT` properties), `TRANSP` (`OPAQUE` / `TRANSPARENT`), and `TZID` wall-clock round-trip support, and adds `expandIcsEvents()` + `icsToBusyIntervals()` so recurring `.ics` calendar feeds plug directly into `getAvailableSlots()` and `findTeamAvailableSlots()`.
- **Global 25-Country Holiday Expansion, Google Gemini AI SDK Tools, MCP Tools #8–#9 & Natural Language Date Ranges**:
  - Expands built-in national/banking holiday calendars from 20 to **25 countries** by adding **Canada (`CA` — Victoria Day, Truth & Reconciliation)**, **Switzerland (`CH` — SIX/Zurich banking)**, **Netherlands (`NL` — Koningsdag Sunday shift)**, **Brazil (`BR` — Carnaval, Corpus Christi, Consciência Negra)**, and **New Zealand (`NZ` — gazetted Matariki 2022–2035 & Mondayisation)**.
  - Upgrades `@intech-software/chronera/ai` with `getChroneraGeminiTools()` (`@google/genai` `functionDeclarations` schema), Tool #8 `chronera_settlement_date`, Tool #9 `chronera_team_slots` (now **9 deterministic AI tools** across OpenAI, Anthropic, Gemini, and MCP JSON-RPC 2.0 `0.3.7`).
  - Introduces `parseNaturalDateRange()` and `safeParseNaturalDateRange()` in `src/operations/natural-language.ts` supporting EN & TH queries (`"Q1 2026"`, `"ไตรมาส 2 ปี 2569"`, `"H1 2026"`, `"last 14 days"`, `"30 วันล่าสุด"`, `"สัปดาห์หน้า"`, `"ตั้งแต่ 1 ม.ค. 2569 ถึง 15 ม.ค. 2569"`, `"from 2026-01-10 to 2026-01-20"`, `MTD`/`QTD`/`YTD`).

### Fixed & Verified

- **Root Holiday Calendar Export Parity (`src/index.ts`)**:
  - Restored root re-exports for `malaysiaHolidays`, `indonesiaHolidays`, `vietnamHolidays`, `philippinesHolidays`, and `southKoreaHolidays` alongside the 5 new `v0.3.7` country calendars (`canadaHolidays`, `switzerlandHolidays`, `netherlandsHolidays`, `brazilHolidays`, `newZealandHolidays`).

## [0.3.6] - 2026-12-24

### Added

- **Astronomical East Asian Lunisolar Engine (`src/core/chinese-lunar.ts`) & 8-Country APAC Holiday Upgrade**:
  - Introduces pure, zero-dependency astronomical lunisolar math (`getEastAsianLunarDate`, `getEastAsianSolarTermDate`, `getEastAsianLunarYearMonths` exported from root and `@intech-software/chronera/holidays`) implementing Meeus Ch. 25 apparent solar longitude, Ch. 49 true new moons, Espenak & Meeus Delta-T polynomials, and the official GB/T 33661 no-major-solar-term leap-month rule across `UTC+7` (Vietnam), `UTC+8` (CN/HK/TW/SG/MY/ID), and `UTC+9` (KR) — accurately resolving meridian-sensitive splits such as the `2030` Tết (`2030-02-02`) vs CNY/Seollal (`2030-02-03`) boundary and `2027-02-06` `23:56 CST` CNY.
  - Introduces `LunarHolidayRule` (`type: "lunar"`) and `SolarTermHolidayRule` (`type: "solar-term"`) in `src/holidays/rules/lunar-rule.ts` with full weekend observed-roll & collision cascade support.
  - Upgrades **8 APAC statutory calendars (`CN`, `HK`, `TW`, `SG`, `MY`, `ID`, `VN`, `KR`)** with authentic movable lunisolar and solar-term holidays: Chinese New Year / Tết / Seollal, Qingming (`15°`), Dragon Boat, Mid-Autumn / Chuseok, Vesak (SG/MY/ID), Buddha's Birthday (HK/KR), Hung Kings' Commemoration (VN), and Chung Yeung (HK).
- **Enterprise SLA Deadline & Pause-Aware Tracker (`src/operations/sla-tracker.ts`, `/scheduling`, root)**:
  - Introduces `evaluateSla()` calculating working-time deadlines, elapsed/remaining/paused/breached milliseconds, percent consumed, and `"on-track" | "at-risk" | "breached" | "met"` status while honoring custom working shifts, weekends, 20-country statutory/bank holidays, and customer-pending `pausedIntervals` (crediting only working time paused).
- **Universal Zero-Dependency MCP JSON-RPC 2.0 Handler & 7th AI Tool (`@intech-software/chronera/ai`)**:
  - Adds `chronera_evaluate_sla` to `getChroneraAiTools()`, `getChroneraAnthropicTools()`, `getChroneraMcpTools()`, and `executeChroneraToolCall()` (now 7 deterministic AI tools).
  - Adds `handleChroneraMcpRequest()` and `createChroneraMcpHandler()` implementing Model Context Protocol JSON-RPC 2.0 (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`, and standard `-32600` / `-32601` / `-32602` error envelopes) with zero dependencies across Next.js Route Handlers, Cloudflare Workers, Hono, Express, Bun, and browsers.
- **Live Workbench 20-Country APAC Inspector (`docs/`)**:
  - Upgraded the Swiss Horology Interactive Workbench (`v0.3.6`) with a 20-country holiday & East Asian lunisolar telemetry selector in Tab 02 and live `evaluateSla` + MCP JSON-RPC 2.0 recipes in Tab 04.

### Fixed & Verified

- **High Severity Security Alert Remediation (`pnpm-workspace.yaml`)**:
  - Resolved Dependabot High alert `GHSA-mc5p-3gj7-h877` (`es-toolkit >= 1.26.0 < 1.53.1` via `@commitlint/cli`) using `pnpm` override `>=1.53.1`, returning `pnpm audit --audit-level=low` to `0 vulnerabilities`.
- **Full Adapter & Subpath V8 Coverage Hardening (`tests/unit/adapters-full-coverage.test.ts`, `tests/unit/core/chinese-lunar.test.ts`, `tests/unit/operations/sla-tracker.test.ts`, `tests/unit/ai/ai.test.ts`)**:
  - Closed remaining V8 coverage gaps across `src/standard`, `src/testing`, `src/zod`, `src/core/chinese-lunar.ts`, `src/operations/sla-tracker.ts` (`100%` Stmts/Branch/Funcs/Lines), and `src/ai`, raising real unmasked coverage to `92.3%+` Statements, `85.8%+` Branches, `95.3%+` Functions, and `93.1%+` Lines across `117` test files (`907` tests).

## [0.3.5] - 2026-12-22

### Added

- **Dashboard Date Range Presets & KPI Period-over-Period Comparison (`src/operations/date-range-presets.ts`, `/scheduling`, root)**:
  - Introduces `getDateRangePreset()` covering 16 standard BI/analytics presets (`"today"`, `"yesterday"`, `"last-7-days"`, `"last-30-days"`, `"last-90-days"`, `"this-week"`, `"last-week"`, `"this-month"`, `"last-month"`, `"this-quarter"`, `"last-quarter"`, `"mtd"`, `"qtd"`, `"ytd"`, `"this-thai-fiscal-year"`, `"last-thai-fiscal-year"`) returning exact civil dates AND timezone-aware half-open SQL boundaries (`[startInstant, endExclusiveInstant)`).
  - Introduces `comparePeriod()` supporting `"previous-period"` (calendar-aligned for month/quarter/fiscal-year and equal-day-count for rolling/custom ranges) and `"previous-year"` (with Feb 29 leap-year clamping).
- **Fluent Daily-Driver Ergonomics (`src/chronera.ts`, `src/index.ts`) & Headless React Date Picker (`@intech-software/chronera/react`)**:
  - Adds `.startOfWeek()`, `.endOfWeek()`, `.startOfQuarter()`, `.endOfQuarter()`, `.isToday()`, `.isYesterday()`, `.isTomorrow()`, `.isPast()`, `.isFuture()`, `.isSameMonth()`, `.isSameYear()`, `.clamp(min, max)` on `Chronera`, plus `chronera.min()`, `chronera.max()`, and tree-shaken root rescue constructors `chronera.fromFlexible()`, `chronera.fromExcel()`, `chronera.fromUnixAuto()` (plus standalone `chroneraFromFlexible`, `chroneraFromExcel`, `chroneraFromUnixAuto`) without bloating subpath adapter bundles.
  - Adds headless `useDateRange()` React hook (`src/react/index.ts`) supporting built-in presets, `minDate` / `maxDate`, `disableWeekends`, and statutory `disabledHolidays` blocking.
- **ASEAN + South Korea 20-Country Holiday Expansion (`src/holidays/countries/`)**:
  - Expands built-in holiday coverage from 15 to **20 countries** by adding **Malaysia (`MY`)**, **Indonesia (`ID`)**, **Vietnam (`VN`)**, **Philippines (`PH`)**, and **South Korea (`KR`)** with statutory solar, floating, Easter, Hijri, and substitute-day rules.
- **Multi-Provider AI SDK & MCP Support (`@intech-software/chronera/ai`)**:
  - Adds `getChroneraAnthropicTools()` (`input_schema`) and `getChroneraMcpTools()` (`inputSchema` for Model Context Protocol `tools/list`), plus 2 new deterministic AI tools: `chronera_date_range_preset` and `chronera_convert_calendar` (now 6 tools total).

### Fixed & Verified

- **Proxy / Deep-Clone Interoperability Fix on `Chronera` (`src/chronera.ts`)**:
  - Replaced ES private slot `#value` with `private readonly _value` + `Object.freeze(this)` so deep-cloning / proxy libraries (`ArkType`, `Vue`, `Immer`, test matchers) work directly on `Chronera` instances without throwing `TypeError: Cannot read private member #value`.
- **Eliminated V8 Coverage Blind Spot (`vitest.config.ts`) & Adapter Coverage Hardening**:
  - Narrowed V8 coverage exclusions from `"src/**/index.ts"` to only true re-export barrels, exposing real coverage across all 16 subpath implementation files (`src/valibot/index.ts`, `src/arktype/index.ts`, `src/drizzle/index.ts`, `src/thai/index.ts`, `src/ai/index.ts`, `src/nano/index.ts`, `src/prisma/index.ts`, `src/react/index.ts`, etc.) and added full adapter test coverage (`115` test files, `896` tests).
- **Security Audit & Dependency Hygiene (`pnpm-workspace.yaml`, `package.json`, `.github/workflows/pages.yml`)**:
  - Resolved `GHSA-rfgr-cjwv-66j6` (`semver < 7.8.6` ReDoS in devDependencies) via `pnpm` override (`>=7.8.6`), returning `pnpm audit --audit-level=low` to `0 vulnerabilities`, and applied all 6 open Dependabot updates (`actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`, `@types/node@26.6.12`, `valibot@1.6.0`, `@playwright/test@1.66.0`).

## [0.3.4] - 2026-12-16

### Added

- **Ultra-Lightweight `@intech-software/chronera/nano` Micro-Subpath (`2.81 kB` Brotli, Zero-Weight Core)**:
  - Introduces `NanoDate` & `nano()` fluent chainable immutable wrapper plus `parseIsoDate`, `safeParseIsoDate`, `addDays`, `subtractDays`, `addMonths`, `addYears`, `diffInDays`, `startOfMonth`, `endOfMonth`, `isBefore`, `isAfter`, `isSameDay`, `isWeekend`, `isGregorianLeapYear`, `daysInGregorianMonth`, and `formatDurationClock` strictly isolated from holiday/multi-calendar/Thai tax trees.
- **Zero-Boilerplate Booking, SaaS Billing & Rescue Engines (`/scheduling`, `/parse`, root)**:
  - **Booking & Availability Engine (`src/operations/booking-slots.ts`)**: `getAvailableSlots()` and $O(N \log N)$ `mergeBusyIntervals()` supporting multi-shift schedules, lunch breaks, static/country holiday awareness (`TH`, `TH-BOT`, etc.), lead times, preparation/cleanup buffers, and max slot caps.
  - **SaaS Billing, Cycle Window, Proration & Quota Reset (`src/operations/billing-cycles.ts`)**: `nextBillingDate()`, `getBillingCycleWindow()`, `calculateSubscriptionProration()`, and timezone-aware `getQuotaResetWindow()` with sticky end-of-month clamping (`Jan 31 -> Feb 28 -> Mar 31`).
  - **Universal Dirty-Input Rescue Parser (`src/parse/parse-flexible.ts`)**: `parseFlexibleDate()`, `safeParseFlexibleDate()`, `parseUnixTimestampAuto()` (seconds vs milliseconds auto-detection), and `fromExcelSerialDate()` (1900 spreadsheet bug adjustment) handling messy `DD/MM/YYYY`, Thai Buddhist strings (`"29 ต.ค. 2569"`), SQL dates, and epoch inputs while still rejecting calendar rollover (`"2026-02-30"`).
- **AI Agent Grounding, Prisma Client Adapter & Clock/Elapsed Tools**:
  - **`@intech-software/chronera/ai` (`src/ai/index.ts`)**: `buildTemporalContext()` for hallucination-proof EN/TH system prompt blocks, `getChroneraAiTools()` OpenAI/Gemini/Anthropic JSON-Schema declarations, and deterministic `executeChroneraToolCall()` runner (`chronera_parse_date`, `chronera_business_day`, `chronera_find_available_slots`, `chronera_thai_compliance`).
  - **`@intech-software/chronera/prisma` (`src/prisma/index.ts`)**: Zero-drift `@db.Date` UTC-midnight serializers (`toPrismaDate`, `fromPrismaDate`), `DateTime` / `Instant` mappers, cursor SQL formatters (`formatPrismaSqlDate`, `formatPrismaSqlTimestamp`), and `$extends` client helper (`createChroneraPrismaExtension`).
  - **Clock Formatting & React Stopwatch (`src/format/format-duration-clock.ts`, `src/react/index.ts`)**: `formatDurationClock()` (`clock` / `compact` / `verbose`, EN/TH) across `/format`, `/nano`, & root, plus `useElapsedTime()` live hook for stopwatches and uptime counters.

### Fixed & Verified

- **Clean Architecture 2.0 & 20-Subpath Dual ESM + CJS Gate (`scripts/check-architecture.ts`, `scripts/verify-consumers.mjs`)**:
  - Updated Clean Architecture AST isolation rules for `/prisma` adapter and `/ai` + `/nano` subpaths across all 20 ESM+CJS package exports and verified zero open Dependabot security alerts.

## [0.3.3] - 2026-12-13

### Added

- **Native Dual ESM + CommonJS Package Distribution (`package.json`, `tsconfig.cjs.json`, `scripts/build-package.mjs`)**:
  - Emits full CommonJS mirrors (`./dist/cjs/*.js`, `./dist/cjs/*.d.ts`, and `dist/cjs/package.json` scoped `"type": "commonjs"`) alongside ESM (`./dist/*.js`, `./dist/*.d.ts`) across all **17 subpath exports** so `require("@intech-software/chronera")` and `require("@intech-software/chronera/thai")` work seamlessly in NestJS, Jest, and legacy CJS builds alongside ESM Next.js / Vite / Bun projects.
  - Upgraded `scripts/check-package.mjs` (`publint --strict` & `attw --profile node16`) and `scripts/verify-consumers.mjs` to verify both ESM `import` and CJS `require()` across `npm`, `pnpm`, `yarn` (PnP), and `bun`.
- **Swiss Typographic Live Interactive Workbench & GitHub Pages CI (`docs/`, `.github/workflows/pages.yml`)**:
  - Built a live, zero-dependency, non-AI Swiss Horology interactive workbench (`docs/index.html`, `docs/styles.css`, `docs/app.js`, `docs/chronera/`) with bilingual EN/TH switch, Paper/Ink contrast toggle, O(1) 7-calendar ledger, `TH` vs `TH-BOT` holiday divergence & Suriyayatra lunar inspector, interactive Thai Enterprise calculators (Payday, Revenue Tax, SSO 1-10, Labour Section 118, BOT Interest), and live ISO validation sandbox.
  - Added automated GitHub Pages deployment (`.github/workflows/pages.yml`), custom OpenGraph card (`docs/social-preview.svg`), concise high-converting `README.md`, extracted full `docs/SPECIFICATION.md`, and refreshed developer launch articles (`docs/devto-article.md`, `docs/reddit-post.md`, `docs/thai-launch-article.md`).

### Fixed & Verified

- **Test Coverage & Suite Rigor (`vitest.config.ts` Thresholds)**:
  - Raised global test coverage cleanly past all `vitest.config.ts` quality gates to `91.71%` Statements, `85.08%` Branches, `95.78%` Functions, and `92.49%` Lines across `105` test files (`858` tests) by adding comprehensive coverage tests for `DayjsCompat`, `relative-time`, `temporal`, `resolve-primitive`, `rrule`, `time-buckets`, `time-series`, `holidays`, `thai-fiscal`, `thai-banking`, and `Chronera`.
- **`formatZonedDateTime()` Default Pattern Fix (`src/operations/zoned-operations.ts`, `src/chronera.ts`)**:
  - Fixed a pattern token crash where `formatZonedDateTime(zdt)` and `chronera(...).toZoned(...).format()` without an explicit pattern threw `Unsupported or unknown pattern token: "VV"`. Default formatting now returns RFC 9557 IXDTF output cleanly, and locale/style options delegate through `formatDateTime` in the zoned timezone.
- **CI Workflow Cleanup**:
  - Removed obsolete one-off `scheduled-release*.yml` workflow files.

## [0.3.2] - 2026-12-10

### Added

- **Unlimited-Year Suriyayatra Buddhist Lunar Holidays (`src/core/thai-suriyayatra.ts` & `src/holidays/countries/th-lunar.ts`)**:
  - Extended Makha Bucha, Visakha Bucha, Asarnha Bucha, and Khao Phansa resolution beyond the `2020–2035` Royal Gazette table to ANY historical or future Gregorian year (e.g. `2036–2100+`) using O(1) Suriyayatra lunisolar canon math with automatic `อธิกมาส` (Adhikamasa) & `อธิกวาร` (Adhikavara) shifts.
- **Global Custom Holiday & Exclusion Overrides API (`src/holidays/registry.ts`, `@intech-software/chronera/holidays`, `@intech-software/chronera/thai`)**:
  - Added `registerCustomHolidays`, `excludeHolidays`, `clearCustomHolidays`, and `clearHolidayCache` (also exposed as `thai.registerHolidays`, `thai.excludeHolidays`, `thai.clearHolidays`) to inject extra Cabinet (มติ ครม.), Bank of Thailand (`TH-BOT`), or corporate holidays with automatic LRU cache invalidation.
- **Personal Income Tax Return Forms & Prorated Salary Engine (`src/operations/thai-fiscal.ts` & `src/operations/thai-labour.ts`)**:
  - Added `"PND90"` and `"PND91"` (ภ.ง.ด. 90 / ภ.ง.ด. 91 — March 31 paper / April 8 e-Filing + BE year normalization & holiday rollover) to `getTaxFilingDeadline`.
  - Added `calculateThaiProratedSalary` / `thai.proratedSalary` supporting `"calendar-30"` (Section 68 30-day divisor), `"actual-calendar-days"`, and `"business-days"` (respecting `"TH"` / `"TH-BOT"` holidays) for mid-month joiners and resignations.

### Changed & Fixed

- **Security & Dependabot Hygiene (`pnpm-workspace.yaml`, `package.json`, `.github/workflows/*.yml`)**:
  - Added `pnpm` security overrides (`cross-spawn@>=7.1.1`, `minimatch@>=11.0.10`) eliminating all 4 critical/high/low advisories (`pnpm audit --audit-level=low` reports zero known vulnerabilities).
  - Applied Dependabot updates `#40–#43`: `actions/setup-node` `v7.2.0`, `eslint` `10.15.0`, `lint-staged` `17.7.0`, and `@commitlint/config-conventional` `21.3.0`.
- **Tree-Shaking & Modular Adapter Bundle Slimming**:
  - Extracted shared `resolvePrimitiveInput` (`src/operations/resolve-primitive.ts`) and `collectPrimitiveConstraintIssues` (`src/operations/validate-schema-options.ts`) so primitive adapter entrypoints (`zLocalDate`, `zInstant`, `vLocalDate`, `aLocalDate`, `standardLocalDate`, Drizzle SQL serializers/instant config, `setSystemTime`, React `useCountdown`/`useBusinessHours`, and `toTemporal*`/`fromTemporal*`) tree-shake the `Chronera` facade completely (`42%–65%` smaller Brotli consumer bundles).
  - Decoupled `@intech-software/chronera/thai` from `world-locales` presets (`dist/thai/index.js` reduced to `~24.3 kB` Brotli despite new HR/Tax/Lunar engines), deduplicated Thai fixed/lunar holiday rules between `TH` and `TH-BOT`, and consolidated `temporal.ts` / `world-locales.ts` helpers cleanly.

## [0.3.1] - 2026-11-26

### Fixed

- **Multi-Holiday Substitution Collision Resolution (`src/holidays/registry.ts`)**:
  - Resolves observed holiday overlaps across multi-day weekend holidays and adjacent primary holidays in `resolveAnnualHolidays`.
  - Consecutive weekend holidays (e.g. Thailand Songkran Apr 14 Sat + Apr 15 Sun in `2029`, UK Christmas Dec 25 Sat + Boxing Day Dec 26 Sun in `2027`) now automatically roll to distinct Monday & Tuesday observed holidays instead of collapsing onto Monday.
  - Properly distinguishes Thai civil vs BOT bank holidays when a Sunday lunar holiday (e.g. Asarnha Bucha `2027-07-18`) is followed by a Monday civil-only holiday (Khao Phansa `2027-07-19` -> civil substitution cascades to `2027-07-20`, while `TH-BOT` observes `2027-07-19`).
- **Authentic Royal Suriyayatra Thai Buddhist Lunar Engine (`src/operations/thai-lunar.ts`) & 2027–2035 Holiday Table (`src/holidays/countries/th-lunar.ts`)**:
  - Replaced simplified `(d.month + 1) % 12` lunar month approximation and static `isLeapMonth: false` with the complete Suriyayatra lunisolar cycle (`อธิกมาส` เดือน 8 สองหน and `อธิกวาร` เดือน 7 แรม 15 ค่ำ) and exact `วันพระ` detection across 29-day (`แรม ๑๔ ค่ำ`) and 30-day (`แรม ๑๕ ค่ำ`) months.
  - `formatThaiLunarDate` now renders `"เดือน ๘ หลัง"` on second 8th lunar months.
  - Corrected official Bank of Thailand & Royal Gazette lunar holiday dates in `THAI_LUNAR_HOLIDAYS_TABLE` for `2027–2035` (including official 2027 Visakha Bucha `2027-05-20`, Asarnha Bucha `2027-07-18`, Khao Phansa `2027-07-19`, and `2031` Adhikamasa).
- **Zod v4 Issue Code Deprecation Cleanup (`src/zod/index.ts`)**:
  - Switched `code: z.ZodIssueCode.custom` to `code: "custom"` for warning-free compatibility across both Zod v3 (`^3.22.0`) and Zod v4 (`^4.0.0`).
- **Supply Chain & Dev Dependencies Hardening (`pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`)**:
  - Updated GitHub Actions (`ossf/scorecard-action` v2.6.0, `pnpm/action-setup` v6.1.1) and devDependencies (`zod` `^4.6.7`, `prettier` `3.9.10`, `publint` `0.3.25`, `@playwright/test` `1.64.1`, `@typescript-eslint/*` `8.72.0`, `vitest` `4.1.12`) with pnpm v11 `overrides` eliminating all `pnpm audit` advisories.

### Added

- **Thai Corporate Payroll Payday Engine (`getThaiPayday`, `thai.payday` in `src/operations/thai-banking.ts` & `@intech-software/chronera/thai`)**:
  - Computes actual salary disbursement dates (`payDay: number | "eom"`, Buddhist Era & Common Era year support, automatic day-of-month clamping for Feb 28/29) with `"preceding"` Bank of Thailand (`TH-BOT`) rollback by default.
- **Chronera Fluent API v0.3 Parity (`src/chronera.ts`)**:
  - Added `.getProbationEndDate()`, `.getServiceTenure()`, `.getThaiSsoWageCeiling()`, `.getThaiPayday()`, and `.adjustBusinessDate()` on `Chronera`.
- **Production-Ready npm Documentation (`README.md`)**:
  - Removed legacy Draft 0.1 pre-publication banners, updated TypeScript 6.0 / npm / Subpath badges, and showcased quick-start examples for all v0.3 capabilities.

## [0.3.0] - 2026-10-29

### Added

- **Dedicated Thai Enterprise Subpath (`@intech-software/chronera/thai`)**:
  - Official standalone subpath export `./thai` providing `thai` namespace, Thai Fiscal Year (`getThaiFiscalYear`, `getThaiFiscalQuarter`, `getThaiFiscalYearRange`), Revenue Department Tax Deadlines (`getTaxFilingDeadline`, `getAllMonthlyTaxDeadlines`), Labour Law Overtime & SLA (`calculateThaiOvertimePay`, `calculateOvertime`, `calculateNetBusinessMinutes`, `calculateSlaDeadline`, `calculateWorkShiftDuration`), Thai Lunar / Wan Phra (`getThaiLunarDate`, `isWanPhra`, `getWanPhraInMonth`, `formatThaiLunarDate`), Bank of Thailand (`thailandBankHolidays`), and Thai format presets (`thai.formatOfficial`, `thai.formatShortDate`, `thai.formatSlashDate`).
  - Zero circular dependencies with top-level `Chronera` facade (~22 kB Brotli standalone).
  - Full 100% backward-compatible re-exports preserved on the root `@intech-software/chronera` entrypoint.
- **Thai Banking, FinTech Interest & Commercial Credit Terms Engine (`src/operations/thai-banking.ts`)**:
  - Financial day-count conventions (`calculateDayCountFraction`, `thai.dayCountFraction`): `"ACT/365"` / `"ACT/365F"` (Bank of Thailand commercial banking standard), `"ACT/360"`, `"ACT/ACT"` (ISDA leap-year split), and `"30/360"` (Bond Basis).
  - Accrued interest calculator (`calculateAccruedInterest`, `thai.accruedInterest`) computing gross interest, withholding tax, and net interest in THB.
  - Business Day Roll Conventions (`adjustBusinessDate`, `thai.adjustBusinessDate`): `"following"`, `"modified-following"` (rolls backward when crossing month end), `"preceding"`, and `"unadjusted"`.
  - Commercial AP/AR Payment Due Date engine (`calculatePaymentDueDate`, `thai.paymentDueDate`) supporting `"NET30"`, `"NET60"`, `"EOM"`, `"EOM+30"`, monthly `billingCutOffDay`, and automatic `"TH-BOT"` holiday rollover.
- **Thai Social Security (ประกันสังคม สปส. 1-10) & Stepped Wage Ceiling Payroll Engine (`src/operations/thai-sso.ts`)**:
  - Multi-year stepped wage ceiling schedule (`getThaiSsoWageCeiling`, `thai.ssoWageCeiling`) per Ministry of Labour regulations: `15,000` THB (`<= 2025` / พ.ศ. 2568), `17,500` THB (`2026–2028` / พ.ศ. 2569–2571, max 875 THB), `20,000` THB (`2029–2031` / พ.ศ. 2572–2574, max 1,000 THB), and `23,000` THB (`>= 2032` / พ.ศ. 2575+, max 1,150 THB).
  - Monthly SSO contribution calculator (`calculateThaiSsoContribution`, `thai.ssoContribution`) for Section 33 (มาตรา 33) and Section 39 (มาตรา 39 — 4,800 THB base @ 9% = 432 THB).
  - Monthly SSO filing deadline calculator (`getSsoFilingDeadline`, `thai.ssoDeadline`) for **สปส. 1-10** (15th of the following month + `ePayment: true` +7 business days).
- **Thai Labour Law Severance Pay (Section 118 — 6 Tiers up to 400 Days), Service Tenure & 119-Day Probation Engine (`src/operations/thai-labour.ts`)**:
  - Probation milestone calculator (`calculateProbationEndDate`, `thai.probation`) computing exact `day119Date` (last day before statutory severance attaches), `day120SeveranceEligibleDate` (first day of 30-day severance under Section 118(1)), and `recommendedEvaluationDate`.
  - Continuous service tenure calculator (`calculateServiceTenure`, `thai.serviceTenure`) returning `years`, `months`, `days`, `totalDays`, and `isSeveranceEligible`.
  - Section 118 statutory severance calculator (`calculateThaiSeverancePay`, `thai.severancePay`) across all 6 legal tiers (`30`, `90`, `180`, `240`, `300`, and `400` days for 20+ years) plus Personal Income Tax exemption up to `600,000` THB per Ministerial Regulation No. 394 (B.E. 2567).
- **TC39 `Temporal` Interop Bridge (`@intech-software/chronera/temporal`)**:
  - Dedicated subpath export `./temporal` (and root re-exports) for zero-dependency, structural type-safe conversion between Chronera primitives and TC39 `Temporal` (`PlainDate`, `PlainTime`, `PlainDateTime`, `Instant`, `ZonedDateTime`, `Duration`).
  - Bidirectional converters: `toTemporalPlainDate`, `toTemporalPlainTime`, `toTemporalPlainDateTime`, `toTemporalInstant`, `toTemporalZonedDateTime`, `toTemporalDuration`, `fromTemporalPlainDate`, `fromTemporalPlainTime`, `fromTemporalPlainDateTime`, `fromTemporalInstant`, `fromTemporalZonedDateTime`, `fromTemporalDuration`, `fromTemporal`, `isTemporalSupported`, `isTemporalObject`, and unified `temporal.*` namespace.
  - Fluent methods on `Chronera`: `.toTemporalPlainDate()`, `.toTemporalPlainTime()`, `.toTemporalPlainDateTime()`, `.toTemporalInstant()`, `.toTemporalZonedDateTime()`.
  - Native `chronera(temporalObject)` support that inspects `Temporal` objects prior to `.valueOf()` (which throws `TypeError` per TC39 specification).
- **Clean Architecture 2.0 & Strict Adapter Isolation Gate (`scripts/check-architecture.ts`)**:
  - Enforces 7 architectural invariants across all of `src/`:
    1. Universal Runtime purity (zero Node.js built-ins anywhere in `src/`).
    2. No root barrel circular imports.
    3. Domain (`core/`, `errors/`) purity.
    4. Calendar engine purity.
    5. Zero runtime back-imports from lower layers (`operations/`, `format/`, `parse/`, etc.) to the top-level fluent facade (`chronera.ts`).
    6. Strict Adapter Isolation: Core, Engine, Operations, and Feature Subpaths (`thai`, `temporal`, `scheduling`) never import from Ecosystem Adapters (`arktype`, `compat`, `drizzle`, `react`, `standard`, `superjson`, `testing`, `valibot`, `zod`).
    7. Cross-Adapter Isolation: Ecosystem Adapters never import from sibling Adapters.

## [0.2.9] - 2026-10-17

### Added

- **Thai Enterprise, FinTech & HR Suite**:
  - **Thai Government Fiscal Year Engine (`src/operations/thai-fiscal.ts`)**:
    - Complete calculation of Thai government fiscal year (1 October – 30 September) with Buddhist Era (`fiscalYearBE`, พ.ศ.) and Common Era (`fiscalYearCE`, ค.ศ.) mappings.
    - Fiscal quarters (Q1: Oct–Dec, Q2: Jan–Mar, Q3: Apr–Jun, Q4: Jul–Sep), quarter ranges, and remaining fiscal days.
    - `getThaiFiscalYear(date)`, `getThaiFiscalQuarter(date)`, `getThaiFiscalYearRange(yearCE)`.
    - Fluent methods on `Chronera`: `.getThaiFiscalYear()`.
  - **Thai Revenue Department Tax Filing Deadline Engine**:
    - Computes official filing deadlines for withholding and corporate taxes (PND1, PND3, PND53, PND50, PND51, PP30).
    - Supports normal paper filing (7th or 15th) and e-Filing extensions (+8 calendar days).
    - Automatic weekend and official government holiday rollover (`rollDirection: "forward" | "backward"`).
    - `getTaxFilingDeadline(taxType, year, period, options?)`.
  - **Advanced Shift & Overtime (OT) Engine (`src/operations/advanced-shifts.ts`)**:
    - Net working duration calculations (`calculateNetBusinessMinutes`) deducting scheduled break intervals (e.g. lunch 12:00–13:00) and holidays.
    - Thai Labour Protection Act compliant Overtime (OT) calculation:
      - Normal workday OT: 1.5x regular hourly rate.
      - Holiday standard shift: 1.0x (monthly salaried) / 2.0x (daily wage).
      - Holiday overtime: 3.0x regular hourly rate.
    - `calculateWorkShiftDuration(shift)` and `calculateThaiOvertimePay(options)`.
  - **Thai Lunar Phase & Wan Phra Engine (`src/operations/thai-lunar.ts`)**:
    - Astronomical lunar phase calculations determining waxing/waning days (ข้างขึ้น / ข้างแรม 1–15 ค่ำ).
    - Thai Wan Phra detection (วันพระ: ขึ้น 8 ค่ำ, ขึ้น 15 ค่ำ, แรม 8 ค่ำ, แรม 14 หรือ 15 ค่ำ).
    - `getThaiLunarDate(date)`, `isWanPhra(date)`, `formatThaiLunarDate(lunarDate)`.
    - Fluent methods on `Chronera`: `.getThaiLunarDate()`, `.isWanPhra()`, `.formatThaiLunarDate()`.
  - **Unified `thai` Namespace Helper (`thai.*`)**:
    - Clean, ergonomic namespace grouping all Thai enterprise operations: `thai.fiscalYear`, `thai.fiscalQuarter`, `thai.fiscalYearRange`, `thai.taxDeadline`, `thai.allMonthlyTaxDeadlines`, `thai.overtime`, `thai.overtimePay`, `thai.netBusinessMinutes`, `thai.slaDeadline`, `thai.workShiftDuration`, `thai.lunar`, `thai.isWanPhra`, `thai.wanPhraInMonth`, `thai.formatLunar`, `thai.isBankHoliday`, `thai.getBankHolidays`, `thai.isBankBusinessDay`, `thai.addBankBusinessDays`, `thai.diffInBankBusinessDays`.
- **Modern ORM & Fullstack Database Suite**:
  - **Universal SQL & Drizzle ORM Integration (`@intech-software/chronera/drizzle`)**:
    - Universal SQL date/timestamp serializers: `toSqlDate`, `fromSqlDate`, `toSqlTimestamp`, `fromSqlTimestamp`.
    - Custom column type factories compatible with any Drizzle ORM dialect (`pg-core`, `mysql-core`, `sqlite-core`): `createChroneraDateColumn`, `createChroneraTimestampColumn`, `createChroneraInstantColumn`.
    - Turnkey column configs: `chroneraDateConfig`, `chroneraTimestampConfig`, `chroneraInstantConfig`.
  - **ArkType Schema Validation (`@intech-software/chronera/arktype`)**:
    - Completes the TypeScript validation trinity (`zod`, `valibot`, `arktype`).
    - Dedicated subpath export `./arktype` with `aChronera`, `aLocalDate`, `aInstant`, `aZonedDateTime`.
    - Standalone pipeline helpers: `toChronera`, `toLocalDate`, `toInstant`.
  - **JSON Schema & OpenAPI 3.0/3.1 Generator (`src/operations/json-schema.ts`)**:
    - Turnkey JSON Schema generator for Fastify, Hono, Swagger, and OpenAPI DTO specifications.
    - `chroneraToJsonSchema(type, options?)` exporting ISO 8601 date, date-time, and time schemas with boundary constraints.
- **React & UI Reactive Hooks (`@intech-software/chronera/react`)**:
  - High-performance reactive React 19 hooks for modern frontend applications:
    - `useNow({ intervalMs, enabled })`: Live reactive Chronera instance.
    - `useTimeAgo(date, options)`: Relative time string with intelligent self-scaling refresh intervals (sub-minute: 2s, sub-hour: 30s, older: 60s).
    - `useCalendarGrid({ year, month, ...options })`: Memoized interactive monthly calendar grid layout.
    - `useCountdown(targetDate, { intervalMs, onFinish })`: Ticking countdown breakdown with auto-cleanup on expiry.
    - `useBusinessHours({ intervalMs, schedule })`: Real-time open/closed business status watcher.

## [0.2.8] - 2026-10-17

### Added

- **SuperJSON & Fullstack Serialization Integration (`@intech-software/chronera/superjson`)**:
  - Dedicated subpath export `./superjson` with custom transformers for `Chronera`, `LocalDate`, `Instant`, `ZonedDateTime`, and `CalendarDate`.
  - Seamless zero-loss serialization and deserialization across tRPC, Next.js App Router (Server Actions / RSC), Nuxt, Remix, and Blitz.
  - `registerChroneraSuperJSON(superjson)` for one-line registration into any SuperJSON registry instance.
  - Optional `peerDependencies: { superjson: "^1.12.0 || ^2.0.0" }`, preserving zero-dependency core.
- **Bank of Thailand (BOT / ธปท.) Financial Settlement Calendar**:
  - Official BOT financial market calendar (`TH-BOT` / `TH-BANK`) compliant with Bank of Thailand regulations.
  - Verified lunar holiday substitutions (Makha Bucha, Visakha Bucha, Asahna Bucha, Chulalongkorn Memorial Day, King Bhumibol Memorial Day, etc.) from 2020 through 2035 with weekend-to-Monday substitution rolls.
  - Explicit distinction between civil and bank holidays: National Labour Day (May 1) is recognized as a bank holiday, while Royal Ploughing Ceremony (วันพืชมงคล) and Buddhist Lent (วันเข้าพรรษา) remain financial business days.
  - New functions: `isBankHoliday(date, countryCode?)`, `getBankHolidays(year, countryCode?)`, `isBankBusinessDay(date, countryCode?)`, `addBankBusinessDays(date, days, countryCode?)`, `diffInBankBusinessDays(from, to, countryCode?)`.
  - Fluent methods on `Chronera`: `.isBankHoliday()`, `.isBankBusinessDay()`, `.addBankBusinessDays()`, `.subtractBankBusinessDays()`, `.diffInBankBusinessDays()`.
- **Smart Relative Time & Humanizer Engine**:
  - `timeAgo(date, options?)`: Relative time calculations across all scales (seconds, minutes, hours, days, months, years) without arbitrary day caps.
  - `formatDistance(from, to, options?)` and `formatDistanceToNow(date, options?)`.
  - Fluent methods on `Chronera`: `.fromNow()`, `.toNow()`, `.timeAgo()`, `.from()`, `.to()`.
  - Natural Thai localization (`"เมื่อสักครู่"`, `"เมื่อวานนี้"`, `"พรุ่งนี้"`, `"3 นาทีที่แล้ว"`, `"อีก 2 วัน"`).
  - Compact short mode: `"now"`, `"15s"`, `"5m"`, `"2h"`, `"3d"`, `"2mo"`, `"1y"` and Thai compact (`"เมื่อสักครู่"`, `"15 วิ"`, `"5 นาที"`, `"2 ชม."`, `"3 วัน"`, `"2 ด."`, `"1 ปี"`).
  - Fully integrated with Chronera mock clock engine (`setSystemTime`, `withMockTime`).

## [0.2.7] - 2026-10-13

### Added

- **First-Class Valibot Integration (`@intech-software/chronera/valibot`)**:
  - Dedicated subpath export `./valibot` delivering lightweight schema validation with sub-kilobyte footprint.
  - Configured with optional `peerDependencies: { valibot: "^1.0.0" }`, maintaining strict zero-dependency core.
  - `vChronera(options?)`: Full validation schema producing immutable `Chronera` instances.
  - `vLocalDate`, `vInstant`, `vZonedDateTime`: Direct transformations to primitive domain entities.
  - Modular pipeline actions: `toChronera`, `toLocalDate`, `toInstant`, `toZonedDateTime`, `chroneraFuture`, `chroneraPast`, `chroneraMin`, `chroneraMax`, `chroneraBusinessDay`, `chroneraNotPublicHoliday`, `chroneraWeekend`, `chroneraWeekday`.

- **Day.js & Moment Migration Engine & Drop-in Compat (`@intech-software/chronera/compat`)**:
  - `dayjs(date)` / `dayjsCompat(date)`: Drop-in class matching Day.js API ergonomics (`.format()`, `.add()`, `.subtract()`, `.startOf()`, `.endOf()`, `.isSame()`, `.isBefore()`, `.isAfter()`, `.isSameOrBefore()`, `.isSameOrAfter()`, `.isBetween()`, `.diff()`, `.year()`, `.month()`, `.date()`, `.day()`, `.toDate()`, `.toChronera()`).
  - `convertDayjsPattern(pattern)`: Automatic bidirectional token translation from Day.js/Moment conventions (`YYYY-MM-DD HH:mm:ss`, `[at]`) to LDML/Unicode patterns (`yyyy-MM-dd HH:mm:ss`, `'at'`).
  - `formatDayjs(date, pattern)` and `Chronera.prototype.formatDayjs(pattern)`.
  - Universal duck-typing in `chronera(input)`: Automatically ingests Day.js, Moment, and Luxon objects possessing `.toDate()` or `.valueOf()` without manual conversion.
  - `fromDayjs`, `fromMoment`, `toDayjs`, `toMoment`, and `chroneraDayjsPlugin` (`dayjs.extend(chroneraDayjsPlugin)`).

- **Standard Schema (`~standard`) Specification Compliance (`@intech-software/chronera/standard`)**:
  - Zero-dependency schema validation implementing the official `@standard-schema/spec` v1 standard.
  - Direct, turnkey integration with TanStack Form, tRPC, React Hook Form, and all Standard Schema consumers without requiring Zod or Valibot.
  - `standardChronera(options?)`, `standardLocalDate`, `standardInstant`, `standardZonedDateTime`.

- **Testing & Clock Mocking Engine (`@intech-software/chronera/testing`)**:
  - `setSystemTime(date)` and `restoreSystemTime()`: Freezes and restores Chronera's internal clock without polluting or patching global `Date`.
  - `advanceSystemTimeBy(ms)`: Simulates time progression in unit tests.
  - `withMockTime(date, fn)`: Scoped mock execution with guaranteed cleanup.
  - Test seed helpers: `mockBusinessDay`, `mockHoliday`, `mockDateRange`.

### Fixed

- **Cross-ICU Thai Header Compatibility**:
  - Harmonized Thai short weekday assertions in `calendar-grid.test.ts` across Node 22.14.0 (ICU 74) and Node 24.

### Dependencies

- Bumped `actions/setup-node` from 7.0.0 to 7.1.0 across all GitHub Actions workflows (#31).
- Bumped `lint-staged` to 17.6.0 (#30).
- Bumped `@commitlint/cli` and `@commitlint/config-conventional` to 21.2.3 (#29, #26).
- Bumped `eslint` to 10.11.0 (#28).
- Bumped `tsx` to 4.23.15 (#27).

## [0.2.6] - 2026-10-03

### Added

- **First-Class Zod Integration (`@intech-software/chronera/zod`)**:
  - Modular subpath export `./zod` providing seamless schema validation and parsing for forms, DTOs, and APIs.
  - Zero mandatory runtime overhead: Configured with optional `peerDependencies` on `zod` (`^3.22.0 || ^4.0.0`), keeping Chronera core zero-dependency.
  - `zChronera(options?)`: Validates ISO strings, RFC 9557 timestamps, Dates, and epoch numbers, transforming them into immutable `Chronera` instances with built-in validation rules:
    - `min` / `max`: Boundary checking.
    - `future` / `past`: Temporal direction validation.
    - `businessDay`: Validates dates against country settlement calendars (e.g. `["TH", "SG"]`).
    - `notPublicHoliday`: Ensures dates do not fall on statutory holidays.
    - `weekend` / `weekday`: Weekday/weekend constraints.
  - `zLocalDate(options?)`: Validates and transforms inputs directly into primitive `LocalDate` entities.
  - `zInstant(options?)`: Validates and transforms inputs into primitive `Instant` entities.
  - `zZonedDateTime(timeZone?, options?)`: Validates and transforms inputs into `ZonedDateTime` instances.

## [0.2.5] - 2026-10-03

### Added

- **RFC 9557 (IXDTF) Date-Time Engine** (`src/operations/ixdtf.ts`):
  - Added full support for RFC 9557 (Internet Extended Date/Time Format - IXDTF), bringing 2024-2026 modern standards alignment to Temporal and ZonedDateTime operations.
  - `parseIXDTF(input, options?)`: Parses extended ISO 8601 timestamps containing bracketed time zone identifiers (e.g. `[Asia/Bangkok]`) and calendar systems (e.g. `[u-ca=buddhist]`).
  - Strict RFC 9557 compliance: Rejects unrecognized critical annotations prefixed with `!` (e.g. `[!unknown=foo]`), while safely accepting standard annotations and critical timezone tags (`[!Asia/Tokyo]`).
  - `formatIXDTF(zdt, options?)`: Serializes `ZonedDateTime` instances into RFC 9557 format with configurable calendar tags (`includeCalendar`), critical timezone markers (`criticalTimezone`), and fractional seconds precision.
  - `isIXDTF(input)`: Lightweight predicate detecting bracket-annotated date-time strings.
  - Fluent ergonomics integration: `chronera("2026-10-03T01:13:43+07:00[Asia/Bangkok][u-ca=buddhist]")` automatically parses IXDTF annotations into internal `ZonedDateTime`, and exposes `.toIXDTF()`.

- **Cross-Border Multi-Region Holidays & Corporate Calendar** (`src/operations/business-days.ts`, `src/operations/holidays.ts`, `src/holidays/types.ts`):
  - **Cross-Border Multi-Country Settlements**: `isPublicHoliday`, `addBusinessDays`, `subtractBusinessDays`, and `diffInBusinessDays` now accept arrays of country codes (e.g. `["TH", "SG"]`). If a date is a public holiday in either jurisdiction, settlement calendar arithmetic accurately skips the non-settlement day.
  - **Chronological Multi-Country Holiday Aggregator**: `getPublicHolidays(year, ["TH", "SG"])` chronologically merges all statutory holidays from multiple nations into a unified schedule.
  - **Multi-Jurisdiction Holiday Details**: `getHolidayDetailsAll(date, countries)` retrieves holiday metadata for every country celebrating on a common date (e.g. New Year's Day across TH, SG, US).
  - **Corporate Calendar Engine (`createCorporateCalendar`)**:
    - `customHolidays`: Configure company-specific holidays and annual shutdown periods (e.g. company retreats, foundation days).
    - `workingDayOverrides`: Support compensation working days (e.g. working Saturdays compensating for extended holiday periods) that take absolute precedence over standard weekends and public holidays.
    - Custom weekend definitions and multi-country holiday targets.
  - **Polymorphic Date Support**: Holiday and business day queries accept `LocalDate`, `CalendarDate`, or ISO date strings (`"YYYY-MM-DD"`).

## [0.2.4] - 2026-09-27

### Performance

- **Intl Formatter & Locale Resolution Caching**:
  - Integrated `BoundedLRU<Intl.DateTimeFormat>` cache (`getSharedDateTimeFormatter`) across `formatDate`, `formatDateTime`, `formatTime`, `formatDateRange`, `formatPattern`, and `getWeekDaysHeader`.
  - Format throughput skyrocketed from 20,370 ops/sec to **624,800+ ops/sec** (**30.6x speedup**).
  - Added bounded LRU cache for `validateAndResolveLocale()`, eliminating redundant `new Intl.Locale()` ICU constructor allocations.
- **Zero-Allocation Fast-Path ISO 8601 Parsing**:
  - Implemented direct ASCII integer extraction in `parseLocalDate` for standard 10-character `YYYY-MM-DD` strings, avoiding regex and substring heap allocations.
  - Parsing throughput reached **11.1M - 13.5M ops/sec**, outperforming native JavaScript `new Date(iso)` by **1.53x**.
- **Pattern Parser Month Table Caching**:
  - Eliminated the 24x `Intl.DateTimeFormat` instantiations per parse call by caching month names in `BoundedLRU`.

### Documentation

- **Comprehensive README Enhancements**:
  - Added Quick Start guide for the fluent ergonomics wrapper (`chronera()`).
  - Added subpath export guide with Brotli bundle footprint breakdown (`@intech-software/chronera/scheduling`, etc.).
  - Added Temporal proposal `ZonedDateTime` guide with DST disambiguation and dual-mode arithmetic.
  - Added core operations benchmark table demonstrating superiority over native `Date`.

### Dependencies

- Updated development toolchain: `prettier` to 3.9.9, `@changesets/cli` to 3.0.3, `@types/node` to 26.6.2, `@typescript-eslint/parser` & `eslint-plugin` to 8.70.1, `fast-check` to 4.10.2.

## [0.2.1] - 2026-09-27

### Added

- **Modular Subpath Exports (`@intech-software/chronera/scheduling`)**:
  - Decoupled enterprise scheduling engines (Cron, RRULE, iCalendar, Intervals, Recurrence, Financial Periods, Time Buckets) into a dedicated subpath export `./scheduling`.
  - Enables front-end applications to import core date/time logic without paying the bundle cost for backend scheduling parsers.
  - Added size-limit verification for `@intech-software/chronera/scheduling`.
- **Complete Temporal Proposal Alignment & `ZonedDateTime` Implementation** (`src/core/zoned-date-time.ts`, `src/operations/zoned-operations.ts`):
  - `zonedDateTime(instant, timeZone, calendar?)`: Immutable domain primitive adhering to Clean Architecture entity rules.
  - `createZonedDateTime(fields, timeZone, options?)`: Local wall-clock instantiation with TC39 Temporal disambiguation (`"compatible"`, `"earlier"`, `"later"`, `"reject"`) correctly resolving DST spring-forward gaps and fall-back overlaps.
  - `addZonedDuration(zdt, duration)` / `subtractZonedDuration(zdt, duration)`: Dual-mode temporal arithmetic (calendar units preserve wall-clock time across 23h/25h DST days; clock units add exact elapsed time).
  - Timezone projection and conversions: `getZonedFields(zdt)`, `withTimeZone(zdt, tz)`, `withCalendar(zdt, cal)`, `diffZoned(a, b, unit)`, `formatZonedDateTime(zdt, options?)`, `zonedDateTimeToLocalDate`, `zonedDateTimeToLocalTime`, `zonedDateTimeToLocalDateTime`, `zonedDateTimeToInstant`.
  - Supported `ZonedDateTime` directly inside `formatDate(zdt, options)`.
- **Ergonomics & Fluent API (`chronera`)** (`src/chronera.ts`):
  - `chronera(input)` / `Chronera`: Immutable, zero-mutation fluent wrapper unifying Chronera's 50+ domain functions into an intuitive chainable API (`chronera(date).addDays(5).addBusinessDays(2, "TH").toCalendar("buddhist").format(...)`).
  - Supports polymorphous inputs: string ISO date/timestamp, epoch timestamp, Date, LocalDate, Instant, ZonedDateTime, CalendarDate.
- **Performance Benchmark Suite** (`benchmarks/core-operations.bench.ts`):
  - Integrated `vitest bench` suite benchmarking instantiation, parsing, calendar arithmetic, Buddhist conversion, and fluent ergonomics against native `Date` and `Intl`.
  - Confirmed `instantFromEpochMilliseconds` reaches >20M ops/sec and `localDate` reaches >14M ops/sec.

## [0.2.0] - 2026-09-26

### Added

- **Recurrence Rule (RFC 5545 RRULE) Engine** (`src/operations/rrule.ts`):
  - `parseRRule(expression, dtstart?)`: Parses standard RFC 5545 RRULE strings with support for `FREQ` (`DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY`), `INTERVAL`, `COUNT`, `UNTIL`, `BYDAY` (including positional weekdays like `1MO`, `-1FR`), `BYMONTH`, `BYMONTHDAY`, and `WKST`.
  - `job.next(from?)`, `job.nextN(from, n)`, `job.all(limit?)`: High-performance recurrence evaluations.
  - `job.matches(date)`: Evaluates whether a date or instant matches the recurrence rule pattern.
  - `rruleToString(options)`: Serializes RRULE options into standard RFC 5545 recurrence strings.
  - `rruleToHuman(rrule, locale?)`: Natural language schedule descriptions in Thai (`"th"`) and English (`"en"`).
  - Exported Types: `RRuleFrequency`, `RRuleWeekday`, `ByDayRule`, `RRuleOptions`, `RRuleJob`.
- **iCalendar (RFC 5545) Engine** (`src/operations/icalendar.ts`):
  - `generateICS(events, calendarOptions?)`: Produces valid RFC 5545 `.ics` calendar files supporting single and multiple events, all-day dates (`VALUE=DATE`), timezone designations (`TZID`), event status, descriptions, locations, organizers, attendees, and RRULE integration.
  - Full compliance with RFC 5545 Section 3.1 Line Folding (75-octet limit with CRLF continuations) and RFC 5545 Section 3.3.11 text escaping.
  - `parseICS(icsContent)`: Unfolds and parses `.ics` files into structured event objects with Chronera `Instant` representations.
  - Exported Types: `ICSOrganizer`, `ICSAttendee`, `ICSEventInput`, `ICSCalendarOptions`, `ParsedICSEvent`, `ParsedICSCalendar`.
- **Financial & Accounting Periods Engine** (`src/operations/financial-periods.ts`):
  - `financialPeriods(referenceDate?, options?)`: Computes standard corporate financial accounting periods: Month-to-Date (`mtd`), Quarter-to-Date (`qtd`), Year-to-Date (`ytd`), and Last Twelve Months (`ltm`), with support for customizable `fiscalYearStartMonth` (e.g. 1 for Calendar year, 10 for Thai/US Federal Gov, 4 for UK/Japan/India, 7 for Australia).
  - `priorYearSamePeriod(range)`: Accurate Year-over-Year (YoY) comparative period generation with leap-year handling (Feb 29 $\rightarrow$ Feb 28).
  - `priorPeriod(range)`: Sequential preceding comparison periods (e.g. prior N days).
  - `isYTD(date, referenceDate?, options?)`: Checks whether a given timestamp falls within the YTD window.
  - Exported Types: `FinancialPeriodsOptions`, `FinancialPeriodsResult`.
- **Time-Series Data Binning & Gap Filling Engine** (`src/operations/time-buckets.ts`):
  - `timeBuckets(items, options)`: Groups arbitrary domain data items into time buckets (`minute`, `hour`, `day`, `week`, `month`, `quarter`, `year`) using property keys or custom selector functions.
  - Gap Filling (`fillGaps: true`): Generates empty buckets with 0 count / sums across intervals to ensure uninterrupted graph rendering in frontend dashboards.
  - Computes bucket aggregates: `count`, `sum`, `avg`, `min`, `max`.
  - Exported Types: `TimeBucketGranularity`, `TimeBucketOptions`, `TimeBucketResult`.

## [0.1.9] - 2026-09-17

### Added

- **Cron Expression Engine & Humanizer** (`src/operations/cron.ts`):
  - `parseCron(expression)`: Parses standard 5-part cron expressions with support for steps (`*/15`), ranges (`1-5`), lists (`1,15,30`), and month/day names (`MON-FRI`, `JAN-DEC`).
  - `isCronMatch(expression, date)`: Evaluates if a given date or instant matches the cron schedule.
  - `cronNextRun(expression, from?)`: Computes the exact next execution instant.
  - `cronNextN(expression, from, n)`: Computes the next `n` execution instants chronologically.
  - `cronPrevRun(expression, from?)`: Computes the previous execution instant.
  - `cronToHuman(expression, locale?)`: Human-readable cron schedule descriptions in Thai (`"th"`) and English (`"en"`).
  - Exported Types: `CronJob`, `CronFields`.
- **Calendar Grid & DatePicker Engine** (`src/operations/calendar-grid.ts`):
  - `generateMonthGrid(year, month, options?)`: Generates complete UI-ready calendar grids with leading and trailing padding cells, ISO week numbers, weekend indicators, and `isToday` flags.
  - `getMonthMatrix(year, month, options?)`: Returns a 2D matrix (`CalendarGridCell[][]`) representing the weeks of a month.
  - `generateYearGrid(year, options?)`: Generates the entire 12-month calendar grid for a given year.
  - `getAdjacentMonths(year, month)`: Calculates previous and next month/year tuples handling year transitions.
  - `getWeekDaysHeader(locale?, format?, weekStartsOn?)`: Localized weekday headers for UI date pickers supporting `'monday'` or `'sunday'` start days and `'short'`, `'narrow'`, or `'long'` formats.
  - Exported Types: `CalendarGridCell`, `MonthGridResult`, `MonthGridOptions`, `WeekStartDay`, `WeekdayHeaderFormat`.
- **World Clock & Meeting Overlap Planner** (`src/operations/world-clock.ts`):
  - `worldClock(timezones, instant?)`: Computes multi-timezone world clock entries with formatted local time, date, UTC offset string, DST status, and business hours detection.
  - `findOverlapHours(participants, referenceInstant?)`: Identifies mutual working hour overlap windows across international team members in disparate time zones.
  - `isDSTAtInstant(timeZone, instant)`: Determines whether Daylight Saving Time is active in a given IANA timezone at a specific instant.
  - `getNextDSTTransition(timeZone, fromYear?)`: Detects upcoming DST transition events (`spring-forward` or `fall-back`) with transition dates and offset shifts using binary search.
  - Exported Types: `WorldClockEntry`, `MeetingParticipant`, `MeetingWindow`, `DSTTransition`.

## [0.1.8] - 2026-09-19

### Added

- **Natural Language Date Parsing Engine** (`src/operations/natural-language.ts`):
  - `parseNaturalDate(expression, options?)`: Parses natural language temporal expressions into `LocalDate` (e.g. `"today"`, `"tomorrow"`, `"yesterday"`, `"next monday"`, `"last friday"`, `"in 3 days"`, `"2 weeks ago"`, `"first day of next month"`, `"end of year"`).
  - Multi-language support including English and Thai keywords (`"วันนี้"`, `"พรุ่งนี้"`, `"เมื่อวาน"`, `"วันจันทร์หน้า"`, `"อีก 3 วัน"`).
  - `safeParseNaturalDate(expression, options?)`: Non-throwing parsing returning `{ success: true, data } | { success: false, error }`.
  - Configurable `referenceDate`, `timeZone`, and `locale`.
  - Exported Types: `ParseNaturalDateOptions`, `ParseNaturalDateResult`.
- **Age, Birthday & Countdown Engine** (`src/operations/age-countdown.ts`):
  - `calculateAge(birthDate, asOf?)`: Calculates exact chronological age returning `{ years, months, days, totalDays }` with full leap year accuracy.
  - `nextBirthday(birthDate, asOf?)`: Computes the exact `LocalDate` of the next birthday.
  - `daysUntilBirthday(birthDate, asOf?)`: Returns the remaining days until next birthday.
  - `isBirthday(birthDate, asOf?)`: Predicate to check if today (or `asOf`) is the person's birthday.
  - `countdown(target, asOf?)`: Real-time temporal countdown returning `{ days, hours, minutes, seconds, milliseconds, isPast }`.
  - `timeElapsed(target, asOf?)`: Elapsed duration from a past target date.
  - Exported Types: `AgeResult`, `CountdownResult`.
- **Time-Series Data Bucketing & Analysis** (`src/operations/time-series.ts`):
  - `bucketDates(dates, granularity, options?)`: Groups an array of dates into time buckets (`day`, `week`, `month`, `year`).
  - `bucketByDay(dates, options?)`: Convenience bucket group by calendar day.
  - `bucketByMonth(dates, options?)`: Convenience bucket group by calendar month (`YYYY-MM`).
  - `histogram(dates, granularity, options?)`: Generates count histograms across intervals.
  - `sortDates(dates, order?)`: Chronological sorting (`asc` or `desc`).
  - `minDate(dates)` and `maxDate(dates)`: Earliest and latest date boundary helpers.
  - Exported Types: `BucketGranularity`, `DateBucket`, `DateHistogram`.

## [0.1.7] - 2026-09-17

### Added

- **Date Range & Interval Engine**:
  - `rangeContains(range, date)`: Returns `true` if a date falls within a DateRange (respects inclusivity).
  - `rangeOverlaps(a, b)`: Returns `true` if two ranges overlap.
  - `rangeIntersection(a, b)`: Returns the intersection of two ranges, or `null` if none.
  - `rangeUnion(a, b)`: Returns the union of two ranges.
  - `rangeLengthInDays(range)`: Returns the number of days in a range.
  - `eachDayOfInterval(start, end)`: Returns every date in an interval as an array.
  - `eachWeekOfInterval(start, end)`: Returns the first day of each week in an interval.
  - `eachMonthOfInterval(start, end)`: Returns the first day of each month in an interval.
  - `splitByDay/splitByWeek/splitByMonth(start, end)`: Splits an interval into sub-ranges.
- **Duration & Period Engine**:
  - `parseDuration(iso)`: Parses ISO 8601 duration strings (e.g. `"P1Y2M3DT4H"`).
  - `durationToISO(dur)`: Serializes a Duration to ISO 8601 string.
  - `durationToHuman(dur, locale)`: Human-readable duration in 8 locales (en, th, ja, zh, ko, fr, de, ar).
  - `addDuration/subtractDuration(date, dur)`: Date arithmetic using Duration objects.
  - `diffAsDuration(start, end)`: Returns the difference between two dates as a Duration.
  - `addDurations/scaleDuration/durationTotalDays`: Duration math utilities.
- **Recurring Schedule Engine**:
  - `recur(startDate).every(n).weeks().on(['monday','friday']).until(end).next(10)`: Fluent recurring schedule builder.
  - `getOccurrences(startDate, rule)`: Returns all occurrences matching a RecurrenceRule.
  - `isOccurrence(date, startDate, rule)`: Returns `true` if a date matches a recurrence pattern.
  - Supports daily, weekly, monthly, and yearly frequencies with interval, daysOfWeek, until, and count options.
- **Exported Types**: `RecurrenceFrequency`, `DayOfWeek`, `RecurrenceRule`.

## [0.1.6] - 2026-09-11

### Added

- **Business Hours & Shift SLA Engine**:
  - `isWithinBusinessHours(instant, schedule)`: Returns `true` if a given instant falls within configured business hours for a timezone-aware schedule.
  - `addBusinessHours(instant, n, schedule)`: Adds business hours to an instant, skipping non-working periods (nights, weekends, holidays).
  - `subtractBusinessHours(instant, n, schedule)`: Subtracts business hours from an instant, skipping non-working periods.
  - `diffInBusinessHours(start, end, schedule)`: Returns the signed count of business hours between two instants.
  - `getNextBusinessOpen(instant, schedule)`: Returns the next business open time from a given instant.
  - `getNextBusinessClose(instant, schedule)`: Returns the next business close time from a given instant.
- **Shift-Aware SLA Tracking**: Configurable work schedules with multi-shift support, per-day overrides, timezone awareness, and public holiday integration.
- **Exported Types**: `BusinessHoursSchedule`, `ShiftDefinition`, `BusinessHoursResult`.

## [0.1.5] - 2026-09-09

### Added

- **Public Holidays & Statutory Working Days Engine (15 Countries)**:
  - `getPublicHolidays(year, country)`: Returns all statutory public holidays for a given year and country code.
  - `isPublicHoliday(date, country)`: Returns `true` if the given date is a statutory public holiday.
  - `isWorkingDay(date, country)`: Returns `true` if the date is a working day (not weekend, not holiday).
  - `addWorkingDays(date, n, country)`: Adds working days skipping weekends AND public holidays.
  - `subtractWorkingDays(date, n, country)`: Subtracts working days skipping weekends AND public holidays.
  - `diffInWorkingDays(left, right, country)`: Returns signed count of actual working days between two dates.
- **15 Countries Supported**: 🇹🇭 Thailand, 🇯🇵 Japan, 🇺🇸 USA, 🇬🇧 UK, 🇩🇪 Germany, 🇫🇷 France, 🇸🇬 Singapore, 🇭🇰 Hong Kong, 🇨🇳 China, 🇮🇳 India, 🇦🇺 Australia, 🇸🇦 Saudi Arabia, 🇦🇪 UAE, 🇮🇷 Iran, 🇹🇼 Taiwan.
- **Holiday Rule Engine**: Fixed-date rules, floating rules (e.g. Thanksgiving), Easter-based rules, Hijri-based rules with full DST and leap-year awareness.
- **Exported Types**: `CountryCode`, `PublicHoliday`, `HolidayRule`, `HolidayRegistry`.

## [0.1.4] - 2026-09-08

### Added

- **TimeZone Engine & Cross-Zone Formatting Operations**:
  - `formatInTimeZone(date, timeZone, pattern, options?)`: Format any date, instant, or ISO string in any IANA time zone (e.g. `America/New_York`, `Asia/Tokyo`, `Europe/London`) with full LDML pattern tokens.
  - `getTimeZoneOffset(date, timeZone)`: Returns exact offset string (e.g. `"+07:00"`, `"-05:00"`) and millisecond offset with complete Daylight Saving Time (DST) transition fidelity.
  - `isSameTimeZone(tz1, tz2)`: Compares two IANA timezone identifiers for canonical or behavioral equality.
- **Pattern Tokens Expansion**:
  - Full timezone token support in pattern formatter: `z`, `zzzz`, `Z`, `ZZZZ`, `xxx`, `X`, `v`, `vvvv`, `O`, `OOOO`.
- **Exported Types**:
  - `FormatInTimeZoneOptions`, `TimeZoneOffsetResult`.

## [0.1.3] - 2026-09-07

### Added

- **Business & Working Days Convenience Helpers** for enterprise, HR, logistics, and fintech operations:
  - **Weekend & Weekday Predicates**:
    - `isWeekend(date)`: Returns `true` if date is Saturday or Sunday.
    - `isWeekday(date)`: Returns `true` if date is Monday through Friday.
  - **Business Days Arithmetic**:
    - `addBusinessDays(date, n)`: Adds business days, skipping Saturdays and Sundays automatically with $O(1)$ weekly fast-path.
    - `subtractBusinessDays(date, n)`: Subtracts business days, skipping weekends.
  - **Working Days Difference**:
    - `diffInBusinessDays(left, right)`: Returns signed count of working days between two dates (`left - right`).
- **Universal Cross-Calendar Precision**:
  - Seamless support for `LocalDate` and all supported calendar systems (Thai Buddhist, Japanese Reiwa, Hijri, Persian, etc.).

## [0.1.3] - 2026-09-07

### Added

- **Business & Working Days Convenience Helpers** for enterprise, HR, logistics, and fintech operations:
  - **Weekend & Weekday Predicates**:
    - `isWeekend(date)`: Returns `true` if date is Saturday or Sunday.
    - `isWeekday(date)`: Returns `true` if date is Monday through Friday.
  - **Business Days Arithmetic**:
    - `addBusinessDays(date, n)`: Adds business days, skipping Saturdays and Sundays automatically with $O(1)$ weekly fast-path.
    - `subtractBusinessDays(date, n)`: Subtracts business days, skipping weekends.
  - **Working Days Difference**:
    - `diffInBusinessDays(left, right)`: Returns signed count of working days between two dates (`left - right`).
- **Universal Cross-Calendar Precision**:
  - Seamless support for `LocalDate` and all supported calendar systems (Thai Buddhist, Japanese Reiwa, Hijri, Persian, etc.).

## [0.1.2] - 2026-09-06

### Added

- **Time & Instant Convenience Helpers**:
  - **Day Boundary Helpers**: `startOfDay(input)` (00:00:00.000) and `endOfDay(input)` (23:59:59.999) accepting `LocalDate` or `LocalDateTime`.
  - **Temporal Expiration & Status**: `isPast(target)` and `isFuture(target)` for Instant, Date, or numeric timestamps.
  - **Polymorphic Time Arithmetic**:
    - `addHours(target, n)` / `subtractHours(target, n)`
    - `addMinutes(target, n)` / `subtractMinutes(target, n)`
    - `addSeconds(target, n)` / `subtractSeconds(target, n)`
    - Seamless polymorphic support for `LocalTime`, `LocalDateTime`, and `Instant` with automatic calendar-date rollover across midnights and leap days.
- **Exported Types**: `TimeOrDateTimeOrInstant` in root barrel.

## [0.1.1] - 2026-09-05

### Added

- **Daily Convenience Helpers** for high-frequency developer workflows:
  - **Comparison Helpers**: `isBefore(d1, d2)`, `isAfter(d1, d2)`, `isEqual(d1, d2)`, `isSameDay(d1, d2)`, `isBetween(date, start, end, inclusivity)`, `isToday(date, timeZone)`.
  - **Date Arithmetic Shortcuts**: `addDays(d, n)`, `subtractDays(d, n)`, `addMonths(d, n)`, `subtractMonths(d, n)`, `addYears(d, n)`, `subtractYears(d, n)`, and `diffInDays(left, right)`.
  - **Date Boundary Helpers**: `startOfMonth(date)`, `endOfMonth(date)`, `startOfYear(date)`, `endOfYear(date)`.
- **Universal Cross-Calendar Precision**:
  - Seamless support for `LocalDate` and all supported `CalendarDate` systems:
    - 🇹🇭 Thai Buddhist (`buddhist`) with BE leap year handling.
    - 🇯🇵 Japanese Era (`japanese`) with seamless era rollover (e.g. Heisei to Reiwa).
    - 🇹🇼 Republic of China / Minguo (`roc`).
    - 🇮🇷 Persian / Solar Hijri (`persian`).
    - 🇸🇦 Islamic Civil (`islamic-civil`).
    - 🇮🇳 Indian National Saka (`indian`).
    - 🌐 Gregorian (`gregory`) and ISO 8601 (`iso8601`).
- Exported convenience types `DateOrCalendarDate` and `IntervalInclusivity` from root barrel.

## [0.1.1] - 2026-09-05

### Added

- **Daily Convenience Helpers** for high-frequency developer workflows:
  - **Comparison Helpers**: `isBefore(d1, d2)`, `isAfter(d1, d2)`, `isEqual(d1, d2)`, `isSameDay(d1, d2)`, `isBetween(date, start, end, inclusivity)`, `isToday(date, timeZone)`.
  - **Date Arithmetic Shortcuts**: `addDays(d, n)`, `subtractDays(d, n)`, `addMonths(d, n)`, `subtractMonths(d, n)`, `addYears(d, n)`, `subtractYears(d, n)`, and `diffInDays(left, right)`.
  - **Date Boundary Helpers**: `startOfMonth(date)`, `endOfMonth(date)`, `startOfYear(date)`, `endOfYear(date)`.
- **Universal Cross-Calendar Precision**:
  - Seamless support for `LocalDate` and all supported `CalendarDate` systems:
    - 🇹🇭 Thai Buddhist (`buddhist`) with BE leap year handling.
    - 🇯🇵 Japanese Era (`japanese`) with seamless era rollover (e.g. Heisei to Reiwa).
    - 🇹🇼 Republic of China / Minguo (`roc`).
    - 🇮🇷 Persian / Solar Hijri (`persian`).
    - 🇸🇦 Islamic Civil (`islamic-civil`).
    - 🇮🇳 Indian National Saka (`indian`).
    - 🌐 Gregorian (`gregory`) and ISO 8601 (`iso8601`).
- Exported convenience types `DateOrCalendarDate` and `IntervalInclusivity` from root barrel.

### Added

- Worldwide official native presets for 10 world regions: US (`en-US`), UK (`en-GB`), Germany (`de-DE`), France (`fr-FR`), China (`zh-CN`), Taiwan (`zh-TW`), Spain (`es-ES`), Saudi Arabia (`ar-SA`), Japan (`ja-JP`), and Thailand (`th-TH`).
- ISO 8601 Ordinal Date (Day of Year) computation (`getDayOfYear`, `formatOrdinalDate`).
- NASA/IAU benchmark astronomical Julian Day Number (`toJulianDayNumber`) and Modified Julian Day (`toModifiedJulianDay`).
- Fiscal Year & Calendar Quarter engines with configurable starting months for enterprise accounting.
- Strict RFC 2822 / RFC 5322 HTTP-date and SMTP email timestamp formatter (`formatRfc2822`).
- OpenSSF Scorecard supply chain auditing and CodeQL AST semantic security workflows.
- GitHub Branch Ruleset protection with exclusive CODEOWNERS authorization for `@ParkPawapon`.

### Changed

- Upgraded package tooling to pnpm 11.25.0 and Node types to 26.4.0.
- Enhanced Clean Architecture static boundary verification.
- Enforced zero runtime dependencies guarantee (`dependencies: {}`).

---

## [0.1.0] - 2026-09-03

### Added

- Initial enterprise release of `@intech-software/chronera`.
- Core domain date and time primitives: `AbsoluteDay`, `LocalDate`, `LocalTime`, `LocalDateTime`, `Instant`, `CalendarDate`.
- Civil calendar adapters: Gregorian, Thai Buddhist, Hijri (Tabular, Civil, Umm al-Qura), ROC (Minguo), Japanese Era (Reiwa, Heisei, Showa, Taisho, Meiji), Indian National Saka, and Persian Solar Hijri.
- High-performance LDML format string parser with zero runtime dependencies.
- Multi-package manager support verified across `npm`, `pnpm`, `yarn` (PnP), and `bun`.
