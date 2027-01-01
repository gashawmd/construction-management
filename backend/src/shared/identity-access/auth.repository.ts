import type { Db } from "../database/prisma";

// A username can never contain "@", so the two cannot be confused.
export const findUserByLogin = (db: Db, identifier: string) =>
  db.user.findUnique({ where: identifier.includes("@") ? { email: identifier } : { username: identifier } });

export const findRefreshToken = (db: Db, tokenHash: string) =>
  db.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } });

export const saveRefreshToken = (db: Db, userId: string, tokenHash: string, expiresAt: Date, tokenVersion: number) =>
  db.refreshToken.create({ data: { userId, tokenHash, expiresAt, tokenVersion } });

// Returns count 0 if the token was already revoked, so it can be used only once.
export const revokeRefreshToken = (db: Db, id: string) =>
  db.refreshToken.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });

export const findProfile = (db: Db, id: string) =>
  db.user.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      email: true,
      username: true,
      mustChangePassword: true,
      fullName: true,
      organization: { select: { id: true, name: true, status: true } },
    },
  });
