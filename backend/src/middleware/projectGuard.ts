import type { RequestHandler } from "express";
import { prisma } from "../shared/database/prisma";
import { Errors } from "../shared/errors/AppError";

// Use after requirePermission. Members pass; others need the permission from an organization-level role.
export const projectGuard: RequestHandler = async (req, res, next) => {
  const ctx = req.ctx;
  if (!ctx) throw Errors.unauthenticated();
  if (!ctx.organizationId) throw Errors.notFound("Project");

  const project = await prisma.project.findFirst({
    where: { id: String(req.params.projectId), organizationId: ctx.organizationId },
    select: { members: { where: { userId: ctx.userId }, select: { userId: true } } },
  });
  if (!project) throw Errors.notFound("Project");

  const orgWide = ctx.orgPermissions.has(res.locals.permission);
  if (!orgWide && project.members.length === 0) throw Errors.forbidden();
  next();
};
