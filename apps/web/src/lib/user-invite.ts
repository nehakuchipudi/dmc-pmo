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
const INVITE_ROLES: Role[] = ["pm", "staff", "finance", "leadership", "client"];

export function inviteLoginHref(email: string, origin = workspaceOrigin(), opts?: { invite?: boolean; role?: Role }) {
  const params = new URLSearchParams({ email });
  if (opts?.invite) params.set("invite", "1");
  if (opts?.role && INVITE_ROLES.includes(opts.role)) params.set("role", opts.role);
  return `${origin}/login/?${params.toString()}`;
}

export function rememberInviteSignIn(email: string, role?: string | null) {
  if (typeof window === "undefined") return;
  const value = email.trim().toLowerCase();
  if (!value) return;
  const savedRole = role && INVITE_ROLES.includes(role as Role) ? role : "";
  window.sessionStorage.setItem(INVITE_SIGNIN_KEY, savedRole ? `${value}\n${savedRole}` : value);
}

export function takeInviteSignIn(): { email: string; role?: Role } {
  if (typeof window === "undefined") return { email: "" };
  const raw = window.sessionStorage.getItem(INVITE_SIGNIN_KEY) ?? "";
  window.sessionStorage.removeItem(INVITE_SIGNIN_KEY);
  const [email, role] = raw.split("\n");
  const saved = email.trim().toLowerCase();
  return {
    email: saved,
    role: INVITE_ROLES.includes(role as Role) ? (role as Role) : undefined,
  };
}

export function shouldAcceptInvite(invitedEmail: string, signedInEmail: string) {
  const invited = invitedEmail.trim().toLowerCase();
  const signedIn = signedInEmail.trim().toLowerCase();
  return Boolean(invited) && invited === signedIn;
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
  return inviteLoginHref(input.email, origin, { invite: true, role: input.role });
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
