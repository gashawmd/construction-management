import type { RequestHandler } from "express";
import { Errors } from "../shared/errors/AppError";
import type { Permission } from "../shared/identity-access/permissions";

export const requirePermission =
  (key: Permission): RequestHandler =>
  (req, res, next) => {
    if (!req.ctx) throw Errors.unauthenticated();
    if (!req.ctx.permissions.has(key)) throw Errors.forbidden();
    res.locals.permission = key;
    next();
  };
