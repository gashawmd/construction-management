import argon2 from "argon2";
import type { RequestHandler } from "express";
import { z } from "zod";
import { input } from "../../middleware/validate";
import { recordAudit } from "../audit/auditRecorder";
import { prisma } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { ok } from "../utils/respond";
import { cancelResetTokens, revokeSessions } from "./account.service";
import { generateTemporaryPassword, temporaryExpiry } from "./loginId";
import * as repo from "./user.repository";

export const temporaryPasswordBody = z.strictObject({
  identityCheck: z.enum(["IN_PERSON", "ID_CARD", "PHONE"], { message: "Say how you checked who this is" }),
  adminPassword: z.string().min(1, "Enter your password").max(200),
});

export const issueTemporaryPassword: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: { id: string }; body: z.infer<typeof temporaryPasswordBody> }>(res);
  const { userId: actorId, organizationId } = req.ctx!;
  if (!organizationId || params.id === actorId) throw Errors.forbidden();
  const target = await repo.findUser(prisma, organizationId, params.id);
  if (!target) throw Errors.notFound("User");
  if (target.status !== "ACTIVE") throw Errors.conflict("This account is not active");

  const actor = await prisma.user.findUniqueOrThrow({ where: { id: actorId } });
  if (!(await argon2.verify(actor.passwordHash, body.adminPassword))) {
    throw Errors.validation({ adminPassword: "Your password is wrong" });
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await argon2.hash(temporaryPassword);
  const expiresAt = temporaryExpiry();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: {
        passwordHash,
        mustChangePassword: true,
        tempPasswordExpiresAt: expiresAt,
        failedLogins: 0,
        lockedUntil: null,
        tokenVersion: { increment: 1 },
      },
    });
    await revokeSessions(tx, target.id);
    await cancelResetTokens(tx, target.id);
    await recordAudit(tx, {
      organizationId,
      userId: actorId,
      action: "user.password.temporary",
      entityType: "User",
      entityId: target.id,
      after: { identityCheck: body.identityCheck, expiresAt: expiresAt.toISOString() },
      requestId: req.requestId,
    });
  });
  res.set("Cache-Control", "no-store");
  ok(res, { temporaryPassword, expiresAt });
};
