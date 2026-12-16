import { describe, it, expect } from "vitest";
import {
  nextBillingDate,
  getBillingCycleWindow,
  calculateSubscriptionProration,
  getQuotaResetWindow,
} from "../../../src/scheduling/index.js";
import { localDate } from "../../../src/index.js";

describe("SaaS Subscription Billing, Proration & Quota Reset Engine", () => {
  it("preserves billing anchor day across Feb/leap years without clamping drift", () => {
    const anchor = localDate(2024, 1, 31);
    expect(nextBillingDate(anchor, 0, "monthly")).toEqual(
      localDate(2024, 1, 31),
    );
    expect(nextBillingDate(anchor, 1, "monthly")).toEqual(
      localDate(2024, 2, 29),
    ); // Leap 2024
    expect(nextBillingDate(anchor, 2, "monthly")).toEqual(
      localDate(2024, 3, 31),
    ); // Snap back to 31!
    expect(nextBillingDate(anchor, 13, "monthly")).toEqual(
      localDate(2025, 2, 28),
    ); // Non-leap 2025

    expect(nextBillingDate("2026-01-01", 2, "weekly")).toEqual(
      localDate(2026, 1, 15),
    );
    expect(nextBillingDate("2026-01-31", 1, "quarterly")).toEqual(
      localDate(2026, 4, 30),
    );
    expect(nextBillingDate("2024-02-29", 1, "yearly")).toEqual(
      localDate(2025, 2, 28),
    );

    expect(() => nextBillingDate("2026-01-01", -1, "monthly")).toThrow();
    expect(() => nextBillingDate("2026-01-01", 1, "monthly", 0)).toThrow();
    expect(() => nextBillingDate("2026-01-01", 1, "monthly", 1, 35)).toThrow();
  });

  it("computes active billing cycle window and mid-cycle progress", () => {
    const win = getBillingCycleWindow("2026-01-31", "2026-03-15", {
      interval: "monthly",
    });
    expect(win.cycleIndex).toBe(1); // Cycle 0: Jan31..Feb28, Cycle 1: Feb28..Mar31
    expect(win.startDate).toEqual(localDate(2026, 2, 28));
    expect(win.endDate).toEqual(localDate(2026, 3, 31));
    expect(win.totalDays).toBe(31);
    expect(win.elapsedDays).toBe(15);
    expect(win.remainingDays).toBe(16);

    const wkWin = getBillingCycleWindow("2026-01-01", "2026-01-10", {
      interval: "weekly",
    });
    expect(wkWin.cycleIndex).toBe(1);

    expect(() =>
      getBillingCycleWindow("2026-03-01", "2026-02-01", {
        interval: "monthly",
      }),
    ).toThrow();
  });

  it("calculates exact mid-cycle subscription upgrade & downgrade proration", () => {
    const res = calculateSubscriptionProration({
      cycleStart: "2026-06-01T00:00:00Z",
      cycleEnd: "2026-07-01T00:00:00Z", // 30 days
      changeAt: "2026-06-16T00:00:00Z", // Exact halfway
      oldPrice: 300,
      newPrice: 900,
    });
    expect(res.usedRatio).toBeCloseTo(0.5, 6);
    expect(res.unusedRatio).toBeCloseTo(0.5, 6);
    expect(res.creditAmount).toBe(150);
    expect(res.chargeAmount).toBe(450);
    expect(res.netAmount).toBe(300);

    expect(() =>
      calculateSubscriptionProration({
        cycleStart: "2026-07-01T00:00:00Z",
        cycleEnd: "2026-06-01T00:00:00Z",
        changeAt: "2026-06-15T00:00:00Z",
        oldPrice: 100,
        newPrice: 200,
      }),
    ).toThrow();
  });

  it("computes timezone-aware daily and monthly SaaS quota reset windows", () => {
    const daily = getQuotaResetWindow({
      period: "daily",
      timeZone: "Asia/Bangkok",
      // 2026-10-29T23:00:00+07:00 (1 hour before midnight BKK!)
      now: "2026-10-29T16:00:00Z",
    });
    expect(daily.secondsUntilReset).toBe(3600);
    expect(daily.resetIso).toBe("2026-10-29T17:00:00.000Z"); // 2026-10-30 00:00 +07:00

    const monthlyBeforeReset = getQuotaResetWindow({
      period: "monthly",
      timeZone: "Asia/Bangkok",
      resetDay: 20,
      now: "2026-10-10T00:00:00+07:00",
    });
    expect(monthlyBeforeReset.resetIso).toBe("2026-10-19T17:00:00.000Z"); // Oct 20 00:00 BKK

    const monthlyAfterReset = getQuotaResetWindow({
      period: "monthly",
      timeZone: "Asia/Bangkok",
      resetDay: 10,
      now: "2026-10-15T00:00:00+07:00",
    });
    expect(monthlyAfterReset.resetIso).toBe("2026-11-09T17:00:00.000Z"); // Nov 10 00:00 BKK

    expect(() =>
      getQuotaResetWindow({ period: "monthly", resetDay: 35 }),
    ).toThrow();
  });
});
