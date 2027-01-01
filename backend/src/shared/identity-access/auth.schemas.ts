import { z } from "zod";

const loginId = z.string().trim().toLowerCase().max(200).optional();

// "email" is still accepted for older clients.
export const loginBody = z
  .object({ identifier: loginId, email: loginId, password: z.string().min(1).max(200) })
  .transform(({ identifier, email, password }) => ({ identifier: identifier || email || "", password }))
  .refine((b) => b.identifier, { path: ["identifier"], message: "Enter your username or email" });
export type LoginBody = z.infer<typeof loginBody>;
