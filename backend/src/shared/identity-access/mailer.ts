import { env } from "../../config/env";
import { logger } from "../utils/logger";

// No email service is approved yet. Replace this before release.
export async function sendPasswordResetLink(email: string, link: string): Promise<void> {
  if (env.PASSWORD_RESET_LOG_LINK) logger.info(`Password reset for ${email}: ${link}`);
}
