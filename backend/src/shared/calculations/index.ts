// Pure functions only: no database access.
import { money, percentOf, sum, type MoneyInput } from "../money";

const DAY_MS = 86_400_000;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function projectProgress(tasks: { duration: number; progress: number }[]): number {
  const total = tasks.reduce((s, t) => s + t.duration, 0);
  return total === 0 ? 0 : tasks.reduce((s, t) => s + t.duration * t.progress, 0) / total;
}

export function plannedProgress(start: Date, end: Date, today: Date): number {
  const total = (end.getTime() - start.getTime()) / DAY_MS;
  if (total <= 0) return today >= end ? 100 : 0;
  const elapsed = (today.getTime() - start.getTime()) / DAY_MS;
  return clamp((100 * elapsed) / total, 0, 100);
}

export const scheduleVariance = (actual: number, planned: number) => actual - planned;

export const availableStock = (onHand: number, reserved: number) => onHand - reserved;

export const shortage = (required: number, available: number, incoming: number) =>
  Math.max(0, required - (available + incoming));

export const priceAlert = (newPrice: MoneyInput, reference: MoneyInput, pct = 10) =>
  money(newPrice).greaterThan(money(reference).plus(percentOf(reference, pct)));

export const remainingBudget = (planned: MoneyInput, expenses: MoneyInput[]) =>
  money(planned).minus(sum(expenses));

/** Times are "HH:mm" on the same day. */
export function overtime(inTime: string, outTime: string, breakHours: number, normalHours = 8) {
  const hours = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h + m / 60;
  };
  return Math.max(0, hours(outTime) - hours(inTime) - breakHours - normalHours);
}

export const riskScore = (probability: number, impact: number) => probability * impact;

/** Percentage difference from the estimate. */
export function costVariance(actual: MoneyInput, estimated: MoneyInput): number {
  if (money(estimated).isZero()) throw new RangeError("Estimated cost cannot be zero");
  return money(actual).minus(estimated).dividedBy(estimated).times(100).toNumber();
}

export function contingency(planned: MoneyInput, mode: "AMOUNT" | "PERCENT", value: MoneyInput) {
  const reserve = mode === "PERCENT" ? percentOf(planned, value) : money(value);
  return { reserve, total: money(planned).plus(reserve) };
}

export const contingencyRemaining = (reserve: MoneyInput, approvedUsages: MoneyInput[]) =>
  money(reserve).minus(sum(approvedUsages));
