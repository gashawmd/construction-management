import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "must be at least 32 characters"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),
  CORS_ORIGIN: z.url(),
  FILE_STORAGE_PATH: z.string().default("./storage/private"),
  PASSWORD_RESET_LOG_LINK: z.stringbool().default(false), // development only
});

const parsed = schema
  .refine((e) => !(e.NODE_ENV === "production" && e.PASSWORD_RESET_LOG_LINK), {
    path: ["PASSWORD_RESET_LOG_LINK"],
    message: "must be off in production",
  })
  .safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
