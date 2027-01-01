import { Router, type RequestHandler } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import { validate } from "../../middleware/validate";
import * as settings from "./settings.controller";
import { updateSettingsBody } from "./settings.schemas";

// Organization users and the Platform Administrator need different permissions.
const manage: RequestHandler = (req, res, next) =>
  requirePermission(req.ctx?.organizationId ? "settings.manage" : "platform.settings.manage")(req, res, next);

export const settingsRouter = Router();
settingsRouter.get("/settings", manage, settings.get);
settingsRouter.put("/settings", manage, validate({ body: updateSettingsBody }), settings.update);
