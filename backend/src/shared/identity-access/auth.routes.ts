import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as account from "./account.controller";
import * as controller from "./auth.controller";
import { loginBody } from "./auth.schemas";
import { limiter } from "./rateLimits";

export const authRoutes = Router();
authRoutes.post("/login", limiter(30), validate({ body: loginBody }), controller.login);
authRoutes.post("/refresh", controller.refresh);
authRoutes.post("/logout", controller.logout);
authRoutes.post("/password-reset", limiter(10), account.validateReset, account.passwordReset);
