import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { pageMeta } from "../utils/pagination";
import { created, ok } from "../utils/respond";
import type { ListQuery, RegisterBody, UpdateBody, VerificationBody } from "./organization.schemas";
import * as service from "./organization.service";

type Id = { id: string };

export const register: RequestHandler = async (req, res) => {
  const { body } = input<{ body: RegisterBody }>(res);
  created(res, await service.register(body, req.requestId));
};
export const list: RequestHandler = async (_req, res) => {
  const { query } = input<{ query: ListQuery }>(res);
  const [rows, total] = await service.list(query);
  ok(res, rows, pageMeta(total, query));
};
export const getOne: RequestHandler = async (req, res) => {
  const { params } = input<{ params: Id }>(res);
  ok(res, await service.getOne(params.id, req.ctx!));
};
export const update: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Id; body: UpdateBody }>(res);
  ok(res, await service.update(params.id, req.ctx!, body, req.requestId));
};
export const decide: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Id; body: VerificationBody }>(res);
  ok(res, await service.decide(params.id, req.ctx!, body, req.requestId));
};
