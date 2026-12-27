import { z } from "zod";
import { pageQuery } from "../utils/pagination";

const id = z.string().min(1).max(64);
export const projectParams = z.object({ projectId: id });
export const memberBody = z.strictObject({ userId: id });
export const memberKey = z.object({ userId: id });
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
