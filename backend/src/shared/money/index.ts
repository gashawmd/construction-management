import { Prisma } from "@prisma/client";

export const Decimal = Prisma.Decimal;
export type MoneyInput = Prisma.Decimal | string | number;

export const money = (value: MoneyInput) => new Decimal(value);

export const round2 = (value: MoneyInput) =>
  money(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

export const sum = (values: MoneyInput[]) =>
  values.reduce<Prisma.Decimal>((total, v) => total.plus(v), money(0));

export const percentOf = (amount: MoneyInput, percent: MoneyInput) =>
  round2(money(amount).times(percent).dividedBy(100));

export function formatETB(value: MoneyInput): string {
  const fixed = round2(value).toFixed(2);
  const sign = fixed.startsWith("-") ? "-" : "";
  const [whole, cents] = fixed.replace("-", "").split(".");
  return `${sign}ETB ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}
