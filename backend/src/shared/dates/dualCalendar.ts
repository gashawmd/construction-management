import { eatParts } from "./eat";

export const ETH_MONTHS = [
  "Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit",
  "Miazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume",
] as const;

const ETH_EPOCH_JDN = 1723856;

function gregorianToJdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return (
    d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
    Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045
  );
}

export function toEthiopian(date: Date) {
  const g = eatParts(date);
  const days = gregorianToJdn(g.year, g.month, g.day) - ETH_EPOCH_JDN;
  const r = days % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  return {
    year: 4 * Math.floor(days / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
    month: Math.floor(n / 30) + 1,
    day: (n % 30) + 1,
  };
}

export function formatDual(date: Date): string {
  const g = date.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "Africa/Addis_Ababa",
  });
  const e = toEthiopian(date);
  return `${g} · ${ETH_MONTHS[e.month - 1]} ${e.day}, ${e.year}`;
}
