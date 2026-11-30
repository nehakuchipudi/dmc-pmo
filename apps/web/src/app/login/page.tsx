"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthCard, EntraSetupNote } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { isSuperAdminEmail } from "@/lib/access";
import { findAccountByEmail } from "@/lib/directory";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const { setSessionUser } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState(() => params.get("email") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = entraConfigured();

  async function signInWithMicrosoft() {
    setError("");
    setBusy(true);
    try {
      await startEntraSignIn({ email: email.trim() || undefined });
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Microsoft sign-in could not start.");
    }
  }

  function continueAsSuperAdmin() {
    setError("");
    if (!isSuperAdminEmail(email)) {
      setError("Create an account with Microsoft, then sign in with that same email.");
      return;
    }
    const found = findAccountByEmail(email);
    if (!found) {
      setError("That email is not on this host.");
      return;
    }
    setSessionUser({ ...found, role: "admin" });
    router.push("/app/home");
  }

  return (
    <AuthCard
      title="Sign in to Uhuru"
      subtitle="Sign in with Microsoft Entra ID. Leave the email blank to choose your Microsoft account."
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (configured) void signInWithMicrosoft();
          else continueAsSuperAdmin();
        }}
      >
        <Field label={configured ? "Work email (optional)" : "Email"} required={!configured}>
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@dillonmorgan.com"
            autoComplete="email"
            required={!configured}
          />
        </Field>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={busy}>
          {configured ? "Sign in with Microsoft" : "Sign in"}
        </button>
      </form>
      <p className="mt-4 text-sm text-[var(--color-muted)]">
        New here?{" "}
        <Link
          href={email.trim() ? `/signup/?email=${encodeURIComponent(email.trim())}` : "/signup"}
          className="font-semibold text-[var(--color-navy)]"
        >
          Create an account
        </Link>
        . Microsoft verifies the email, then opens the workspace.
      </p>
      {!configured ? <EntraSetupNote /> : null}
    </AuthCard>
  );
}
