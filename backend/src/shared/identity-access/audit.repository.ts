import type { Prisma } from "@prisma/client";
import type { Db } from "../database/prisma";

export const listAudit = (
  db: Db,
  where: Prisma.AuditLogWhereInput,
  direction: "asc" | "desc",
  page: { skip: number; take: number },
) =>
  Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: direction }, ...page }),
    db.auditLog.count({ where }),
  ]);

export const findNames = (db: Db, ids: string[]) =>
  db.user.findMany({ where: { id: { in: ids } }, select: { id: true, fullName: true } });
