---
title: "Why Your Enterprise App Needs Clean Architecture for Dates (Dual ESM/CJS, Multi-Calendar, TC39 Temporal & Zero Deps)"
published: true
description: "How @intech-software/chronera models dates as immutable branded unions, bridges TC39 Temporal without polyfills, supports 17 ESM+CJS subpaths, and handles statutory banking/HR holidays."
tags: typescript, javascript, cleanarchitecture, temporal
---

Every TypeScript engineer has hit the infamous **JavaScript `Date` rollover trap**:

```typescript
// Standard JS Date silently turns Feb 30 into March 2!
new Date(2026, 1, 30); // -> 2026-03-02T...
```

And things get significantly harder in enterprise systems:

- Storing a user's birthday or invoice due date as a UTC timestamp causes **off-by-one-day bugs** across timezones (`Asia/Bangkok` `+07:00` vs `UTC`).
- Adding 2 days in financial settlements isn't `date + 2` — it requires distinguishing **civil public holidays** from **central bank settlement holidays**, resolving consecutive weekend holiday collisions, and rolling end-of-month payroll backwards (`preceding`) or credit terms forward (`modified-following`).
- Supporting NestJS backends (`CommonJS require()`) alongside Next.js / Edge SSR frontends (`ESM`) without bloating bundle size or breaking tree-shaking.

That is why we engineered **[`@intech-software/chronera`](https://github.com/INTECH-Software-House/chronera-js)** (`v0.3.3`) — a **zero-dependency**, **dual ESM + CommonJS** date, time, multi-calendar, TC39 `Temporal` interop, and enterprise compliance toolkit built on **Clean Architecture 2.0**.

---

## 1. Separate Domain Primitives (`LocalDate` vs `Instant` vs `ZonedDateTime`)

Chronera splits temporal concepts cleanly using discriminated unions instead of overloading one mutable `Date` class:

- **`LocalDate`**: Pure wall-clock calendar date (`2026-10-29`) without timezone drift.
- **`Instant`**: Exact point in time (`epochMilliseconds`).
- **`ZonedDateTime`**: Explicit wall-clock + IANA time zone + calendar system (e.g. `2026-10-29T07:15:00+07:00[Asia/Bangkok][u-ca=buddhist]`) with RFC 9557 IXDTF support and TC39 DST disambiguation (`"compatible"`, `"earlier"`, `"later"`, `"reject"`).
- **`CalendarDate`**: Cultural date across 10 calendar systems (`gregory`, `iso8601`, `buddhist`, `japanese`, `roc`, `persian`, `indian`, `islamic-civil`, `islamic-tbla`, `islamic-umalqura`) converting in **$O(1)$ arithmetic** through a universal scalar `AbsoluteDay` pivot.

```typescript
import {
  chronera,
  convertCalendarDate,
  localDate,
} from "@intech-software/chronera";

// Fluent immutable pipeline
const date = chronera("2026-10-29").addDays(7);
console.log(
  date.format({ locale: "th-TH", calendar: "buddhist", style: "long" }),
);
// -> "5 พฤศจิกายน 2569"

// Exact Japanese Imperial Reiwa Gannen (May 1, 2019) rollover
const reiwa = convertCalendarDate(
  {
    kind: "calendar-date",
    calendar: "gregory",
    year: 2019,
    monthCode: "M05",
    day: 1,
  },
  "japanese",
);
console.log(reiwa.value.era, reiwa.value.year); // "reiwa" 1
```

---

## 2. Clean Architecture 2.0 & 17 Tree-Shakable ESM + CJS Subpaths

Chronera enforces a **7-rule AST architecture boundary checker** (`scripts/check-architecture.ts`) in CI so core math never imports Node.js built-ins or adapter bloat (`zod`, `react`, `drizzle-orm`, `valibot`, `arktype`, `superjson`) and ecosystem adapters never cross-import one another.

Starting in **`v0.3.3`**, every single one of the **17 subpath entrypoints** ships verified dual ESM + CommonJS output (`node16-cjs`, `node16-esm`, `bundler` all green in `attw` and `publint --strict`):

```js
// NestJS / Jest CommonJS require() works out of the box!
const { chronera } = require("@intech-software/chronera");
const { thai } = require("@intech-software/chronera/thai");
const { temporal } = require("@intech-software/chronera/temporal");
```

---

## 3. Zero-Polyfill TC39 `Temporal` Interop Bridge

As native `Temporal` rolls out across V8/Chromium, Deno, Bun, and Node, `@intech-software/chronera/temporal` gives you zero-dependency bidirectional adapters today:

```typescript
import { temporal, fromTemporal } from "@intech-software/chronera/temporal";

// Uses native globalThis.Temporal when available, else immutable structural Temporal*Like
const tZdt = temporal.toZonedDateTime(
  "2026-10-29T07:15:00+07:00[Asia/Bangkok][u-ca=buddhist]",
);
const instance = fromTemporal(tZdt);
```

---

## 4. Real-World Enterprise Domain: Thai Banking, Payroll & Statutory Rules

Most i18n libraries treat local compliance as formatting strings. Chronera ships a dedicated `@intech-software/chronera/thai` engine covering real statutory rules:

- **Civil (`TH`) vs Bank of Thailand (`TH-BOT`) Holidays**: Distinguishes days where government offices close while banks stay open (e.g., Royal Ploughing Ceremony, Khao Phansa) vs National Labour Day (banks closed), with **automatic holiday substitution collision cascading** (e.g. Songkran 2029 weekend overlap).
- **Unlimited Suriyayatra Lunar Almanac**: Computes authentic lunisolar cycles (`อธิกมาส` เดือน 8 สองหน & `อธิกวาร`) and `วันพระ` dynamically for any year (`2020–2100+`).
- **Payroll, SSO & Labour Law Section 118**: Calculates corporate payday rollbacks (`thai.payday`), Revenue Department deadlines (`PND1`, `PND3`, `PND53`, `PP30`, `PND50`, `PND51`, `PND90`, `PND91` with `+8` e-Filing extension), Social Security stepped wage ceilings (`17,500` THB in 2569), `ACT/365` / `ACT/ACT` / `30/360` accrued interest with 15% WHT, 119-day probation cutoffs, and statutory severance (`400` days / `600,000` THB PIT exemption).

---

## 5. Try It Live (Zero Backend)

Explore all 7 calendar systems, Civil vs BOT divergence tables, Suriyayatra Wan Phra phases, and interactive Payroll/Tax calculators running live in your browser:

- **Live Interactive Workbench**: https://intech-software-house.github.io/chronera-js/
- **GitHub Repository**: https://github.com/INTECH-Software-House/chronera-js
- **npm Package**: https://www.npmjs.com/package/@intech-software/chronera
- **License**: Apache-2.0 (`0` runtime dependencies, `91.7%+` test coverage across `858+` tests).

If modeling temporal domain boundaries cleanly solves real bugs in your TypeScript or NestJS/Next.js stack, a star on GitHub or feedback on the type contracts is always appreciated!
