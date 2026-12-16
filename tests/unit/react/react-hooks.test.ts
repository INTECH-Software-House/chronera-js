import { describe, expect, it } from "vitest";
import {
  useNow,
  useTimeAgo,
  useCalendarGrid,
  useCountdown,
  useBusinessHours,
  useElapsedTime,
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
});
