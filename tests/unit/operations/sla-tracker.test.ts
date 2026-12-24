import { describe, expect, it } from "vitest";
import { ChroneraError } from "../../../src/errors/errors.js";
import { evaluateSla } from "../../../src/scheduling/index.js";

describe("Enterprise SLA Deadline & Breach Tracker", () => {
  const bkkSchedule = {
    timeZone: "Asia/Bangkok",
    country: "TH" as const,
    shifts: [
      { start: "09:00", end: "12:00" },
      { start: "13:00", end: "17:00" },
    ],
  };

  it("evaluates on-track, at-risk, met, and breached SLA states across holidays and lunch breaks", () => {
    // Opened Thu 2026-10-22 15:00+07 (2h left before 17:00).
    // Fri 2026-10-23 is Chulalongkorn Day (TH holiday), Sat-Sun Oct 24-25 weekend.
    // 4h SLA -> 2h Thu (15:00-17:00) + 2h Mon Oct 26 (09:00-11:00) => deadline 2026-10-26 11:00+07!
    const onTrack = evaluateSla({
      openedAt: "2026-10-22T15:00:00+07:00",
      targetBusinessHours: 4,
      schedule: bkkSchedule,
      now: "2026-10-22T16:00:00+07:00", // 1h elapsed = 25%
    });
    expect(onTrack.status).toBe("on-track");
    expect(onTrack.percentConsumed).toBe(25);
    expect(onTrack.deadlineIso).toBe("2026-10-26T04:00:00.000Z"); // 11:00+07

    const atRisk = evaluateSla({
      openedAt: "2026-10-22T15:00:00+07:00",
      targetBusinessHours: 4,
      schedule: bkkSchedule,
      now: "2026-10-26T10:30:00+07:00", // 3.5h / 4h = 87.5% >= 80%
    });
    expect(atRisk.status).toBe("at-risk");
    expect(atRisk.percentConsumed).toBe(87.5);
    expect(atRisk.remainingBusinessMs).toBe(30 * 60_000);

    const met = evaluateSla({
      openedAt: "2026-10-22T15:00:00+07:00",
      targetBusinessHours: 4,
      schedule: bkkSchedule,
      resolvedAt: "2026-10-26T10:45:00+07:00",
    });
    expect(met.status).toBe("met");
    expect(met.breachedByMs).toBe(0);

    const breached = evaluateSla({
      openedAt: "2026-10-22T15:00:00+07:00",
      targetBusinessHours: 4,
      schedule: bkkSchedule,
      now: "2026-10-26T14:00:00+07:00", // 2h Thu + 3h Mon AM + 1h Mon PM = 6h -> 2h breached!
    });
    expect(breached.status).toBe("breached");
    expect(breached.breachedByMs).toBe(2 * 3_600_000);
    expect(breached.percentConsumed).toBe(150);
  });

  it("credits only working business hours inside pausedIntervals and skips APAC lunar holidays", () => {
    // Singapore Chinese New Year 2026 is Tue Feb 17 & Wed Feb 18
    // Opened Mon 2026-02-16 10:00+08 with 4h target; paused 11:00-12:00 (1h working) + overnight/holiday pause (0h credit)
    const sla = evaluateSla({
      openedAt: new Date("2026-02-16T02:00:00Z"), // 10:00+08
      targetBusinessMinutes: 240, // 4 hours
      schedule: {
        timeZone: "Asia/Singapore",
        country: "SG",
        shifts: [{ start: "09:00", end: "17:00" }],
      },
      pausedIntervals: [
        {
          start: "2026-02-16T11:00:00+08:00",
          end: "2026-02-16T12:00:00+08:00", // 1h business pause
        },
        {
          start: "2026-02-17T09:00:00+08:00",
          end: "2026-02-18T17:00:00+08:00", // CNY holiday -> 0 working time!
        },
      ],
      now: Date.parse("2026-02-16T03:30:00Z"), // 11:30+08 -> inside pause!
    });
    expect(sla.isPaused).toBe(true);
    expect(sla.pausedBusinessMs).toBe(30 * 60_000);
    expect(sla.elapsedBusinessMs).toBe(60 * 60_000);

    // Evaluated Thu Feb 19 09:00+08 after both pauses finished:
    // Mon 10:00-17:00 = 7h gross - 1h paused = 6h elapsed -> 2h breached; CNY Feb 17-18 skipped!
    const afterCny = evaluateSla({
      openedAt: "2026-02-16T10:00:00+08:00",
      targetBusinessHours: 4,
      schedule: {
        timeZone: "Asia/Singapore",
        country: "SG",
        shifts: [{ start: "09:00", end: "17:00" }],
      },
      pausedIntervals: [
        {
          start: "2026-02-16T11:00:00+08:00",
          end: "2026-02-16T12:00:00+08:00",
        },
        {
          start: "2026-02-17T09:00:00+08:00",
          end: "2026-02-18T17:00:00+08:00",
        },
      ],
      now: "2026-02-19T09:00:00+08:00",
    });
    expect(afterCny.pausedBusinessMs).toBe(3_600_000);
    expect(afterCny.elapsedBusinessMs).toBe(6 * 3_600_000);
    expect(afterCny.status).toBe("breached");
  });

  it("handles default clock, pre-open evaluation, and rejects invalid arguments", () => {
    const preOpen = evaluateSla({
      openedAt: "2026-10-26T10:00:00Z",
      targetBusinessHours: 2,
      now: "2026-10-26T09:00:00Z",
    });
    expect(preOpen.elapsedBusinessMs).toBe(0);
    expect(preOpen.status).toBe("on-track");

    const defaultNow = evaluateSla({
      openedAt: Date.now() - 10_000,
      targetBusinessHours: 10,
    });
    expect(defaultNow.targetBusinessMs).toBe(10 * 3_600_000);

    expect(() => evaluateSla({ openedAt: "2026-10-26T10:00:00Z" })).toThrow(
      ChroneraError,
    );
    expect(() =>
      evaluateSla({
        openedAt: "2026-10-26T10:00:00Z",
        targetBusinessHours: -1,
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      evaluateSla({
        openedAt: "2026-10-26T10:00:00Z",
        targetBusinessHours: 4,
        warningThreshold: 1.5,
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      evaluateSla({
        openedAt: Number.NaN,
        targetBusinessHours: 4,
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      evaluateSla({
        openedAt: new Date("invalid"),
        targetBusinessHours: 4,
      }),
    ).toThrow(ChroneraError);
  });
});
