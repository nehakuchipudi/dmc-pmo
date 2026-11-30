"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthCard, EntraSetupNote } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { isSuperAdminEmail } from "@/lib/access";
import { savePendingSignup } from "@/lib/directory";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";

export default function SignupPage() {
  const params = useSearchParams();
  const invited = params.get("invite") === "1";
  const [firstName, setFirstName] = useState(() => params.get("first") ?? "");
  const [lastName, setLastName] = useState(() => params.get("last") ?? "");
  const [email, setEmail] = useState(() => params.get("email") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = entraConfigured();
  const open = invited || isSuperAdminEmail(email);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const trimmed = email.trim().toLowerCase();
    if (!firstName.trim() || !trimmed) {
      setError("First name and email are required.");
      return;
    }
    if (!configured) {
      setError("Microsoft sign-in is required to accept an invitation.");
      return;
    }
    savePendingSignup({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: trimmed,
      role: "staff",
      notifyEmail: true,
    });
    setBusy(true);
    try {
      await startEntraSignIn({ email: trimmed, create: true });
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Microsoft sign-up could not start.");
    }
  }

  return (
    <AuthCard
      title={open ? "Accept your invitation" : "Invitation required"}
      subtitle={
        open
          ? "Use the email from your invitation. Microsoft confirms it, and the Super Admin's role assignment is what you receive."
          : "This workspace does not accept open signups. Ask Aishwarya Phalak for an invitation."
      }
    >
      {open ? (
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
              placeholder="you@dillonmorgan.com"
              autoComplete="email"
            />
          </Field>
          {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
          <button type="submit" className="btn btn-primary w-full justify-center" disabled={busy}>
            Continue with Microsoft
          </button>
        </form>
      ) : (
        <p className="text-sm text-[var(--color-muted)]">Sample accounts and public signups cannot enter DMC PMO.</p>
      )}
      <p className="mt-4 text-sm text-[var(--color-muted)]">
        Already invited?{" "}
        <Link
          href={email.trim() ? `/login/?email=${encodeURIComponent(email.trim())}` : "/login"}
          className="font-semibold text-[var(--color-navy)]"
        >
          Sign in
        </Link>
      </p>
      {!configured && open ? <EntraSetupNote /> : null}
    </AuthCard>
  );
}
