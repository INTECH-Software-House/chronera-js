# Chronera v0.3.3: Zero-dependency Dual ESM+CJS date/calendar/Temporal engine for TypeScript

I built **[@intech-software/chronera](https://github.com/INTECH-Software-House/chronera-js)** (`Apache-2.0`, `"dependencies": {}`) to fix a recurring architectural pain in TypeScript backends & full-stack apps: JavaScript `Date` collapses wall-clock dates (`LocalDate`), exact timestamps (`Instant`), cultural calendars, and timezone-aware `ZonedDateTime` into a single mutable object that silently rolls `2026-02-30` into March.

### What makes the architecture different?

1. **Strict Branded Domain Types**: `LocalDate`, `Instant`, `ZonedDateTime`, `CalendarDate`, `LocalTime`, and `Duration` are separated at compile time, with both pure tree-shakable functions and an immutable `chronera()` fluent wrapper.
2. **O(1) Multi-Calendar Conversion**: 10 calendar adapters (`gregory`, `iso8601`, `buddhist`, `japanese`, `roc`, `persian`, `indian`, `islamic-civil`, `islamic-tbla`, `islamic-umalqura`) map via a universal integer `AbsoluteDay` pivot rather than $O(N^2)$ converter matrices.
3. **17 Tree-Shakable Dual ESM + CJS Entrypoints (`v0.3.3`)**: Verified green in `publint --strict` and `@arethetypeswrong/cli` (`node16-cjs`, `node16-esm`, `bundler`) across `npm`, `pnpm`, `yarn` (PnP), and `bun` — works out-of-the-box in both NestJS (`require()`) and Next.js App Router (`import`).
4. **Zero-Polyfill TC39 `Temporal` Bridge (`/temporal`)**: Bidirectional `toTemporal*` / `fromTemporal*` adapters that auto-use native `globalThis.Temporal` or frozen structural `Temporal*Like` objects without polyfills.
5. **Clean Architecture 2.0 Enforcement**: A custom 7-rule AST dependency checker (`scripts/check-architecture.ts`) verifies zero Node.js built-ins anywhere in `src/`, isolated domain layers, and strict cross-adapter isolation (`zod`, `valibot`, `arktype`, `drizzle`, `superjson`, `standard`, `react`, `compat`, `testing`).
6. **15-Country Holidays + Statutory Finance/HR (`/holidays`, `/thai`)**: Handles observed holiday substitution collisions (e.g. overlapping weekend Songkran or Boxing Day), Civil vs Bank settlement divergences, `ACT/365` & `ACT/ACT` day-count fractions, `Cron` / RFC 5545 `RRULE` / `.ics`, and Thai payroll/tax/SSO rules.

### Interactive Browser Workbench (No Mocks)

Runs directly on the built ESM output in your browser:

- **Workbench**: https://intech-software-house.github.io/chronera-js/
- **GitHub**: https://github.com/INTECH-Software-House/chronera-js
- **npm**: https://www.npmjs.com/package/@intech-software/chronera

Curious how folks here structure dual ESM+CJS subpath builds cleanly with TS 6 `NodeNext` + `attw` and separate `LocalDate` from `Instant` across Drizzle/Zod boundaries!
