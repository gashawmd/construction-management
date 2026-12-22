import express, { Router } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { requestId } from "./middleware/requestId";
import { authenticate } from "./middleware/authenticate";
import { loadUserContext } from "./middleware/loadUserContext";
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

  // Public login routes go here in Phase 1: app.use("/api/v1/auth", authRoutes)

  app.use("/api/v1", authenticate, loadUserContext, protectedRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
