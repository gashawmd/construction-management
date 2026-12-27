import type { RequestHandler } from "express";
import { AppError } from "../shared/errors/AppError";

// Unverified organizations may only use their own account and organization profile.
export const organizationGuard: RequestHandler = (req, _res, next) => {
  const { organizationId, organizationStatus } = req.ctx!;
  const allowed = req.path === "/me" || req.path === `/organizations/${organizationId}`;
  if (organizationId && organizationStatus !== "VERIFIED" && !allowed) {
    throw new AppError(403, "ORGANIZATION_NOT_VERIFIED", "Your organization is not verified");
  }
  next();
};
