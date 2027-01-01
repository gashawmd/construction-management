import { createHmac, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

const UNITS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;

export function ttlMs(ttl: string) {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) throw new Error(`Invalid token lifetime: ${ttl}`);
  return Number(match[1]) * UNITS[match[2] as keyof typeof UNITS];
}

export const signAccessToken = (userId: string, tokenVersion: number) =>
  jwt.sign({ sub: userId, ver: tokenVersion }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: ttlMs(env.ACCESS_TOKEN_TTL) / 1000,
  });

// The database keeps only the hash, so a leaked table cannot be used to log in.
export const hashToken = (token: string) =>
  createHmac("sha256", env.JWT_REFRESH_SECRET).update(token).digest("hex");

export const newToken = () => randomBytes(32).toString("base64url");
