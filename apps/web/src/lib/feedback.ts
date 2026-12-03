import { SUPER_ADMIN_EMAIL } from "./access";
import { DMC_INSTANCE_NAME } from "./service-ops";

export type FeedbackSender = {
  name: string;
  email: string;
  role: string;
  firm: string;
  page: string;
};

export function feedbackMail(message: string, sender: FeedbackSender) {
  const note = message.trim();
  if (!note) return null;
  const name = sender.name.trim();
  const email = sender.email.trim();
  const role = sender.role.trim() || "Unknown";
  const firm = sender.firm.trim() || DMC_INSTANCE_NAME;
  const page = sender.page.trim() || "/app";
  return {
    to: SUPER_ADMIN_EMAIL,
    subject: `Uhuru feedback from ${name || email || "a user"}`,
    body: [
      note,
      "",
      `From: ${name || "Unknown"}`,
      `Email: ${email || "no email on file"}`,
      `Role: ${role}`,
      `Workspace: ${firm}`,
      `Page: ${page}`,
    ].join("\n"),
  };
}
