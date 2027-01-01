import type { RequestHandler } from "express";
import { prisma } from "../shared/database/prisma";
import { Errors } from "../shared/errors/AppError";

// With a temporary password only the own profile and the password change are open.
export const requirePasswordChange: RequestHandler = async (req, _res, next) => {
  if (req.path === "/me" && ["GET", "PATCH"].includes(req.method)) return next();
  const user = await prisma.user.findUnique({ where: { id: req.userId! }, select: { mustChangePassword: true } });
  if (user?.mustChangePassword) throw Errors.passwordChangeRequired();
  next();
};
