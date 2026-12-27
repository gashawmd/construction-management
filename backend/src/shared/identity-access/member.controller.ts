import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { recordAudit } from "../audit/auditRecorder";
import { prisma } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { pageMeta, toSkipTake } from "../utils/pagination";
import { created, ok } from "../utils/respond";
import type { MemberListQuery, ProjectOptionsQuery } from "./member.schemas";
import { addMember } from "./memberService";
import * as repo from "./member.repository";

type Project = { projectId: string };

export const list: RequestHandler = async (req, res) => {
  const { params, query } = input<{ params: Project; query: MemberListQuery }>(res);
  const [rows, total] = await repo.listMembers(prisma, req.ctx!.organizationId!, params.projectId, query, toSkipTake(query));
  ok(res, rows, pageMeta(total, query));
};

export const add: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Project; body: { userId: string } }>(res);
  const { userId: actorId, organizationId } = req.ctx!;
  await prisma.$transaction((tx) =>
    addMember(tx, {
      organizationId: organizationId!,
      projectId: params.projectId,
      userId: body.userId,
      actorId,
      requestId: req.requestId,
    }),
  );
  created(res, { projectId: params.projectId, userId: body.userId });
};

export const remove: RequestHandler = async (req, res) => {
  const { params, query } = input<{ params: Project; query: { userId: string } }>(res);
  const { userId: actorId, organizationId } = req.ctx!;
  await prisma.$transaction(async (tx) => {
    const { count } = await repo.removeMember(tx, organizationId!, params.projectId, query.userId);
    if (count !== 1) throw Errors.notFound("Member");
    await recordAudit(tx, {
      organizationId,
      userId: actorId,
      action: "project.member.remove",
      entityType: "Project",
      entityId: params.projectId,
      before: { userId: query.userId },
      requestId: req.requestId,
    });
  });
  ok(res, { removed: true });
};

export const projectOptions: RequestHandler = async (req, res) => {
  const { query } = input<{ query: ProjectOptionsQuery }>(res);
  const direction = query.sort === "name:desc" ? "desc" : "asc";
  const [rows, total] = await repo.listProjectOptions(
    prisma, req.ctx!.organizationId!, query.search, direction, toSkipTake(query));
  ok(res, rows, pageMeta(total, query));
};
