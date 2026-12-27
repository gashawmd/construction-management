import type { Db } from "../database/prisma";

// Organization value first, then the platform-wide value, then the default.
export async function getNumberSetting(db: Db, organizationId: string | null, key: string, fallback: number) {
  const own = organizationId ? await db.setting.findFirst({ where: { organizationId, key } }) : null;
  const row = own ?? (await db.setting.findFirst({ where: { organizationId: null, key } }));
  const value = Number(row?.value);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}
