import { rateLimit } from "express-rate-limit";
import { Errors } from "../errors/AppError";

export const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit, // per IP address
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => next(Errors.tooManyRequests()),
  });
