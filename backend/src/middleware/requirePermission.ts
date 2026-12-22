import type { RequestHandler } from "express";
import { Errors } from "../shared/errors/AppError";
import type { Permission } from "../shared/identity-access/permissions";

export const requirePermission =
  (key: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!req.ctx) throw Errors.unauthenticated();
    if (!req.ctx.permissions.has(key)) throw Errors.forbidden();
    next();
  };
