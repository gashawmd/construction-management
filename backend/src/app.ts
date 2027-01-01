import express, { Router } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { requestId } from "./middleware/requestId";
import { organizationGuard } from "./middleware/organizationGuard";
import { publicOrganizationRoutes } from "./shared/identity-access/organization.routes";
import { authRoutes } from "./shared/identity-access/auth.routes";
import { authenticate } from "./middleware/authenticate";
import { loadUserContext } from "./middleware/loadUserContext";
import { requirePasswordChange } from "./middleware/requirePasswordChange";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp(protectedRoutes: Router = Router()) {
  const app = express();

  app.use(requestId);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get(["/api/health", "/api/v1/health"], (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1/auth", authRoutes); // public: no access token needed

  app.use("/api/v1/organizations", publicOrganizationRoutes); // public registration only
  app.use("/api/v1", authenticate, loadUserContext, requirePasswordChange, organizationGuard, protectedRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
