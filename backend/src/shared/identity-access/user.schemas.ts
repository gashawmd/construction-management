import { AccountStatus } from "@prisma/client";
import { z } from "zod";
import { pageQuery } from "../utils/pagination";
import { username } from "./loginId";

// The seven organizational roles. Platform Administrator can never be assigned here.
const roleCode = z.enum(["OA", "CM", "PM", "SS", "WC", "PO", "FO"], { message: "Not an assignable role" });
const roleList = z.array(roleCode).max(7).default([]);
const fullName = z.string().trim().min(1).max(100);

export const createUserBody = z
  .strictObject({
    fullName,
    email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
    username: username.optional(),
    roles: roleList,
  })
  .refine((b) => b.email || b.username, { path: ["username"], message: "Give a username or an email" });
export const updateUserBody = z
  .strictObject({ fullName: fullName.optional(), status: z.enum(["ACTIVE", "INACTIVE"]).optional() })
  .refine((b) => b.fullName || b.status, { message: "Nothing to change" });
export const roleChangeBody = z
  .strictObject({ add: roleList, remove: roleList })
  .refine((b) => b.add.length + b.remove.length > 0, { message: "Nothing to change" })
  .refine((b) => !b.add.some((r) => b.remove.includes(r)), { message: "A role cannot be added and removed" });
export const userListQuery = pageQuery.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(AccountStatus).optional(),
  role: roleCode.optional(),
  sort: z
    .enum(["fullName:asc", "fullName:desc", "email:asc", "email:desc", "createdAt:asc", "createdAt:desc"])
    .default("fullName:asc"),
});
export const roleListQuery = pageQuery.extend({
  search: z.string().trim().max(100).optional(),
  sort: z.enum(["name:asc", "name:desc"]).default("name:asc"),
});

export type CreateUserBody = z.infer<typeof createUserBody>;
export type UpdateUserBody = z.infer<typeof updateUserBody>;
export type RoleChangeBody = z.infer<typeof roleChangeBody>;
export type UserListQuery = z.infer<typeof userListQuery>;
export type RoleListQuery = z.infer<typeof roleListQuery>;
