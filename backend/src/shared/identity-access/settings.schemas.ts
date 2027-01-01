import { z } from "zod";

const whole = (min: number, max: number) => z.number().int().min(min).max(max);

// Every configurable setting and its valid range.
export const SETTING_RULES = {
  "variance.atRisk": whole(-100, -1),
  "variance.delayed": whole(-100, -1),
  "attendance.breakHours": z.number().min(0).max(8),
  "price.alertPercent": whole(1, 100),
  "budget.alertPercent": whole(1, 100),
  "shortage.windowDays": whole(1, 90),
  "workday.normalHours": whole(1, 24),
  "reminder.days": whole(1, 30),
  "auth.maxFailedLogins": whole(1, 20),
  "auth.lockMinutes": whole(1, 1440),
};
export type SettingKey = keyof typeof SETTING_RULES;
export const PLATFORM_KEYS: SettingKey[] = ["auth.maxFailedLogins", "auth.lockMinutes"];

const shape = Object.fromEntries(
  Object.entries(SETTING_RULES).map(([key, rule]) => [key, rule.optional()]),
) as Record<SettingKey, z.ZodOptional<z.ZodNumber>>;

export const updateSettingsBody = z
  .strictObject(shape)
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to change" });
export type SettingsBody = Partial<Record<SettingKey, number>>;
