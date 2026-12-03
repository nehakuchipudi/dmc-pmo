"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { roleLabel } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { inviteLoginHref } from "@/lib/user-invite";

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
  const firm = params.get("firm") ?? "";
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const loginHref = email ? inviteLoginHref(email, "", { invite: true, role }) : "/login/?invite=1";
  const workspace = firm || "Uhuru";

  return (
    <AuthCard
      title={name ? `${name}, you are invited` : "You are invited to Uhuru"}
      subtitle={`Sign in with ${email || "the invited email"} to open ${workspace}.`}
    >
      <ol className="invite-steps">
        <li>
          <strong>Sign in</strong>
          <span>
            Use {email || "the invited email"}
            {role ? ` as ${roleLabel(role)}` : ""}. Work accounts sign in with Microsoft. Gmail addresses sign in with that same address.
          </span>
        </li>
        <li>
          <strong>Open the workspace</strong>
          <span>After sign-in you land in {workspace} and can work on assigned projects.</span>
        </li>
      </ol>
      <div className="invite-actions">
        <Link href={loginHref} className="btn btn-primary justify-center">
          Sign in
        </Link>
      </div>
    </AuthCard>
  );
}
