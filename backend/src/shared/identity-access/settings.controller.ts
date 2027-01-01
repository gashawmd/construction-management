import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { ok } from "../utils/respond";
import type { SettingsBody } from "./settings.schemas";
import * as service from "./settings.service";

export const get: RequestHandler = async (req, res) => {
  ok(res, await service.get(req.ctx!));
};
export const update: RequestHandler = async (req, res) => {
  const { body } = input<{ body: SettingsBody }>(res);
  ok(res, await service.update(req.ctx!, body, req.requestId));
};
