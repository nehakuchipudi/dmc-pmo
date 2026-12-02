"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { roleLabel } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { inviteLoginHref, inviteSignupHref } from "@/lib/user-invite";

const ROLES: Role[] = ["admin", "pm", "staff", "finance", "leadership", "client"];

function asRole(value: string | null): Role | undefined {
  return ROLES.find((role) => role === value);
}

export default function InvitePage() {
  const params = useSearchParams();
  const email = (params.get("email") ?? "").trim();
  const firstName = params.get("first") ?? "";
  const lastName = params.get("last") ?? "";
  const role = asRole(params.get("role"));
  const instanceId = params.get("instance") ?? "";
  const firm = params.get("firm") ?? "";
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const signupHref = inviteSignupHref({ email, firstName, lastName, instanceId, firm, origin: "" }) || "/signup/?invite=1";
  const loginHref = email ? inviteLoginHref(email, "") : "/login/";

  return (
    <AuthCard
      title={name ? `${name}, you are invited` : "You are invited to Uhuru"}
      subtitle="Use the invited email to create your account or sign in. Gmail addresses continue here."
    >
      <ol className="invite-steps">
        <li>
          <strong>Create your account</strong>
          <span>Use {email || "the invited email"} so the roster recognizes you{role ? ` as ${roleLabel(role)}` : ""}.</span>
        </li>
        <li>
          <strong>Sign in</strong>
          <span>Gmail addresses sign in here. Other work accounts sign in with Microsoft.</span>
        </li>
        <li>
          <strong>Open the tool</strong>
          <span>After sign-in you land in Uhuru and can work on assigned projects.</span>
        </li>
      </ol>
      <div className="invite-actions">
        <Link href={signupHref} className="btn btn-primary justify-center">
          Create account
        </Link>
        <Link href={loginHref} className="btn btn-ghost justify-center">
          Sign in
        </Link>
      </div>
    </AuthCard>
  );
}
