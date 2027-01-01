import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { pageMeta } from "../utils/pagination";
import { ok } from "../utils/respond";
import type { AuditQuery, HistoryQuery } from "./audit.schemas";
import * as service from "./audit.service";

export const list: RequestHandler = async (req, res) => {
  const { query } = input<{ query: AuditQuery }>(res);
  const [rows, total] = await service.list(req.ctx!, query);
  ok(res, rows, pageMeta(total, query));
};
export const history: RequestHandler = async (req, res) => {
  const { params, query } = input<{ params: { type: string; id: string }; query: HistoryQuery }>(res);
  const [rows, total] = await service.history(req.ctx!, params.type, params.id, query);
  ok(res, rows, pageMeta(total, query));
};
