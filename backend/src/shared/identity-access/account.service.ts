import argon2 from "argon2";
import { env } from "../../config/env";
import { recordAudit } from "../audit/auditRecorder";
import { prisma, type Db } from "../database/prisma";
import { Errors } from "../errors/AppError";
import type { UpdateMeBody } from "./account.schemas";
import { hashToken, newToken } from "./auth.tokens";
import { sendPasswordResetLink } from "./mailer";
import { logger } from "../utils/logger";

const RESET_MINUTES = 30;
type Actor = { id: string; organizationId: string | null };

const audit = (db: Db, user: Actor, action: string, requestId: string) =>
  recordAudit(db, {
    organizationId: user.organizationId,
    userId: user.id,
    action,
    entityType: "User",
    entityId: user.id,
    requestId,
  });

export const revokeSessions = (db: Db, userId: string) =>
  db.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });

export const cancelResetTokens = (db: Db, userId: string) =>
  db.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });

export async function requestReset(email: string, requestId: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE") return; // same reply, so accounts are not revealed

  const token = newToken();
  await prisma.$transaction(async (tx) => {
    await cancelResetTokens(tx, user.id); // only the newest link works
    await tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      },
    });
    await audit(tx, user, "auth.password.reset.requested", requestId);
  });
  // Not awaited, so the reply time does not show whether the account exists.
  void Promise.resolve(sendPasswordResetLink(user.email!, `${env.CORS_ORIGIN}/reset-password?token=${token}`)).catch(() => logger.error("Reset email could not be sent", { requestId }));
}

export async function confirmReset(token: string, password: string, requestId: string) {
  const passwordHash = await argon2.hash(password);
  await prisma.$transaction(async (tx) => {
    const tokenHash = hashToken(token);
    const { count } = await tx.passwordResetToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() }, user: { status: "ACTIVE" } },
      data: { usedAt: new Date() },
    });
    if (count !== 1) throw Errors.validation({ token: "This link is invalid or has expired" });

    const { user } = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash }, include: { user: true } });
    await tx.user.update({ where: { id: user.id },
      data: { passwordHash, mustChangePassword: false, tempPasswordExpiresAt: null,
        failedLogins: 0, lockedUntil: null, tokenVersion: { increment: 1 } },
    });
    await revokeSessions(tx, user.id);
    await audit(tx, user, "auth.password.reset", requestId);
  });
}

// Returns true if the password changed, which ends every session.
export async function updateMe(userId: string, body: UpdateMeBody, requestId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const { fullName, currentPassword, newPassword } = body;
  if (user.mustChangePassword) {
    if (!newPassword) throw Errors.validation({ newPassword: "Choose a new password" });
    if (!(user.tempPasswordExpiresAt && user.tempPasswordExpiresAt > new Date())) throw Errors.temporaryExpired();
    if (newPassword === currentPassword) throw Errors.validation({ newPassword: "Choose a different password" });
  }

  let passwordHash: string | undefined;
  if (newPassword) {
    if (!(await argon2.verify(user.passwordHash, currentPassword!))) {
      throw Errors.validation({ currentPassword: "Current password is wrong" });
    }
    passwordHash = await argon2.hash(newPassword);
  }

  return prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        fullName,
        passwordHash,
        tokenVersion: passwordHash ? { increment: 1 } : undefined,
        mustChangePassword: passwordHash ? false : undefined,
        tempPasswordExpiresAt: passwordHash ? null : undefined,
      },
    });
    if (fullName) await audit(tx, user, "user.profile.update", requestId);
    if (!passwordHash) return false;
    await revokeSessions(tx, userId);
    await cancelResetTokens(tx, userId);
    await audit(tx, user, "user.password.change", requestId);
    return true;
  });
}
