import type { RequestHandler } from "express";
import { input, validate } from "../../middleware/validate";
import { ok } from "../utils/respond";
import { resetConfirmBody, resetRequestBody } from "./account.schemas";
import type { ResetConfirmBody, ResetRequestBody, UpdateMeBody } from "./account.schemas";
import * as service from "./account.service";
import { clearCookies } from "./auth.controller";

// One documented endpoint: a body with a token sets the password, otherwise it asks for a link.
export const validateReset: RequestHandler = (req, res, next) =>
  validate({ body: req.body?.token !== undefined ? resetConfirmBody : resetRequestBody })(req, res, next);

export const passwordReset: RequestHandler = async (req, res) => {
  const { body } = input<{ body: ResetRequestBody | ResetConfirmBody }>(res);
  if ("token" in body) {
    await service.confirmReset(body.token, body.password, req.requestId);
    ok(res, { passwordChanged: true });
    return;
  }
  await service.requestReset(body.email, req.requestId);
  ok(res, { message: "If the account exists, a reset link has been sent" });
};

export const updateMe: RequestHandler = async (req, res) => {
  const { body } = input<{ body: UpdateMeBody }>(res);
  const passwordChanged = await service.updateMe(req.ctx!.userId, body, req.requestId);
  if (passwordChanged) clearCookies(res);
  ok(res, { updated: true, loginRequired: passwordChanged });
};
