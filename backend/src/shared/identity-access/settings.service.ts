import type { RequestContext } from "../../middleware/types";
import { recordAudit } from "../audit/auditRecorder";
import { prisma, type Db } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { DEFAULT_SETTINGS } from "./defaultSettings";
import * as repo from "./settings.repository";
import { PLATFORM_KEYS, SETTING_RULES, type SettingKey, type SettingsBody } from "./settings.schemas";

const keysFor = (organizationId: string | null) =>
  organizationId ? (Object.keys(SETTING_RULES) as SettingKey[]) : PLATFORM_KEYS;

async function current(db: Db, organizationId: string | null): Promise<Record<string, number>> {
  const stored = new Map((await repo.findSettings(db, organizationId)).map((r) => [r.key, Number(r.value)]));
  return Object.fromEntries(keysFor(organizationId).map((k) => [k, stored.get(k) ?? DEFAULT_SETTINGS[k]]));
}

export const get = (ctx: RequestContext) => current(prisma, ctx.organizationId);

export async function update(ctx: RequestContext, body: SettingsBody, requestId: string) {
  const { organizationId } = ctx;
  const keys = Object.keys(body) as SettingKey[];
  const wrong = keys.filter((k) => !keysFor(organizationId).includes(k));
  if (wrong.length) throw Errors.validation(Object.fromEntries(wrong.map((k) => [k, "Not a platform setting"])));

  return prisma.$transaction(async (tx) => {
    const before = await current(tx, organizationId);
    for (const key of keys) await repo.saveSetting(tx, organizationId, key, body[key]!);
    await recordAudit(tx, {
      organizationId,
      userId: ctx.userId,
      action: "settings.update",
      entityType: "Setting",
      entityId: organizationId ?? "platform",
      before: Object.fromEntries(keys.map((k) => [k, before[k]])),
      after: body as Record<string, number>,
      requestId,
    });
    return current(tx, organizationId);
  });
}
