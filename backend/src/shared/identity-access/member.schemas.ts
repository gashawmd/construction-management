import { ProjectResponsibility } from "@prisma/client";
import { z } from "zod";
import { pageQuery } from "../utils/pagination";

const id = z.string().min(1).max(64);
export const projectParams = z.object({ projectId: id });
const responsibility = z.enum(ProjectResponsibility);
export const memberBody = z.strictObject({ userId: id, responsibilities: z.array(responsibility).max(2).default([]) });
export const memberKey = z.object({ userId: id, responsibility: responsibility.optional() });
export type MemberBody = z.infer<typeof memberBody>;
export type MemberKey = z.infer<typeof memberKey>;
export const memberListQuery = pageQuery.extend({
  search: z.string().trim().max(100).optional(),
  sort: z
    .enum(["fullName:asc", "fullName:desc", "email:asc", "email:desc", "createdAt:asc", "createdAt:desc"])
    .default("fullName:asc"),
});
export type MemberListQuery = z.infer<typeof memberListQuery>;

export const projectOptionsQuery = pageQuery.extend({
  search: z.string().trim().max(100).optional(),
  sort: z.enum(["name:asc", "name:desc"]).default("name:asc"),
});
export type ProjectOptionsQuery = z.infer<typeof projectOptionsQuery>;

export const userOptionsQuery = pageQuery.extend({ search: z.string().trim().max(100).optional() });
export type UserOptionsQuery = z.infer<typeof userOptionsQuery>;
