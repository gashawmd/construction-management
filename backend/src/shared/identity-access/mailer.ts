import { createTransport } from "nodemailer";
import { env } from "../../config/env";

// The link is only ever put in the email, never in a log.
export async function sendPasswordResetLink(email: string, link: string): Promise<void> {
  if (!env.SMTP_URL) return;
  await createTransport(env.SMTP_URL).sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: "Reset your password",
    text: `Open this link within 30 minutes to set a new password:\n${link}\n\nIf you did not ask for it, ignore this email.`,
  });
}
