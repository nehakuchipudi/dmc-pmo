import { roleLabel } from "./help-labels";
import { workspaceOrigin } from "./project-notify";
import type { Role } from "./types";

export function userInviteSubject() {
  return "You are invited to Uhuru";
}

export function inviteSignupHref(input: {
  email: string;
  firstName?: string;
  lastName?: string;
  instanceId?: string;
  firm?: string;
  origin?: string;
}) {
  const origin = input.origin ?? workspaceOrigin();
  const params = new URLSearchParams({
    email: input.email,
    invite: "1",
  });
  if (input.firstName) params.set("first", input.firstName);
  if (input.lastName) params.set("last", input.lastName);
  if (input.instanceId && input.instanceId !== "inst-dmc" && input.instanceId !== "default") {
    params.set("instance", input.instanceId);
  }
  if (input.firm) params.set("firm", input.firm);
  return `${origin}/signup/?${params.toString()}`;
}

const INVITE_SIGNIN_KEY = "dmc-pmo-invite-signin";

export function inviteLoginHref(email: string, origin = workspaceOrigin(), opts?: { invite?: boolean }) {
  const params = new URLSearchParams({ email });
  if (opts?.invite) params.set("invite", "1");
  return `${origin}/login/?${params.toString()}`;
}

export function rememberInviteSignIn(email: string) {
  if (typeof window === "undefined") return;
  const value = email.trim().toLowerCase();
  if (value) window.sessionStorage.setItem(INVITE_SIGNIN_KEY, value);
}

export function takeInviteSignIn() {
  if (typeof window === "undefined") return "";
  const value = window.sessionStorage.getItem(INVITE_SIGNIN_KEY) ?? "";
  window.sessionStorage.removeItem(INVITE_SIGNIN_KEY);
  return value.trim().toLowerCase();
}

export function inviteLandingHref(input: {
  email: string;
  firstName?: string;
  lastName?: string;
  role?: Role;
  instanceId?: string;
  firm?: string;
  origin?: string;
}) {
  const origin = input.origin ?? workspaceOrigin();
  return inviteLoginHref(input.email, origin, { invite: true });
}

export function userInviteBody(input: {
  name: string;
  email: string;
  role: Role;
  inviterName: string;
  loginHref: string;
  workspaceName?: string;
}) {
  const first = input.name.split(" ")[0] || "there";
  const workspace = input.workspaceName?.trim() || "Uhuru";
  return [
    `Hi ${first},`,
    "",
    `${input.inviterName} invited you to ${workspace} as ${roleLabel(input.role)}.`,
    `Sign in with ${input.email}.`,
    "",
    `Sign in: ${input.loginHref}`,
    "",
    "Work accounts sign in with Microsoft. Gmail addresses sign in with that same address.",
    "",
  ].join("\n");
}
