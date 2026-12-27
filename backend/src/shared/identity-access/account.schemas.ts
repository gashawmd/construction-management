import { z } from "zod";

const newPassword = z.string().min(8, "Use at least 8 characters").max(200);

export const resetRequestBody = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
export const resetConfirmBody = z.object({ token: z.string().min(1), password: newPassword });

export const updateMeBody = z
  .strictObject({
    fullName: z.string().trim().min(1).max(100).optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: newPassword.optional(),
  })
  .refine((b) => b.fullName || b.newPassword, { message: "Nothing to change" })
  .refine((b) => !b.newPassword || b.currentPassword, {
    path: ["currentPassword"],
    message: "Enter your current password",
  });

export type ResetRequestBody = z.infer<typeof resetRequestBody>;
export type ResetConfirmBody = z.infer<typeof resetConfirmBody>;
export type UpdateMeBody = z.infer<typeof updateMeBody>;
