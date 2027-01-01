import { Router } from "express";
import { projectGuard } from "../../middleware/projectGuard";
import { requirePermission } from "../../middleware/requirePermission";
import { validate } from "../../middleware/validate";
import * as members from "./member.controller";
import * as schemas from "./member.schemas";

export const memberRouter = Router();
const manage = requirePermission("projects.members.manage");
const path = "/projects/:projectId/members";
memberRouter.get(path, manage, projectGuard,
  validate({ params: schemas.projectParams, query: schemas.memberListQuery }), members.list);
memberRouter.post(path, manage, projectGuard,
  validate({ params: schemas.projectParams, body: schemas.memberBody }), members.add);
memberRouter.delete(path, manage, projectGuard,
  validate({ params: schemas.projectParams, query: schemas.memberKey }), members.remove);
memberRouter.get("/project-options", manage,
  validate({ query: schemas.projectOptionsQuery }), members.projectOptions);
memberRouter.get("/user-options", manage, validate({ query: schemas.userOptionsQuery }), members.userOptions);
