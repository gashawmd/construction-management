import type { RequestHandler } from "express";
import { input } from "../../middleware/validate";
import { prisma } from "../database/prisma";
import { pageMeta, toSkipTake } from "../utils/pagination";
import { created, ok } from "../utils/respond";
import type { MemberBody, MemberKey, MemberListQuery, ProjectOptionsQuery, UserOptionsQuery } from "./member.schemas";
import { addMember, removeMember } from "./memberService";
import * as repo from "./member.repository";

type Project = { projectId: string };

export const list: RequestHandler = async (req, res) => {
  const { params, query } = input<{ params: Project; query: MemberListQuery }>(res);
  const [rows, total] = await repo.listMembers(prisma, req.ctx!.organizationId!, params.projectId, query, toSkipTake(query));
  ok(res, rows, pageMeta(total, query));
};

const target = (req: Parameters<RequestHandler>[0], projectId: string) => ({
  organizationId: req.ctx!.organizationId!,
  actorId: req.ctx!.userId,
  projectId,
  requestId: req.requestId,
});

export const add: RequestHandler = async (req, res) => {
  const { params, body } = input<{ params: Project; body: MemberBody }>(res);
  await prisma.$transaction((tx) => addMember(tx, { ...target(req, params.projectId), ...body }));
  created(res, { projectId: params.projectId, ...body });
};

export const remove: RequestHandler = async (req, res) => {
  const { params, query } = input<{ params: Project; query: MemberKey }>(res);
  await prisma.$transaction((tx) => removeMember(tx, { ...target(req, params.projectId), ...query }));
  ok(res, { removed: true });
};

export const projectOptions: RequestHandler = async (req, res) => {
  const { query } = input<{ query: ProjectOptionsQuery }>(res);
  const direction = query.sort === "name:desc" ? "desc" : "asc";
  const [rows, total] = await repo.listProjectOptions(
    prisma, req.ctx!.organizationId!, query.search, direction, toSkipTake(query));
  ok(res, rows, pageMeta(total, query));
};

export const userOptions: RequestHandler = async (req, res) => {
  const { query } = input<{ query: UserOptionsQuery }>(res);
  const [rows, total] = await repo.listUserOptions(prisma, req.ctx!.organizationId!, query.search, toSkipTake(query));
  ok(res, rows, pageMeta(total, query));
};
