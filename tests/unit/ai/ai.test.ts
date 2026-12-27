import { describe, expect, it } from "vitest";
import { instantFromEpochMilliseconds } from "../../../src/core/instant.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import {
  buildTemporalContext,
  createChroneraMcpHandler,
  executeChroneraToolCall,
  getChroneraAiTools,
  getChroneraAnthropicTools,
  getChroneraGeminiTools,
  getChroneraMcpTools,
  handleChroneraMcpRequest,
} from "../../../src/ai/index.js";

describe("AI Agent Temporal Grounding & Tool Calling", () => {
  it("buildTemporalContext handles defaults and explicit ISO string/Date/Instant/epoch inputs", () => {
    const fromDefault = buildTemporalContext();
    expect(fromDefault.timeZone).toBe("Asia/Bangkok");
    expect(fromDefault.buddhistYearBE).toBeGreaterThanOrEqual(2568);
    expect(fromDefault.promptText).toContain(
      "[Temporal Context (Asia/Bangkok)]",
    );

    const fromIso = buildTemporalContext({
      now: "2026-10-29T09:30:00+07:00",
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 60,
      locale: "en",
    });
    expect(fromIso.isoDate).toBe("2026-10-29");
    expect(fromIso.localTime).toBe("09:30:00");
    expect(fromIso.buddhistYearBE).toBe(2569);
    expect(fromIso.weekday).toBe("Thursday");
    expect(fromIso.isWeekend).toBe(false);
    expect(fromIso.thaiFiscalYearBE).toBe(2570);
    expect(fromIso.thaiFiscalQuarter).toBe(1);

    const ms = Date.parse("2026-12-20T12:00:00+07:00");
    const yearRollover = buildTemporalContext({
      now: ms,
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 20,
      locale: "en",
    });
    expect(yearRollover.isoDate).toBe("2026-12-20");
    expect(yearRollover.isWeekend).toBe(true);
    expect(yearRollover.upcomingHolidays.length).toBeGreaterThan(0);

    const fromDate = buildTemporalContext({
      now: new Date("2026-07-01T00:00:00Z"),
      timeZone: "UTC",
      horizonDays: 0,
      locale: "en",
    });
    expect(fromDate.isoDate).toBe("2026-07-01");
    expect(fromDate.promptText).toContain("Upcoming Holidays (0d): None");

    const fromInstant = buildTemporalContext({
      now: instantFromEpochMilliseconds(Date.parse("2026-04-13T05:00:00Z")),
      timeZone: "Asia/Bangkok",
      country: "TH",
      horizonDays: 5,
      locale: "th",
    });
    expect(fromInstant.isoDate).toBe("2026-04-13");
    expect(fromInstant.isCivilHoliday).toBe(true);
    expect(fromInstant.isCivilBusinessDay).toBe(false);
    expect(fromInstant.isBankHoliday).toBe(true);
    expect(fromInstant.isBankBusinessDay).toBe(false);
    expect(fromInstant.promptText).toContain(
      "[บริบทวันเวลาปัจจุบัน (Asia/Bangkok)]",
    );

    const thEmpty = buildTemporalContext({
      now: "2026-02-10T10:00:00+07:00",
      horizonDays: 0,
      locale: "th",
    });
    expect(thEmpty.promptText).toContain("ไม่มี");
  });

  it("buildTemporalContext rejects invalid now or invalid timeZone", () => {
    expect(() => buildTemporalContext({ now: "not-a-valid-date" })).toThrow(
      ChroneraError,
    );
    expect(() => buildTemporalContext({ now: Number.NaN })).toThrow(
      ChroneraError,
    );
    expect(() => buildTemporalContext({ timeZone: "Invalid/Zone" })).toThrow(
      ChroneraError,
    );
  });

  it("getChroneraAiTools, Anthropic, Gemini, and MCP formatters declare 9 tools (8 without Thai)", () => {
    const allTools = getChroneraAiTools();
    expect(allTools).toHaveLength(9);
    expect(allTools.map((t) => t.function.name)).toEqual([
      "chronera_parse_date",
      "chronera_business_day",
      "chronera_find_available_slots",
      "chronera_date_range_preset",
      "chronera_convert_calendar",
      "chronera_evaluate_sla",
      "chronera_settlement_date",
      "chronera_team_slots",
      "chronera_thai_compliance",
    ]);

    const coreOnly = getChroneraAiTools({ includeThaiTools: false });
    expect(coreOnly).toHaveLength(8);

    const anthropicTools = getChroneraAnthropicTools();
    expect(anthropicTools).toHaveLength(9);
    expect(anthropicTools[0]!.input_schema).toHaveProperty("type", "object");

    const geminiTools = getChroneraGeminiTools();
    expect(geminiTools).toHaveLength(9);
    expect(geminiTools[0]!.parameters).toHaveProperty("type", "object");
    expect(getChroneraGeminiTools({ includeThaiTools: false })).toHaveLength(8);

    const mcpTools = getChroneraMcpTools({ includeThaiTools: false });
    expect(mcpTools).toHaveLength(8);
    expect(mcpTools[0]!.inputSchema).toHaveProperty("type", "object");
  });

  it("executeChroneraToolCall runs all 4 tools cleanly and throws on invalid ops/inputs", () => {
    const parsedBe = executeChroneraToolCall("chronera_parse_date", {
      input: "29 ต.ค. 2569",
    }) as { kind: string; value: { year: number; month: number; day: number } };
    expect(parsedBe.kind).toBe("local-date");
    expect(parsedBe.value).toMatchObject({ year: 2026, month: 10, day: 29 });

    const parsedUs = executeChroneraToolCall("chronera_parse_date", {
      input: "05/06/2026",
      dayFirst: false,
    }) as { value: { month: number; day: number } };
    expect(parsedUs.value.month).toBe(5);
    expect(parsedUs.value.day).toBe(6);

    const bizCivil = executeChroneraToolCall("chronera_business_day", {
      date: "2026-04-13",
      country: "TH",
      addDays: 1,
    }) as { isBusinessDay: boolean; shiftedDate: string };
    expect(bizCivil.isBusinessDay).toBe(false);
    expect(bizCivil.shiftedDate).toBe("2026-04-16");

    const bizBank = executeChroneraToolCall("chronera_business_day", {
      date: "2026-05-01",
      country: "TH-BOT",
    }) as { isBusinessDay: boolean; shiftedDate: string };
    expect(bizBank.isBusinessDay).toBe(false);
    expect(bizBank.shiftedDate).toBe("2026-05-01");

    const bizBankShift = executeChroneraToolCall("chronera_business_day", {
      date: "2026-05-01",
      country: "TH-BANK",
      addDays: 1,
    }) as { shiftedDate: string };
    expect(bizBankShift.shiftedDate).toBe("2026-05-05");

    expect(() =>
      executeChroneraToolCall("chronera_business_day", {
        date: "1790000000",
      }),
    ).toThrow(ChroneraError);

    const slotsTh = executeChroneraToolCall("chronera_find_available_slots", {
      start: "2026-06-15",
      end: "2026-06-15",
      durationMinutes: 60,
      timeZone: "Asia/Bangkok",
      country: "TH",
    }) as unknown[];
    expect(slotsTh.length).toBeGreaterThan(0);

    const slotsDefault = executeChroneraToolCall(
      "chronera_find_available_slots",
      {
        start: "2026-06-15",
        end: "2026-06-15",
      },
    ) as unknown[];
    expect(slotsDefault.length).toBeGreaterThan(0);

    const fy = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "fiscal_year",
      date: "2026-10-15",
    }) as { fiscalYearBE: number };
    expect(fy.fiscalYearBE).toBe(2570);

    const payday = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "payday",
      year: 2026,
      month: 5,
    }) as { actualPayday: { year: number; month: number } };
    expect(payday.actualPayday).toMatchObject({ year: 2026, month: 5 });

    const tax = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "tax_deadline",
      taxForm: "PP30",
      year: 2026,
      month: 6,
      eFiling: true,
    }) as {
      taxForm: string;
      adjustedDeadline: { year: number; month: number };
    };
    expect(tax.taxForm).toBe("PP30");
    expect(tax.adjustedDeadline.year).toBe(2026);

    const sso = executeChroneraToolCall("chronera_thai_compliance", {
      operation: "sso_ceiling",
      year: 2026,
    }) as { maxWage: number };
    expect(sso.maxWage).toBe(17500);

    const rangePreset = executeChroneraToolCall("chronera_date_range_preset", {
      preset: "last-quarter",
      timeZone: "Asia/Bangkok",
      now: "2026-10-29",
    }) as { startIsoDate: string; endIsoDate: string; dayCount: number };
    expect(rangePreset.startIsoDate).toBe("2026-07-01");
    expect(rangePreset.endIsoDate).toBe("2026-09-30");
    expect(rangePreset.dayCount).toBe(92);

    const rangeCompare = executeChroneraToolCall("chronera_date_range_preset", {
      preset: "last-7-days",
      timeZone: "UTC",
      now: "2026-10-29",
      weekStartsOn: 7,
      compare: "previous-period",
    }) as {
      mode: string;
      current: { startIsoDate: string };
      previous: { startIsoDate: string; endIsoDate: string };
    };
    expect(rangeCompare.mode).toBe("previous-period");
    expect(rangeCompare.current.startIsoDate).toBe("2026-10-23");
    expect(rangeCompare.previous.startIsoDate).toBe("2026-10-16");
    expect(rangeCompare.previous.endIsoDate).toBe("2026-10-22");

    const convBe = executeChroneraToolCall("chronera_convert_calendar", {
      date: "2026-10-29",
      targetCalendar: "buddhist",
    }) as { year: number; targetCalendar: string };
    expect(convBe.targetCalendar).toBe("buddhist");
    expect(convBe.year).toBe(2569);

    const convJp = executeChroneraToolCall("chronera_convert_calendar", {
      date: "29 ต.ค. 2569",
      targetCalendar: "japanese",
    }) as { era?: string; eraYear?: number };
    expect(convJp.era).toBe("reiwa");
    expect(convJp.eraYear).toBe(8);

    expect(() =>
      executeChroneraToolCall("chronera_convert_calendar", {
        date: "1790000000",
        targetCalendar: "buddhist",
      }),
    ).toThrow(ChroneraError);

    expect(() =>
      executeChroneraToolCall("chronera_thai_compliance", {
        operation: "unknown_op",
      }),
    ).toThrow(ChroneraError);

    const slaPaused = executeChroneraToolCall("chronera_evaluate_sla", {
      openedAt: "2026-06-15T09:00:00Z",
      targetBusinessHours: 8,
      timeZone: "UTC",
      country: "SG",
      now: "2026-06-15T13:00:00Z",
      pausedIntervals: [
        { start: "2026-06-15T10:00:00Z", end: "2026-06-15T12:00:00Z" },
      ],
    }) as {
      status: string;
      elapsedBusinessMs: number;
      pausedBusinessMs: number;
      isPaused: boolean;
    };
    expect(slaPaused.status).toBe("on-track");
    expect(slaPaused.elapsedBusinessMs).toBe(2 * 3_600_000);
    expect(slaPaused.pausedBusinessMs).toBe(2 * 3_600_000);
    expect(slaPaused.isPaused).toBe(false);

    const slaMet = executeChroneraToolCall("chronera_evaluate_sla", {
      openedAt: "2026-06-15T09:00:00Z",
      targetBusinessHours: 4,
      resolvedAt: "2026-06-15T11:30:00Z",
    }) as { status: string; breachedByMs: number };
    expect(slaMet.status).toBe("met");
    expect(slaMet.breachedByMs).toBe(0);

    const settlement = executeChroneraToolCall("chronera_settlement_date", {
      tradeDate: "2026-04-10",
      settlementDays: 2,
      calendars: ["US", "TH-BOT"],
      convention: "following",
    }) as {
      settlementIsoDate: string;
      calendars: string[];
      skippedDays: { isoDate: string; closedCalendars: string[] }[];
    };
    expect(settlement.settlementIsoDate).toBe("2026-04-17");
    expect(settlement.calendars).toEqual(["US", "TH-BOT"]);
    expect(settlement.skippedDays.length).toBeGreaterThanOrEqual(5);

    const teamSlots = executeChroneraToolCall("chronera_team_slots", {
      start: "2026-06-15",
      end: "2026-06-15",
      durationMinutes: 60,
      mode: "any",
      displayTimeZone: "Asia/Bangkok",
      resources: [
        { id: "alice", timeZone: "Asia/Bangkok", country: "TH" },
        {
          id: "bob",
          timeZone: "Asia/Singapore",
          country: "SG",
          busy: [
            {
              start: "2026-06-15T02:00:00Z",
              end: "2026-06-15T03:00:00Z",
            },
          ],
        },
      ],
    }) as { availableResourceIds: string[] }[];
    expect(teamSlots.length).toBeGreaterThan(1);
    // 08:00-09:00 ICT = 09:00-10:00 SGT (only Bob open in Singapore)
    expect(teamSlots[0]!.availableResourceIds).toEqual(["bob"]);
    // 09:00-10:00 ICT = 02:00-03:00Z (Bob is busy, Alice is free in Bangkok)
    expect(teamSlots[1]!.availableResourceIds).toEqual(["alice"]);

    expect(() => executeChroneraToolCall("nonexistent_tool", {})).toThrow(
      ChroneraError,
    );
  });

  it("handleChroneraMcpRequest & createChroneraMcpHandler support full MCP JSON-RPC 2.0 lifecycle", () => {
    const handler = createChroneraMcpHandler({
      serverName: "enterprise-chronera-mcp",
      serverVersion: "0.3.7",
    });

    const init = handler({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {},
    });
    expect(init?.result).toMatchObject({
      protocolVersion: "2025-03-26",
      serverInfo: {
        name: "enterprise-chronera-mcp",
        version: "0.3.7",
      },
    });

    const defaultInit = handleChroneraMcpRequest({
      jsonrpc: "2.0",
      id: 11,
      method: "initialize",
    });
    expect(defaultInit?.result).toMatchObject({
      serverInfo: { version: "0.3.7" },
    });

    expect(
      handler({
        jsonrpc: "2.0",
        method: "notifications/initialized",
      }),
    ).toBeNull();
    expect(
      handler({
        jsonrpc: "2.0",
        method: "notifications/cancelled",
      }),
    ).toBeNull();

    const ping = handler({ jsonrpc: "2.0", id: "p-1", method: "ping" });
    expect(ping).toEqual({ jsonrpc: "2.0", id: "p-1", result: {} });

    const list = handleChroneraMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const listResult = list?.result as { tools: unknown[] };
    expect(listResult.tools).toHaveLength(9);

    const listCore = handleChroneraMcpRequest(
      { jsonrpc: "2.0", id: 20, method: "tools/list" },
      { includeThaiTools: false },
    );
    expect((listCore?.result as { tools: unknown[] }).tools).toHaveLength(8);

    const callOk = handler({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "chronera_parse_date",
        arguments: { input: "29 ต.ค. 2569" },
      },
    });
    const callOkRes = callOk?.result as {
      isError: boolean;
      content: { type: string; text: string }[];
    };
    expect(callOkRes.isError).toBe(false);
    expect(JSON.parse(callOkRes.content[0]!.text)).toMatchObject({
      kind: "local-date",
      value: { year: 2026, month: 10, day: 29 },
    });

    const callErr = handler({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "unknown_chronera_tool",
      },
    });
    expect((callErr?.result as { isError: boolean }).isError).toBe(true);

    const invalidParams = handler({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { arguments: {} },
    });
    expect(invalidParams?.error?.code).toBe(-32602);

    const unknownMethod = handler({
      jsonrpc: "2.0",
      id: 6,
      method: "resources/list",
    });
    expect(unknownMethod?.error?.code).toBe(-32601);

    const invalidReq = handleChroneraMcpRequest(null);
    expect(invalidReq?.error?.code).toBe(-32600);
    expect(
      handleChroneraMcpRequest({ jsonrpc: "1.0", id: 7, method: "ping" })?.error
        ?.code,
    ).toBe(-32600);
  });
});
