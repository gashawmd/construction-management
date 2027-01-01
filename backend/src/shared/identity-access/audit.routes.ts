import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import { validate } from "../../middleware/validate";
import * as audit from "./audit.controller";
import { auditQuery, historyQuery, recordParams } from "./audit.schemas";

export const auditRouter = Router();
const view = requirePermission("audit.view");
auditRouter.get("/audit-logs", view, validate({ query: auditQuery }), audit.list);
auditRouter.get("/records/:type/:id/history", view,
  validate({ params: recordParams, query: historyQuery }), audit.history);
