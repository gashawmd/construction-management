import { describe, expect, it } from "vitest";
import * as calc from "../../src/shared/calculations";
import { formatDual, toEthiopian } from "../../src/shared/dates/dualCalendar";
import { isOverdue } from "../../src/shared/dates/eat";
import { formatETB } from "../../src/shared/money";

describe("calculations (worked examples)", () => {
  it("progress and variance", () => {
    expect(calc.projectProgress([
      { duration: 10, progress: 100 }, { duration: 20, progress: 50 }, { duration: 10, progress: 0 },
    ])).toBe(50);
    expect(calc.plannedProgress(new Date("2026-01-01"), new Date("2026-01-21"), new Date("2026-01-11"))).toBe(50);
    expect(calc.scheduleVariance(38, 50)).toBe(-12);
  });
  it("stock, overtime and risk", () => {
    expect(calc.availableStock(300, 260)).toBe(40);
    expect(calc.shortage(420, 40, 0)).toBe(380);
    expect(calc.overtime("07:30", "18:30", 1)).toBe(2);
    expect(calc.riskScore(4, 4)).toBe(16);
  });
  it("money rules", () => {
    expect(calc.priceAlert(910, 820)).toBe(true);
    expect(calc.priceAlert(902, 820)).toBe(false);
    expect(calc.remainingBudget(9_000_000, [7_300_000]).toNumber()).toBe(1_700_000);
    expect(calc.costVariance(111, 100)).toBeCloseTo(11);
    const c = calc.contingency(10_000_000, "PERCENT", 10);
    expect([c.reserve.toNumber(), c.total.toNumber()]).toEqual([1_000_000, 11_000_000]);
    expect(calc.contingencyRemaining(c.reserve, [200_000]).toNumber()).toBe(800_000);
    expect(formatETB("9000000")).toBe("ETB 9,000,000.00");
  });
});

describe("dates", () => {
  it("formats both calendars", () => {
    expect(formatDual(new Date("2024-10-24T09:00:00Z"))).toBe("Oct 24, 2024 · Tikimt 14, 2017");
    expect(formatDual(new Date("2026-09-11T09:00:00Z"))).toBe("Sep 11, 2026 · Meskerem 1, 2019");
  });
  it("handles Pagume, including the sixth day", () => {
    expect(toEthiopian(new Date("2023-09-11T09:00:00Z"))).toEqual({ year: 2015, month: 13, day: 6 });
    expect(toEthiopian(new Date("2024-02-29T09:00:00Z"))).toEqual({ year: 2016, month: 6, day: 21 });
  });
  it("uses the Ethiopian day after 21:00 UTC", () => {
    expect(toEthiopian(new Date("2026-09-10T22:00:00Z"))).toEqual({ year: 2019, month: 1, day: 1 });
  });
  it("is overdue only after the due day ends", () => {
    const due = new Date("2026-12-22T00:00:00Z");
    expect(isOverdue(due, new Date("2026-12-22T20:00:00Z"))).toBe(false);
    expect(isOverdue(due, new Date("2026-12-22T21:00:00Z"))).toBe(true);
  });
});
