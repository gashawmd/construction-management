import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import { validate } from "../../middleware/validate";
import { idParams } from "./organization.schemas";
import * as users from "./user.controller";
import * as schemas from "./user.schemas";
import { limiter } from "./rateLimits";
import { temporaryPasswordBody, issueTemporaryPassword } from "./temporaryPassword";

export const userRouter = Router();
const manage = requirePermission("users.manage");
userRouter.get("/users", manage, validate({ query: schemas.userListQuery }), users.list);
userRouter.post("/users", manage, validate({ body: schemas.createUserBody }), users.create);
userRouter.patch("/users/:id", manage, validate({ params: idParams, body: schemas.updateUserBody }), users.update);
userRouter.post("/users/:id/roles", manage,
  validate({ params: idParams, body: schemas.roleChangeBody }), users.changeRoles);
userRouter.post("/users/:id/temporary-password", limiter(20), manage,
  validate({ params: idParams, body: temporaryPasswordBody }), issueTemporaryPassword);
userRouter.get("/roles", manage, validate({ query: schemas.roleListQuery }), users.listRoles);
