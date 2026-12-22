// East Africa Time is UTC+3 all year (no daylight saving).
const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight (EAT) of the day that contains `date`, returned as a UTC instant. */
export function startOfDayEAT(date: Date): Date {
  const shifted = date.getTime() + EAT_OFFSET_MS;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - EAT_OFFSET_MS);
}

export const todayInEAT = (now = new Date()) => startOfDayEAT(now);

/** Overdue only after the due day has fully passed in EAT. */
export const isOverdue = (dueDate: Date, now = new Date()) =>
  startOfDayEAT(dueDate).getTime() < todayInEAT(now).getTime();

/** Calendar parts of `date` as seen in Ethiopia. */
export function eatParts(date: Date) {
  const d = new Date(date.getTime() + EAT_OFFSET_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}
