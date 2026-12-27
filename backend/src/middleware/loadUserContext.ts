import type { RequestHandler } from "express";
import { prisma } from "../shared/database/prisma";
import { COMPANY_WIDE_ROLES } from "../shared/identity-access/roles";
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
  if (!user || user.status !== "ACTIVE" || user.tokenVersion !== req.tokenVersion) throw Errors.unauthenticated();

  const roles = user.roles.map((r) => r.role);
  const keys = (list: typeof roles) => new Set(list.flatMap((r) => r.permissions.map((p) => p.permission.key)));

  req.ctx = {
    userId: user.id,
    organizationId: user.organizationId,
    organizationStatus: user.organization?.status ?? null,
    roles: roles.map((r) => r.code),
    permissions: keys(roles),
    orgPermissions: keys(roles.filter((r) => COMPANY_WIDE_ROLES.includes(r.code))),
  };
  next();
};
