import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { Errors } from "../shared/errors/AppError";

export const ACCESS_COOKIE = "access_token";

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const token: string | undefined =
    req.cookies?.[ACCESS_COOKIE] ?? (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
  if (!token) throw Errors.unauthenticated();

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || !payload.sub || typeof payload.ver !== "number") throw new Error("bad payload");
    req.userId = payload.sub;
    req.tokenVersion = payload.ver;
  } catch {
    throw Errors.unauthenticated();
  }
  next();
};
