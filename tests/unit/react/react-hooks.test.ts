import { describe, expect, it } from "vitest";
import {
  useNow,
  useTimeAgo,
  useCalendarGrid,
  useCountdown,
  useBusinessHours,
  useElapsedTime,
  useDateRange,
} from "../../../src/react/index.js";
import { chronera } from "../../../src/chronera.js";
import React from "react";
import { renderToString } from "react-dom/server";

describe("React Reactive Hooks", () => {
  it("exports all documented hooks", () => {
    expect(typeof useNow).toBe("function");
    expect(typeof useTimeAgo).toBe("function");
    expect(typeof useCalendarGrid).toBe("function");
    expect(typeof useCountdown).toBe("function");
    expect(typeof useBusinessHours).toBe("function");
    expect(typeof useElapsedTime).toBe("function");
    expect(typeof useDateRange).toBe("function");
  });

  it("useCalendarGrid creates memoized grid structure", () => {
    let capturedGrid: ReturnType<typeof useCalendarGrid> | null = null;
    function TestComponent() {
      capturedGrid = useCalendarGrid({ year: 2026, month: 10 });
      return React.createElement("div", null, "calendar");
    }

    renderToString(React.createElement(TestComponent));

    expect(capturedGrid).not.toBeNull();
    expect(capturedGrid!.year).toBe(2026);
    expect(capturedGrid!.month).toBe(10);
    expect(capturedGrid!.weeks.length).toBeGreaterThanOrEqual(4);
    expect(capturedGrid!.weeks[0]![0]!.date).toBeDefined();
  });

  it("renders useNow and useTimeAgo inside component tree", () => {
    let nowOutput = "";
    let timeAgoOutput = "";

    function TestComponent() {
      const now = useNow({ intervalMs: 1000 });
      const timeAgo = useTimeAgo(chronera().subtractMinutes(5));
      nowOutput = now.format("yyyy-MM-dd");
      timeAgoOutput = timeAgo;
      return React.createElement(
        "div",
        null,
        `${nowOutput} - ${timeAgoOutput}`,
      );
    }

    renderToString(React.createElement(TestComponent));
    expect(nowOutput).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(timeAgoOutput.length).toBeGreaterThan(0);
  });

  it("renders useCountdown and useBusinessHours inside component tree", () => {
    let countdownRemaining = -1;
    let businessStatus: ReturnType<typeof useBusinessHours> | null = null;

    function TestComponent() {
      const target = chronera().addDays(1);
      const countdown = useCountdown(target);
      const business = useBusinessHours({
        schedule: {
          shifts: [{ start: "09:00", end: "17:00" }],
          holidays: "TH",
        },
      });

      countdownRemaining = countdown.totalSeconds;
      businessStatus = business;
      return React.createElement("div", null, "status");
    }

    renderToString(React.createElement(TestComponent));
    expect(countdownRemaining).toBeGreaterThan(0);
    expect(businessStatus).not.toBeNull();
    expect(typeof businessStatus!.isOpen).toBe("boolean");
  });

  it("useElapsedTime formats live elapsed stopwatch & uptime cleanly during SSR", () => {
    let clockResult: ReturnType<typeof useElapsedTime> | null = null;
    let compactResult: ReturnType<typeof useElapsedTime> | null = null;
    let instantResult: ReturnType<typeof useElapsedTime> | null = null;
    let dateResult: ReturnType<typeof useElapsedTime> | null = null;

    const startMs = Date.now() - 3_665_000;
    const startDate = new Date(startMs);
    const startChronera = chronera(startMs);
    const startIso = startDate.toISOString();

    function TestElapsed() {
      clockResult = useElapsedTime(startMs, {
        format: "clock",
        enabled: false,
      });
      compactResult = useElapsedTime(startChronera, {
        format: "compact",
        locale: "th",
      });
      instantResult = useElapsedTime(startChronera.toInstant());
      dateResult = useElapsedTime(startDate);
      useElapsedTime(startIso);
      return React.createElement("span", null, clockResult.formatted);
    }

    const html = renderToString(React.createElement(TestElapsed));
    expect(html).toContain(":");
    expect(clockResult!.elapsedMs).toBeGreaterThanOrEqual(3_660_000);
    expect(compactResult!.formatted).toContain("ชม.");
    expect(instantResult!.elapsedMs).toBeGreaterThanOrEqual(3_660_000);
    expect(dateResult!.elapsedMs).toBeGreaterThanOrEqual(3_660_000);
  });

  it("useDateRange resolves initialPreset, disabled holidays/weekends/bounds, and range queries", () => {
    let presetHook: ReturnType<typeof useDateRange> | null = null;
    let customHook: ReturnType<typeof useDateRange> | null = null;
    let emptyHook: ReturnType<typeof useDateRange> | null = null;

    function TestDateRange() {
      presetHook = useDateRange({
        initialPreset: "last-7-days",
        now: "2026-10-29",
        timeZone: "Asia/Bangkok",
        weekStartsOn: 1,
        minDate: "2026-10-01",
        maxDate: "2026-10-31",
        disableWeekends: true,
        disabledHolidays: "TH",
      });
      customHook = useDateRange({
        initialStart: "2026-10-20",
        initialEnd: null,
      });
      emptyHook = useDateRange();
      return React.createElement("div", null, String(presetHook.dayCount));
    }

    const html = renderToString(React.createElement(TestDateRange));
    expect(html).toContain("7");
    expect(presetHook!.activePreset).toBe("last-7-days");
    expect(presetHook!.isComplete).toBe(true);
    expect(presetHook!.dayCount).toBe(7);
    expect(presetHook!.isStart("2026-10-23")).toBe(true);
    expect(presetHook!.isEnd("2026-10-29")).toBe(true);
    expect(presetHook!.isInRange("2026-10-26")).toBe(true);
    expect(presetHook!.isInRange("2026-10-10")).toBe(false);
    expect(presetHook!.isDisabled("2026-09-30")).toBe(true); // < minDate
    expect(presetHook!.isDisabled("2026-11-01")).toBe(true); // > maxDate
    expect(presetHook!.isDisabled("2026-10-24")).toBe(true); // Saturday weekend
    expect(presetHook!.isDisabled("2026-10-23")).toBe(true); // Chulalongkorn Day TH holiday
    expect(presetHook!.isDisabled("2026-10-26")).toBe(false); // Open Monday

    expect(customHook!.isComplete).toBe(false);
    expect(customHook!.isInRange("2026-10-20")).toBe(true);
    expect(customHook!.isEnd("2026-10-20")).toBe(false);
    expect(emptyHook!.isInRange("2026-10-20")).toBe(false);
    expect(emptyHook!.isStart("2026-10-20")).toBe(false);
  });
});
