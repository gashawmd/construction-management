import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as controller from "./organization.controller";
import { registerBody } from "./organization.schemas";
import { limiter } from "./rateLimits";

export const publicOrganizationRoutes = Router();
publicOrganizationRoutes.post("/", limiter(10), validate({ body: registerBody }), controller.register);
