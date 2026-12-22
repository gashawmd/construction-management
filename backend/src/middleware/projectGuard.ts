import type { RequestHandler } from "express";
import { prisma } from "../shared/database/prisma";
import { Errors } from "../shared/errors/AppError";

const ORGANIZATION_WIDE = ["CM", "OA"];

export const projectGuard: RequestHandler = async (req, _res, next) => {
  const ctx = req.ctx;
  if (!ctx) throw Errors.unauthenticated();
  const projectId = String(req.params.projectId);
  if (!ctx.organizationId) throw Errors.notFound("Project");

  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId: ctx.organizationId },
    select: { id: true, members: { where: { userId: ctx.userId }, select: { userId: true } } },
  });
  if (!project) throw Errors.notFound("Project");

  const orgWide = ctx.roles.some((r) => ORGANIZATION_WIDE.includes(r));
  if (!orgWide && project.members.length === 0) throw Errors.forbidden();
  next();
};
