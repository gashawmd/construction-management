import type { Db } from "../database/prisma";

// organizationId null means platform-wide.
export const findSettings = (db: Db, organizationId: string | null) =>
  db.setting.findMany({ where: { organizationId } });

export async function saveSetting(db: Db, organizationId: string | null, key: string, value: number) {
  const row = await db.setting.findFirst({ where: { organizationId, key } });
  return row
    ? db.setting.update({ where: { id: row.id }, data: { value } })
    : db.setting.create({ data: { organizationId, key, value } });
}
