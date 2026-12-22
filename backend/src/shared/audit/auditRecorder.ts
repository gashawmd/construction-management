import type { Prisma } from "@prisma/client";
import type { Db } from "../database/prisma";

export type AuditEntry = {
  organizationId: string | null;
  userId: string | null; // null for a failed login with an unknown account
  action: string; // e.g. "purchase.approve"
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  requestId?: string;
};

// Pass the transaction client so the audit row commits together with the change.
// There is deliberately no update or delete function.
export const recordAudit = (db: Db, entry: AuditEntry) => db.auditLog.create({ data: entry });
