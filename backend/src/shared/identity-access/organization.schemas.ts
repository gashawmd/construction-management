import { OrganizationStatus } from "@prisma/client";
import { z } from "zod";
import { pageQuery } from "../utils/pagination";
import { username } from "./loginId";

const email = z.string().trim().toLowerCase().pipe(z.email());
const profile = {
  name: z.string().trim().min(2).max(150),
  location: z.string().trim().min(2).max(200),
  phone: z.string().trim().min(7).max(30),
  email,
};

export const registerBody = z.strictObject({
  ...profile,
  admin: z.strictObject({
    fullName: z.string().trim().min(1).max(100),
    email,
    username: username.optional(),
    password: z.string().min(8, "Use at least 8 characters").max(200),
  }),
});
export const updateBody = z
  .strictObject(profile)
  .partial()
  .refine((b) => Object.keys(b).length > 0, { message: "Nothing to change" });
export const verificationBody = z
  .strictObject({
    decision: z.enum(["VERIFIED", "REJECTED", "INFORMATION_REQUESTED"]),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .refine((b) => b.decision === "VERIFIED" || b.reason, { path: ["reason"], message: "Give a reason" });
export const idParams = z.object({ id: z.string().min(1).max(64) });

export type RegisterBody = z.infer<typeof registerBody>;
export type UpdateBody = z.infer<typeof updateBody>;
export type VerificationBody = z.infer<typeof verificationBody>;

export const listQuery = pageQuery.extend({
  status: z.enum(OrganizationStatus).optional(),
  sort: z.enum(["createdAt:desc", "createdAt:asc", "name:asc", "name:desc"]).default("createdAt:desc"),
});
export type ListQuery = z.infer<typeof listQuery>;
