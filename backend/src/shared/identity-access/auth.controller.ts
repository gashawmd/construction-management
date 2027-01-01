import type { CookieOptions, RequestHandler, Response } from "express";
import { env } from "../../config/env";
import { ACCESS_COOKIE } from "../../middleware/authenticate";
import { input } from "../../middleware/validate";
import { prisma } from "../database/prisma";
import { ok } from "../utils/respond";
import { findProfile } from "./auth.repository";
import type { LoginBody } from "./auth.schemas";
import * as service from "./auth.service";
import { ttlMs } from "./auth.tokens";

const REFRESH_COOKIE = "refresh_token";
const base: CookieOptions = { httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production" };
const accessCookie: CookieOptions = { ...base, path: "/" };
const refreshCookie: CookieOptions = { ...base, path: "/api/v1/auth" };

function setCookies(res: Response, tokens: { accessToken: string; refreshToken: string }) {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, { ...accessCookie, maxAge: ttlMs(env.ACCESS_TOKEN_TTL) });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...refreshCookie, maxAge: ttlMs(env.REFRESH_TOKEN_TTL) });
}

export function clearCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, accessCookie);
  res.clearCookie(REFRESH_COOKIE, refreshCookie);
}

export const login: RequestHandler = async (req, res) => {
  const { body } = input<{ body: LoginBody }>(res);
  setCookies(res, await service.login(body.identifier, body.password, req.requestId));
  ok(res, { loggedIn: true });
};

export const refresh: RequestHandler = async (req, res) => {
  setCookies(res, await service.refresh(req.cookies?.[REFRESH_COOKIE]));
  ok(res, { refreshed: true });
};

export const logout: RequestHandler = async (req, res) => {
  await service.logout(req.cookies?.[REFRESH_COOKIE], req.requestId);
  clearCookies(res);
  ok(res, { loggedOut: true });
};

export const me: RequestHandler = async (req, res) => {
  const ctx = req.ctx!;
  const profile = await findProfile(prisma, ctx.userId);
  ok(res, { ...profile, roles: ctx.roles, permissions: [...ctx.permissions] });
};
