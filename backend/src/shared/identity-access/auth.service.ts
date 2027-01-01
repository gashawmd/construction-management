import argon2 from "argon2";
import type { User } from "@prisma/client";
import { env } from "../../config/env";
import { recordAudit } from "../audit/auditRecorder";
import { prisma, type Db } from "../database/prisma";
import { Errors } from "../errors/AppError";
import * as repo from "./auth.repository";
import { hashToken, newToken, signAccessToken, ttlMs } from "./auth.tokens";
import { getNumberSetting } from "./settingsService";

// Verified when the email is unknown, so both cases take about the same time.
const dummyHash = argon2.hash("unknown-account");

const auditAuth = (db: Db, user: User | null, action: string, requestId: string) =>
  recordAudit(db, {
    organizationId: user?.organizationId ?? null,
    userId: user?.id ?? null,
    action,
    entityType: "User",
    entityId: user?.id ?? "unknown",
    requestId,
  });

async function issueTokens(db: Db, userId: string, tokenVersion: number) {
  const refreshToken = newToken();
  const expiresAt = new Date(Date.now() + ttlMs(env.REFRESH_TOKEN_TTL));
  await repo.saveRefreshToken(db, userId, hashToken(refreshToken), expiresAt, tokenVersion);
  return { accessToken: signAccessToken(userId, tokenVersion), refreshToken };
}

const isLocked = (user: User) => !!user.lockedUntil && user.lockedUntil > new Date();

// Returns true when this failure locked the account.
function registerFailure(user: User, requestId: string) {
  return prisma.$transaction(async (tx) => {
    const max = await getNumberSetting(tx, user.organizationId, "auth.maxFailedLogins", 5);
    const { failedLogins } = await tx.user.update({
      where: { id: user.id },
      data: { failedLogins: { increment: 1 } },
    });
    await auditAuth(tx, user, "auth.login.failed", requestId);
    if (failedLogins < max) return false;

    const minutes = await getNumberSetting(tx, user.organizationId, "auth.lockMinutes", 15);
    await tx.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: new Date(Date.now() + minutes * 60_000) },
    });
    await auditAuth(tx, user, "auth.account.locked", requestId);
    return true;
  });
}

export async function login(identifier: string, password: string, requestId: string) {
  const user = await repo.findUserByLogin(prisma, identifier);
  if (!user) {
    await argon2.verify(await dummyHash, password);
    await auditAuth(prisma, null, "auth.login.failed", requestId);
    throw Errors.invalidCredentials();
  }
  if (isLocked(user)) throw Errors.locked();

  if (!(await argon2.verify(user.passwordHash, password))) {
    throw (await registerFailure(user, requestId)) ? Errors.locked() : Errors.invalidCredentials();
  }
  if (user.status !== "ACTIVE") throw Errors.invalidCredentials();
  if (user.mustChangePassword && !(user.tempPasswordExpiresAt && user.tempPasswordExpiresAt > new Date())) {
    throw Errors.temporaryExpired();
  }

  return prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
    await auditAuth(tx, user, "auth.login", requestId);
    return issueTokens(tx, user.id, user.tokenVersion);
  });
}

export async function refresh(token: string | undefined) {
  if (!token) throw Errors.unauthenticated();
  return prisma.$transaction(async (tx) => {
    const saved = await repo.findRefreshToken(tx, hashToken(token));
    if (!saved || saved.expiresAt <= new Date() || saved.user.status !== "ACTIVE" || saved.tokenVersion !== saved.user.tokenVersion) {
      throw Errors.unauthenticated();
    }
    const { count } = await repo.revokeRefreshToken(tx, saved.id);
    if (count !== 1) throw Errors.unauthenticated();
    return issueTokens(tx, saved.userId, saved.tokenVersion);
  });
}

export async function logout(token: string | undefined, requestId: string) {
  if (!token) return;
  await prisma.$transaction(async (tx) => {
    const saved = await repo.findRefreshToken(tx, hashToken(token));
    if (!saved) return;
    const { count } = await repo.revokeRefreshToken(tx, saved.id);
    if (count === 1) await auditAuth(tx, saved.user, "auth.logout", requestId);
  });
}
