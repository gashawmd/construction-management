import type { RequestHandler } from "express";
import { prisma } from "../shared/database/prisma";
import { Errors } from "../shared/errors/AppError";

// Read from the database on each request so locking or a role change applies at once.
export const loadUserContext: RequestHandler = async (req, _res, next) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: {
      organization: true,
      roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
    },
  });
  if (!user || user.status !== "ACTIVE") throw Errors.unauthenticated();
  if (user.organization?.status === "SUSPENDED") throw Errors.forbidden();

  req.ctx = {
    userId: user.id,
    organizationId: user.organizationId,
    roles: user.roles.map((r) => r.role.code),
    permissions: new Set(user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key))),
  };
  next();
};
