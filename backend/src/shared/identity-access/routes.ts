import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import { validate } from "../../middleware/validate";
import * as account from "./account.controller";
import { updateMeBody } from "./account.schemas";
import * as auth from "./auth.controller";
import * as organization from "./organization.controller";
import { idParams, listQuery, updateBody, verificationBody } from "./organization.schemas";
import { limiter } from "./rateLimits";
import { auditRouter } from "./audit.routes";
import { memberRouter } from "./member.routes";
import { settingsRouter } from "./settings.routes";
import { userRouter } from "./user.routes";

export const router = Router();
router.use(userRouter);
router.use(memberRouter);
router.use(settingsRouter);
router.use(auditRouter);
router.get("/me", auth.me);
router.patch("/me", limiter(20), validate({ body: updateMeBody }), account.updateMe);
router.get("/organizations", requirePermission("platform.organizations.verify"),
  validate({ query: listQuery }), organization.list);
router.get("/organizations/:id", validate({ params: idParams }), organization.getOne);
router.patch("/organizations/:id", requirePermission("organization.profile.manage"),
  validate({ params: idParams, body: updateBody }), organization.update);
router.post("/organizations/:id/verification", requirePermission("platform.organizations.verify"),
  validate({ params: idParams, body: verificationBody }), organization.decide);
