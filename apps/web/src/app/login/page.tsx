"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthCard, EntraSetupNote } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { isSuperAdminEmail } from "@/lib/access";
import { findAccountByEmail } from "@/lib/directory";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";
import { isGmailAddress } from "@/lib/gmail-account";
import { bindWorkspaceOwner, clearInstanceOffer, readActiveInstance, rememberActiveInstance } from "@/lib/instances";
import { useAuth } from "@/lib/auth";
import { rememberInviteSignIn } from "@/lib/user-invite";

export default function LoginPage() {
  const { setSessionUser } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState(() => params.get("email") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = entraConfigured();
  const invited = params.get("invite") === "1";

  useEffect(() => {
    clearInstanceOffer();
  }, []);

  function signInWithGmail(address: string) {
    clearInstanceOffer();
    const found = findAccountByEmail(address);
    if (!found || found.signInAllowed === false) {
      if (invited) {
        router.push(`/signup/?email=${encodeURIComponent(address)}&invite=1`);
        return;
      }
      setError("No workspace is saved on this browser for that Gmail address.");
      return;
    }
    if (found.instanceId && found.instanceId !== "inst-dmc") {
      const saved = readActiveInstance();
      rememberActiveInstance(
        saved?.id === found.instanceId
          ? saved
          : {
              id: found.instanceId,
              name: found.name,
              owner: found.name,
              adminEmail: found.email,
              packs: ["project_management", "project_delivery"],
              status: "Active",
            },
      );
      bindWorkspaceOwner(found.instanceId);
    } else {
      rememberActiveInstance(null);
      window.sessionStorage.removeItem("dmc-pmo-workspace-owner");
    }
    setSessionUser(found);
    router.push(found.role === "client" ? "/portal/" : "/app/home/");
  }

  async function signInWithMicrosoft() {
    if (busy) return;
    setBusy(true);
    setError("");
    clearInstanceOffer();
    const address = email.trim().toLowerCase();
    if (isGmailAddress(address)) {
      setBusy(false);
      signInWithGmail(address);
      return;
    }
    if (invited && address) rememberInviteSignIn(address, params.get("role"));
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
      subtitle={
        invited
          ? "You were invited. Sign in with this email to open the workspace."
          : "Use your work email to open your workspace."
      }
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (isGmailAddress(email) || configured) void signInWithMicrosoft();
          else continueAsSuperAdmin();
        }}
      >
        <Field label={configured ? "Work email (optional)" : "Email"} required={!configured}>
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            required={!configured}
          />
        </Field>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button type="submit" className="btn btn-primary w-full justify-center" disabled={busy}>
          {configured && !isGmailAddress(email) ? "Sign in with Microsoft" : "Sign in"}
        </button>
      </form>
      {invited ? null : (
        <p className="mt-4 text-sm text-[var(--color-muted)]">
          Need a workspace?{" "}
          <Link href="/start/" className="font-semibold text-[var(--color-navy)]">
            Choose a plan
          </Link>
          .
        </p>
      )}
      {!configured ? <EntraSetupNote /> : null}
    </AuthCard>
  );
}
