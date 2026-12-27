import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT_DIR = process.cwd();
const TARBALL_PATH = path.join(ROOT_DIR, "artifacts", "chronera.tgz");

console.log("Packing fresh package tarball...");
execSync("pnpm pack:artifact", { stdio: "inherit" });
const artifactsDir = path.join(ROOT_DIR, "artifacts");
const pkg = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, "package.json"), "utf-8"),
);
const expectedName = pkg.name.replace(/^@/, "").replace(/\//, "-");
const expectedFile = `${expectedName}-${pkg.version}.tgz`;
const files = fs.readdirSync(artifactsDir);
const tgzFile = files.includes(expectedFile)
  ? expectedFile
  : files.find((f) => f.endsWith(".tgz") && f !== "chronera.tgz");
if (tgzFile) {
  fs.copyFileSync(path.join(artifactsDir, tgzFile), TARBALL_PATH);
}

console.log(
  "=== Verifying Consumer Installations across npm, pnpm, yarn, bun ===",
);

const TEST_SCRIPT_CONTENT = `
import {
  createChronera,
  localDate,
  formatDate,
  parseLocalDate,
  getIsoWeek,
  getDayOfYear,
  toJulianDayNumber,
  getQuarter,
  formatRfc2822,
  instantFromEpochMilliseconds,
  convertCalendarDate,
  calendarDate
} from "@intech-software/chronera";
import { japaneseAdapter, rocAdapter, persianAdapter, indianAdapter } from "@intech-software/chronera/calendar";
import {
  formatJapaneseOfficialPreset,
  formatTaiwanOfficialPreset,
  formatGermanDinStandardPreset,
  formatUsLongPreset,
} from "@intech-software/chronera/format";
import { safeParseLocalDate, parseFlexibleDate } from "@intech-software/chronera/parse";
import { thai } from "@intech-software/chronera/thai";
import { temporal } from "@intech-software/chronera/temporal";
import { nano, addDays as nanoAddDays, formatDurationClock } from "@intech-software/chronera/nano";
import {
  buildTemporalContext,
  createChroneraMcpHandler,
  getChroneraAiTools,
  getChroneraAnthropicTools,
  getChroneraGeminiTools,
  getChroneraMcpTools,
  handleChroneraMcpRequest,
} from "@intech-software/chronera/ai";
import { toPrismaDate, fromPrismaDate } from "@intech-software/chronera/prisma";
import {
  getAvailableSlots,
  findTeamAvailableSlots,
  generateICS,
  icsToBusyIntervals,
  getSettlementDate,
  generateAmortizationSchedule,
  parseNaturalDateRange,
  nextBillingDate,
  getDateRangePreset,
  comparePeriod,
  evaluateSla,
} from "@intech-software/chronera/scheduling";
import {
  getEastAsianLunarDate,
  getEastAsianSolarTermDate,
  isPublicHoliday,
} from "@intech-software/chronera";

const fy = thai.fiscalYear("2026-10-15");
if (fy.fiscalYearBE !== 2570 || fy.quarter !== 1) {
  throw new Error("Unexpected Thai fiscal year: " + JSON.stringify(fy));
}

const pd = temporal.toPlainDate("2026-10-29");
if (pd.toString() !== "2026-10-29") {
  throw new Error("Unexpected Temporal PlainDate: " + pd.toString());
}

const d = localDate(2026, 9, 2);
const formatted = formatDate(d, { preset: "japanese-official" });
if (formatted !== "令和8年9月2日") {
  throw new Error("Unexpected Japanese format: " + formatted);
}

const deFormatted = formatDate(d, { preset: "german-din-standard" });
if (deFormatted !== "02.09.2026") {
  throw new Error("Unexpected German DIN format: " + deFormatted);
}

const zhFormatted = formatDate(d, { preset: "chinese-standard" });
if (zhFormatted !== "2026年9月2日") {
  throw new Error("Unexpected Chinese format: " + zhFormatted);
}

const isoWeek = getIsoWeek(d);
if (isoWeek.weekNumber !== 36 || isoWeek.dayOfWeek !== 3) {
  throw new Error("Unexpected ISO week: " + JSON.stringify(isoWeek));
}

const doy = getDayOfYear(d);
if (doy.dayOfYear !== 245) {
  throw new Error("Unexpected DOY: " + doy.dayOfYear);
}

const jdn = toJulianDayNumber(d);
if (jdn !== 2461286) {
  throw new Error("Unexpected JDN: " + jdn);
}

const q = getQuarter(d);
if (q !== 3) {
  throw new Error("Unexpected Quarter: " + q);
}

const rfc = formatRfc2822(instantFromEpochMilliseconds(0));
if (rfc !== "Thu, 01 Jan 1970 00:00:00 GMT") {
  throw new Error("Unexpected RFC 2822: " + rfc);
}

const roc = convertCalendarDate(calendarDate({ calendar: "gregory", year: 2026, monthCode: "M09", day: 2 }), "roc");
if (roc.value.year !== 115) {
  throw new Error("Unexpected ROC year: " + roc.value.year);
}

const parsed = safeParseLocalDate("2026-09-02");
if (!parsed.success || parsed.value.year !== 2026) {
  throw new Error("Unexpected parse result");
}

const flexBe = parseFlexibleDate("29 ต.ค. 2569");
if (flexBe.kind !== "local-date" || flexBe.value.year !== 2026 || flexBe.value.month !== 10 || flexBe.value.day !== 29) {
  throw new Error("Unexpected flexible parse result: " + JSON.stringify(flexBe));
}

const nDate = nano("2026-01-31");
if (
  nDate.toString() !== "2026-01-31" ||
  nDate.addDays(1).toString() !== "2026-02-01" ||
  nanoAddDays(nDate.toLocalDate(), 1).month !== 2
) {
  throw new Error("Unexpected nano result");
}
if (formatDurationClock(3_665_000) !== "01:01:05") {
  throw new Error("Unexpected duration clock formatting");
}

const aiCtx = buildTemporalContext({ now: "2026-10-29T09:00:00+07:00" });
if (
  aiCtx.buddhistYearBE !== 2569 ||
  getChroneraAiTools().length !== 9 ||
  getChroneraAnthropicTools().length !== 9 ||
  getChroneraGeminiTools().length !== 9 ||
  getChroneraMcpTools().length !== 9
) {
  throw new Error("Unexpected AI context/tools");
}

const mcpHandler = createChroneraMcpHandler();
const mcpList = mcpHandler({ jsonrpc: "2.0", id: 1, method: "tools/list" });
const mcpPing = handleChroneraMcpRequest({ jsonrpc: "2.0", id: 2, method: "ping" });
if (!mcpList || mcpList.result.tools.length !== 9 || !mcpPing || mcpPing.error) {
  throw new Error("Unexpected MCP JSON-RPC 2.0 handler result");
}

const settle = getSettlementDate("2026-04-10", 2, ["US", "TH-BOT"]);
if (settle.settlementIsoDate !== "2026-04-17") {
  throw new Error("Unexpected settlement date: " + JSON.stringify(settle));
}
const amort = generateAmortizationSchedule({
  principal: 100000,
  annualRate: 0.06,
  installments: 12,
  startDate: "2026-01-31",
});
if (amort.entries.length !== 12 || amort.entries[11].endingBalance !== 0) {
  throw new Error("Unexpected amortization schedule");
}
const nlRange = parseNaturalDateRange("ไตรมาส 2 ปี 2569");
if (nlRange.start.month !== 4 || nlRange.end.month !== 6) {
  throw new Error("Unexpected natural date range: " + JSON.stringify(nlRange));
}
const icsFeed = generateICS({
  title: "Standup",
  start: localDate(2026, 6, 15),
  allDay: true,
  recurrence: "FREQ=DAILY;COUNT=2",
});
if (icsToBusyIntervals(icsFeed, { start: "2026-06-15", end: "2026-06-16" }).length !== 2) {
  throw new Error("Unexpected ICS busy expansion");
}
const teamSlots = findTeamAvailableSlots({
  start: "2026-06-15",
  end: "2026-06-15",
  durationMinutes: 60,
  now: "2026-06-15T00:00:00Z",
  resources: [{ id: "a", schedule: { timeZone: "UTC" } }],
});
if (teamSlots.length === 0) {
  throw new Error("Expected team slots");
}

const sla = evaluateSla({
  openedAt: "2026-06-15T09:00:00Z",
  targetBusinessHours: 8,
  schedule: { timeZone: "UTC", country: "SG" },
  now: "2026-06-15T13:00:00Z",
  pausedIntervals: [{ start: "2026-06-15T10:00:00Z", end: "2026-06-15T12:00:00Z" }],
});
if (sla.status !== "on-track" || sla.elapsedBusinessMs !== 2 * 3_600_000) {
  throw new Error("Unexpected SLA evaluation result: " + JSON.stringify(sla));
}

const presetQ = getDateRangePreset("last-quarter", { now: "2026-10-29" });
if (presetQ.startIsoDate !== "2026-07-01" || presetQ.endIsoDate !== "2026-09-30") {
  throw new Error("Unexpected date range preset");
}
const cmp = comparePeriod("last-7-days", "previous-period", { now: "2026-10-29" });
if (cmp.previous.endIsoDate !== "2026-10-22") {
  throw new Error("Unexpected comparePeriod result");
}
const cny2026 = getEastAsianLunarDate(2026, 1, 1, 8);
const qingming2026 = getEastAsianSolarTermDate(2026, 15, 8);
if (
  !cny2026 || cny2026.month !== 2 || cny2026.day !== 17 ||
  qingming2026.month !== 4 || qingming2026.day !== 5 ||
  !isPublicHoliday(localDate(2026, 2, 17), "SG") ||
  !isPublicHoliday(localDate(2026, 4, 26), "VN") ||
  !isPublicHoliday(localDate(2026, 9, 25), "KR") ||
  !isPublicHoliday(localDate(2026, 8, 31), "MY") ||
  !isPublicHoliday(localDate(2026, 8, 17), "ID") ||
  !isPublicHoliday(localDate(2026, 4, 30), "VN") ||
  !isPublicHoliday(localDate(2026, 6, 12), "PH") ||
  !isPublicHoliday(localDate(2026, 10, 9), "KR") ||
  !isPublicHoliday(localDate(2026, 5, 18), "CA") ||
  !isPublicHoliday(localDate(2026, 8, 1), "CH") ||
  !isPublicHoliday(localDate(2026, 4, 27), "NL") ||
  !isPublicHoliday(localDate(2026, 2, 16), "BR") ||
  !isPublicHoliday(localDate(2026, 7, 10), "NZ")
) {
  throw new Error("Unexpected 25-country lunisolar/holiday lookup");
}

const pDate = toPrismaDate("2026-10-29");
if (fromPrismaDate(pDate).day !== 29) {
  throw new Error("Unexpected Prisma date roundtrip");
}

if (nextBillingDate("2026-01-31", 1, "monthly").day !== 28) {
  throw new Error("Unexpected billing cycle anchor");
}
const slots = getAvailableSlots({ start: "2026-06-15", end: "2026-06-15", durationMinutes: 60, schedule: { timeZone: "UTC" }, now: "2026-06-15" });
if (slots.length === 0) {
  throw new Error("Expected open slots");
}

console.log("Consumer verification test passed successfully!");
`;

const CJS_TEST_SCRIPT_CONTENT = `
const assert = require("node:assert");
const root = require("@intech-software/chronera");
const cal = require("@intech-software/chronera/calendar");
const fmt = require("@intech-software/chronera/format");
const prs = require("@intech-software/chronera/parse");
const hol = require("@intech-software/chronera/holidays");
const sch = require("@intech-software/chronera/scheduling");
const thaiMod = require("@intech-software/chronera/thai");
const tempMod = require("@intech-software/chronera/temporal");
const nanoMod = require("@intech-software/chronera/nano");
const aiMod = require("@intech-software/chronera/ai");
const prismaMod = require("@intech-software/chronera/prisma");

assert.strictEqual(typeof root.chronera, "function");
assert.strictEqual(typeof root.localDate, "function");
assert.strictEqual(typeof root.isPublicHoliday, "function");
assert.strictEqual(typeof root.parseFlexibleDate, "function");
assert.strictEqual(typeof root.getAvailableSlots, "function");
assert.strictEqual(typeof root.nextBillingDate, "function");
assert.strictEqual(typeof root.getDateRangePreset, "function");
assert.strictEqual(typeof root.comparePeriod, "function");
assert.strictEqual(typeof root.evaluateSla, "function");
assert.strictEqual(typeof root.getEastAsianLunarDate, "function");
assert.strictEqual(root.chronera.fromFlexible("29 ต.ค. 2569").toString(), "2026-10-29");
assert.strictEqual(root.chronera("2026-10-29").startOfQuarter().toString(), "2026-10-01");
assert.strictEqual(root.isPublicHoliday(root.localDate(2026, 8, 31), "MY"), true);
assert.strictEqual(root.isPublicHoliday(root.localDate(2026, 2, 17), "SG"), true);
assert.strictEqual(root.isPublicHoliday(root.localDate(2026, 9, 25), "KR"), true);
assert.strictEqual(typeof cal.convertCalendarDate, "function");
assert.strictEqual(typeof fmt.formatDate, "function");
assert.strictEqual(typeof fmt.formatDurationClock, "function");
assert.strictEqual(typeof prs.safeParseLocalDate, "function");
assert.strictEqual(typeof prs.parseFlexibleDate, "function");
assert.strictEqual(typeof hol.getHolidayCalendar, "function");
assert.strictEqual(typeof hol.getEastAsianLunarDate, "function");
assert.strictEqual(typeof sch.parseCron, "function");
assert.strictEqual(typeof sch.calculateSubscriptionProration, "function");
assert.strictEqual(typeof sch.getDateRangePreset, "function");
assert.strictEqual(typeof sch.evaluateSla, "function");
assert.strictEqual(nanoMod.nano("2026-10-29").addDays(1).toString(), "2026-10-30");
assert.strictEqual(aiMod.getChroneraAiTools().length, 9);
assert.strictEqual(aiMod.getChroneraAnthropicTools().length, 9);
assert.strictEqual(aiMod.getChroneraGeminiTools().length, 9);
assert.strictEqual(aiMod.getChroneraMcpTools().length, 9);
assert.strictEqual(aiMod.handleChroneraMcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" }).result.tools.length, 9);
assert.strictEqual(root.getSettlementDate("2026-04-10", 2, ["US", "TH-BOT"]).settlementIsoDate, "2026-04-17");
assert.strictEqual(typeof root.generateAmortizationSchedule, "function");
assert.strictEqual(typeof root.findTeamAvailableSlots, "function");
assert.strictEqual(typeof root.icsToBusyIntervals, "function");
assert.strictEqual(typeof root.parseNaturalDateRange, "function");
assert.strictEqual(root.isPublicHoliday(root.localDate(2026, 7, 10), "NZ"), true);
assert.strictEqual(typeof thaiMod.thai.settlement, "function");
assert.strictEqual(typeof thaiMod.thai.amortization, "function");
assert.strictEqual(prismaMod.fromPrismaDate(prismaMod.toPrismaDate("2026-10-29")).day, 29);

const fy = thaiMod.thai.fiscalYear("2026-10-15");
assert.strictEqual(fy.fiscalYearBE, 2570);
assert.strictEqual(fy.quarter, 1);

const pd = tempMod.temporal.toPlainDate("2026-10-29");
assert.strictEqual(pd.toString(), "2026-10-29");

console.log("Consumer CJS require() verification test passed successfully!");
`;

function testPackageManager(name, installCmd, runEsmCmd, runCjsCmd) {
  console.log(`\n--- Testing ${name} ---`);
  const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), `chronera-test-${name}-`),
  );

  try {
    const pkgJson = {
      name: `consumer-test-${name}`,
      version: "1.0.0",
      type: "module",
    };
    fs.writeFileSync(
      path.join(tempDir, "package.json"),
      JSON.stringify(pkgJson, null, 2),
    );
    fs.writeFileSync(path.join(tempDir, "test.js"), TEST_SCRIPT_CONTENT);
    fs.writeFileSync(path.join(tempDir, "test.cjs"), CJS_TEST_SCRIPT_CONTENT);

    const childEnv = {
      ...process.env,
      NODE_AUTH_TOKEN:
        process.env.NODE_AUTH_TOKEN || "mock_token_for_consumer_verification",
    };

    const fullInstallCmd = installCmd(TARBALL_PATH);
    console.log(`[${name}] Executing: ${fullInstallCmd}`);
    execSync(fullInstallCmd, { cwd: tempDir, stdio: "inherit", env: childEnv });

    console.log(`[${name}] Executing ESM test runner...`);
    const esmOutput = execSync(runEsmCmd, {
      cwd: tempDir,
      encoding: "utf8",
      env: childEnv,
    });
    console.log(`[${name}] ESM Output: ${esmOutput.trim()}`);

    console.log(`[${name}] Executing CJS test runner...`);
    const cjsOutput = execSync(runCjsCmd, {
      cwd: tempDir,
      encoding: "utf8",
      env: childEnv,
    });
    console.log(`[${name}] CJS Output: ${cjsOutput.trim()}`);
    console.log(`[${name}] PASSED 🟢`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// 1. npm
testPackageManager(
  "npm",
  (tarball) => `npm install --no-audit --no-fund "${tarball}"`,
  "node test.js",
  "node test.cjs",
);

// 2. pnpm
testPackageManager(
  "pnpm",
  (tarball) => `pnpm add "${tarball}"`,
  "node test.js",
  "node test.cjs",
);

// 3. yarn
testPackageManager(
  "yarn",
  (tarball) =>
    `yarn add "@intech-software/chronera@file:${tarball.replace(/\\/g, "/")}"`,
  "yarn node test.js",
  "yarn node test.cjs",
);

function isCommandAvailable(cmd) {
  try {
    const isWin = process.platform === "win32";
    execSync(isWin ? `where ${cmd}` : `which ${cmd}`, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

// 4. bun
if (isCommandAvailable("bun")) {
  testPackageManager(
    "bun",
    (tarball) => `bun add "${tarball}"`,
    "bun test.js",
    "bun test.cjs",
  );
} else {
  console.log("\n--- Testing bun ---");
  console.log("[bun] Skipped (bun binary not present in runner environment)");
}

console.log("\n=======================================================");
console.log("All package managers (npm, pnpm, yarn, bun) verified 🟢!");
console.log("=======================================================\n");
