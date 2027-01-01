import { z } from "zod";
import { pageQuery } from "../utils/pagination";

const text = z.string().trim().min(1).max(100).optional();
const sort = z.enum(["createdAt:desc", "createdAt:asc"]).default("createdAt:desc");

export const auditQuery = pageQuery.extend({
  userId: text,
  action: text,
  entityType: text,
  entityId: text,
  from: z.iso.date().optional(), // dates are read in East Africa Time
  to: z.iso.date().optional(),
  sort,
});
export const historyQuery = pageQuery.extend({ sort });
export const recordParams = z.object({ type: z.string().max(50), id: z.string().max(64) });
export type AuditQuery = z.infer<typeof auditQuery>;
export type HistoryQuery = z.infer<typeof historyQuery>;
