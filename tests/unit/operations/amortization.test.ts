import { describe, expect, it } from "vitest";
import { localDate } from "../../../src/core/local-date.js";
import { ChroneraError } from "../../../src/errors/errors.js";
import { generateAmortizationSchedule } from "../../../src/operations/amortization.js";
import { thai } from "../../../src/thai/index.js";

describe("Enterprise Loan & Installment Amortization Engine", () => {
  it("generates exact penny-reconciled reducing-balance annuity schedule (30/360) with sticky EOM", () => {
    const sched = generateAmortizationSchedule({
      principal: 100_000,
      annualRate: 0.06,
      installments: 12,
      startDate: "2026-01-31",
      method: "annuity",
      dayCount: "30/360",
    });

    expect(sched.entries).toHaveLength(12);
    expect(sched.rollConvention).toBe("unadjusted");
    // Sticky end-of-month clamping: Jan 31 -> Feb 28 -> Mar 31 -> Apr 30
    expect(sched.entries[0]!.scheduledDate).toEqual(localDate(2026, 2, 28));
    expect(sched.entries[1]!.scheduledDate).toEqual(localDate(2026, 3, 31));
    expect(sched.entries[2]!.scheduledDate).toEqual(localDate(2026, 4, 30));
    expect(sched.maturityDate).toEqual(localDate(2027, 1, 31));

    const sumPrincipal = Number(
      sched.entries.reduce((acc, e) => acc + e.principal, 0).toFixed(2),
    );
    expect(sumPrincipal).toBe(100_000);
    expect(sched.entries[11]!.endingBalance).toBe(0);
    expect(Number((sched.principal + sched.totalInterest).toFixed(2))).toBe(
      sched.totalPayment,
    );
  });

  it("supports zero-interest installments, JPY 0-decimal rounding, and JS Date startDate", () => {
    const sched = generateAmortizationSchedule({
      principal: 100_000,
      annualRate: 0,
      installments: 3,
      startDate: new Date(Date.UTC(2026, 0, 15)),
      currencyDecimals: 0,
    });

    expect(sched.totalInterest).toBe(0);
    expect(sched.totalPayment).toBe(100_000);
    expect(sched.entries.map((e) => e.principal)).toEqual([
      33333, 33333, 33334,
    ]);
    expect(sched.entries[2]!.endingBalance).toBe(0);
  });

  it("generates Thai hire-purchase flat-rate schedules with BOT holiday rolling via thai.amortization", () => {
    const sched = thai.amortization({
      principal: 500_000,
      annualRate: 0.03, // 3% flat per year
      installments: 48,
      startDate: "2026-01-13", // payment #3 lands on 2026-04-13 Songkran -> rolls to Apr 16!
      method: "flat-rate",
    });

    expect(sched.dayCount).toBe("ACT/365F");
    expect(sched.rollConvention).toBe("modified-following");
    expect(sched.totalInterest).toBe(60_000); // 500,000 * 3% * 4 years
    expect(sched.totalPayment).toBe(560_000);
    expect(sched.entries[2]!.scheduledDate).toEqual(localDate(2026, 4, 13));
    expect(sched.entries[2]!.paymentDate).toEqual(localDate(2026, 4, 16));
    expect(sched.entries[2]!.isAdjusted).toBe(true);
    expect(sched.entries[47]!.endingBalance).toBe(0);
  });

  it("generates interest-only quarterly and annual bond coupon schedules with multi-market calendars", () => {
    const bond = generateAmortizationSchedule({
      principal: 1_000_000,
      annualRate: 0.04,
      installments: 4,
      frequency: "quarterly",
      method: "interest-only",
      dayCount: "ACT/365F",
      startDate: "2026-01-15",
      calendars: ["US", "TH-BOT"],
    });

    expect(bond.entries).toHaveLength(4);
    expect(bond.entries[0]!.principal).toBe(0);
    expect(bond.entries[1]!.principal).toBe(0);
    expect(bond.entries[2]!.principal).toBe(0);
    expect(bond.entries[3]!.principal).toBe(1_000_000);
    expect(bond.entries[3]!.endingBalance).toBe(0);
    expect(bond.totalInterest).toBeGreaterThan(39_000);
    expect(bond.totalInterest).toBeLessThan(41_000);

    const semi = generateAmortizationSchedule({
      principal: 200_000,
      annualRate: 0.05,
      installments: 2,
      frequency: "semiannual",
      method: "annuity",
      dayCount: "ACT/365F",
      startDate: "2026-01-01",
      calendars: ["TH-BOT"],
      rollConvention: "following",
    });
    expect(semi.entries[1]!.endingBalance).toBe(0);
  });

  it("rejects invalid principal, rate, installments, currencyDecimals, or Date inputs", () => {
    expect(() =>
      generateAmortizationSchedule({
        principal: 0,
        annualRate: 0.05,
        installments: 12,
        startDate: "2026-01-01",
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      generateAmortizationSchedule({
        principal: 1000,
        annualRate: -0.01,
        installments: 12,
        startDate: "2026-01-01",
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      generateAmortizationSchedule({
        principal: 1000,
        annualRate: 0.05,
        installments: 601,
        startDate: "2026-01-01",
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      generateAmortizationSchedule({
        principal: 1000,
        annualRate: 0.05,
        installments: 12,
        startDate: "2026-01-01",
        currencyDecimals: 7,
      }),
    ).toThrow(ChroneraError);
    expect(() =>
      generateAmortizationSchedule({
        principal: 1000,
        annualRate: 0.05,
        installments: 12,
        startDate: new Date("invalid"),
      }),
    ).toThrow(ChroneraError);
  });
});
