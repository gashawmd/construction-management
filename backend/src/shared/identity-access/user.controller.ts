import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { pageMeta } from "../utils/pagination";
import { created, ok } from "../utils/respond";
import type { CreateUserBody, RoleChangeBody, RoleListQuery, UpdateUserBody, UserListQuery } from "./user.schemas";
import * as service from "./user.service";

type Id = { id: string };

export const list: RequestHandler = async (req, res) => {
  const { query } = input<{ query: UserListQuery }>(res);
  const [rows, total] = await service.list(req.ctx!, query);
  ok(res, rows, pageMeta(total, query));
};
export const listRoles: RequestHandler = async (_req, res) => {
  const { query } = input<{ query: RoleListQuery }>(res);
  const [rows, total] = await service.listRoles(query);
  ok(res, rows, pageMeta(total, query));
};
export const create: RequestHandler = async (req, res) => {
  const { body } = input<{ body: CreateUserBody }>(res);
  created(res, await service.create(req.ctx!, body, req.requestId));
};
export const update: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Id; body: UpdateUserBody }>(res);
  ok(res, await service.update(req.ctx!, params.id, body, req.requestId));
};
export const changeRoles: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Id; body: RoleChangeBody }>(res);
  ok(res, await service.changeRoles(req.ctx!, params.id, body, req.requestId));
};
