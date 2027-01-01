import type { Prisma } from "@prisma/client";
import type { RequestContext } from "../../middleware/types";
import { prisma } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { toSkipTake } from "../utils/pagination";
import * as repo from "./audit.repository";
import type { AuditQuery, HistoryQuery } from "./audit.schemas";

// The Platform Administrator sees platform and organization records, never project or user data.
const scopeOf = (ctx: RequestContext): Prisma.AuditLogWhereInput =>
  ctx.organizationId
    ? { organizationId: ctx.organizationId }
    : { OR: [{ organizationId: null }, { entityType: "Organization" }] };

export async function list(ctx: RequestContext, query: AuditQuery) {
  const { userId, action, entityType, entityId, from, to, sort } = query;
  const createdAt = {
    gte: from ? new Date(`${from}T00:00:00+03:00`) : undefined,
    lte: to ? new Date(`${to}T23:59:59.999+03:00`) : undefined,
  };
  const [rows, total] = await repo.listAudit(
    prisma,
    { AND: [scopeOf(ctx), { userId, action, entityType, entityId, createdAt }] },
    sort === "createdAt:asc" ? "asc" : "desc",
    toSkipTake(query),
  );
  const ids = rows.flatMap((r) => (r.userId ? [r.userId] : []));
  const names = new Map((await repo.findNames(prisma, ids)).map((u) => [u.id, u.fullName]));
  return [rows.map((r) => ({ ...r, userName: names.get(r.userId ?? "") ?? null })), total] as const;
}

export async function history(ctx: RequestContext, type: string, id: string, query: HistoryQuery) {
  const result = await list(ctx, { ...query, entityType: type, entityId: id });
  if (result[1] === 0) throw Errors.notFound();
  return result;
}
