"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthCard, EntraSetupNote } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { savePendingSignup } from "@/lib/directory";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";
import { isGmailAddress } from "@/lib/gmail-account";
import { bindWorkspaceOwner, isDmcInstance, readActiveInstance, rememberActiveInstance } from "@/lib/instances";
import { useAuth } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import { rememberInviteSignIn } from "@/lib/user-invite";

export default function SignupPage() {
  const router = useRouter();
  const params = useSearchParams();
  const invited = params.get("invite") === "1";
  const invitedInstance = params.get("instance") ?? "";
  const invitedFirm = params.get("firm") ?? "";
  const { setSessionUser } = useAuth();
  const registerAccount = useAppStore((s) => s.registerAccount);
  const [firstName, setFirstName] = useState(() => params.get("first") ?? "");
  const [lastName, setLastName] = useState(() => params.get("last") ?? "");
  const [email, setEmail] = useState(() => params.get("email") ?? "");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = entraConfigured();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const trimmed = email.trim().toLowerCase();
    if (!firstName.trim() || !trimmed) {
      setError("First name and email are required.");
      return;
    }
    const pending = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: trimmed,
      role: "staff" as const,
      notifyEmail,
    };
    if (isGmailAddress(trimmed) && !invited) {
      setError("Use Choose a plan to start a workspace with Gmail.");
      return;
    }
    savePendingSignup(pending);
    if (isGmailAddress(trimmed) || !configured) {
      const customerInvite = Boolean(invitedInstance) && !isDmcInstance(invitedInstance);
      if (customerInvite) {
        const saved = readActiveInstance();
        rememberActiveInstance(
          saved?.id === invitedInstance
            ? saved
            : {
                id: invitedInstance,
                name: invitedFirm || "Workspace",
                owner: invitedFirm || "Workspace",
                adminEmail: trimmed,
                packs: ["project_management", "project_delivery"],
                status: "Active",
              },
        );
        bindWorkspaceOwner(invitedInstance);
      }
      const user = registerAccount({
        name: `${pending.firstName} ${pending.lastName}`.trim(),
        email: trimmed,
        role: "staff",
        notifyEmail,
        acceptInvite: invited || undefined,
        instanceId: customerInvite ? invitedInstance : undefined,
      });
      if (user.signInAllowed === false) {
        setError("This invitation is not open for that email.");
        return;
      }
      setSessionUser(user);
      router.push(user.role === "client" ? "/portal/" : "/app/home/");
      return;
    }
    if (configured) {
      if (invited) rememberInviteSignIn(trimmed);
      setBusy(true);
      try {
        await startEntraSignIn({ email: trimmed, create: invited ? false : true });
      } catch (err) {
        setBusy(false);
        setError(err instanceof Error ? err.message : "Microsoft sign-up could not start.");
      }
      return;
    }
  }

  return (
    <AuthCard
      title={invited ? "You are invited" : "Create your account"}
      subtitle={
        invited
          ? "Sign in with the invited email to open this workspace."
          : "This page is for invited teammates. Other organizations choose a plan and start a workspace."
      }
    >
      <form className="space-y-3" onSubmit={onSubmit}>
        <div className="auth-name-grid">
          <Field label="First name" required>
            <TextInput value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
          </Field>
          <Field label="Last name">
            <TextInput value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
          </Field>
        </div>
        <Field label="Email" required>
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
          />
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={notifyEmail}
            onChange={(e) => setNotifyEmail(e.target.checked)}
          />
          <span>Send account and workspace notifications to this email.</span>
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={busy}>
          {configured && !isGmailAddress(email)
            ? invited
              ? "Sign in with Microsoft"
              : "Create account with Microsoft"
            : invited
              ? "Sign in"
              : "Create account"}
        </button>
      </form>
      {invited ? null : (
        <p className="mt-4 text-sm text-[var(--color-muted)]">
          Starting a firm of your own?{" "}
          <Link href="/start/" className="font-semibold text-[var(--color-navy)]">
            Choose a plan
          </Link>
        </p>
      )}
      {invited ? null : (
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Already have an account?{" "}
          <Link
            href={email.trim() ? `/login/?email=${encodeURIComponent(email.trim())}` : "/login"}
            className="font-semibold text-[var(--color-navy)]"
          >
            Sign in
          </Link>
        </p>
      )}
      {!configured ? <EntraSetupNote /> : null}
    </AuthCard>
  );
}
