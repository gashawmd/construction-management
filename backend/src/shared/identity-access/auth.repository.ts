import type { Db } from "../database/prisma";

export const findUserByEmail = (db: Db, email: string) => db.user.findUnique({ where: { email } });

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
      fullName: true,
      organization: { select: { id: true, name: true, status: true } },
    },
  });
