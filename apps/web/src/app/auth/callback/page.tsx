"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { canEnterWorkspace, isSuperAdminEmail } from "@/lib/access";
import { claimsFromAccount, completeEntraRedirect, entraConfigured, takeAfterAuthPath } from "@/lib/entra";
import { takePendingSignup } from "@/lib/directory";
import { useAuth } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import { extractWorkspace } from "@/lib/workspace-snapshot";
import { applyWorkspaceSnapshot, mergeWorkspace, pullAzureWorkspaceStatus } from "@/lib/workspace-sync";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { setSessionUser } = useAuth();
  const registerAccount = useAppStore((s) => s.registerAccount);
  const [message, setMessage] = useState("Finishing Microsoft sign-in...");

  useEffect(() => {
    let cancelled = false;
    async function finish() {
      if (!entraConfigured()) {
        router.replace("/login");
        return;
      }
      try {
        const account = await completeEntraRedirect();
        if (!account) {
          setMessage("Microsoft did not return an account. Try signing in again.");
          return;
        }
        const claims = claimsFromAccount(account);
        const pending = takePendingSignup();
        const email = (claims.email || pending?.email || "").toLowerCase();
        if (!email) {
          setMessage("Microsoft signed you in, but no email was returned.");
          return;
        }
        if (pending?.email && pending.email.toLowerCase() !== email && !isSuperAdminEmail(email)) {
          setMessage("Microsoft signed in a different email than the invitation. Use the invited address.");
          return;
        }
        if (!isSuperAdminEmail(email)) {
          try {
            const result = await pullAzureWorkspaceStatus();
            if (result.status === "loaded") {
              const merged = mergeWorkspace(extractWorkspace(useAppStore.getState() as unknown as Record<string, unknown>), result.snapshot);
              applyWorkspaceSnapshot(merged);
            }
          } catch {
            // Microsoft already verified the email. Continue with the role chosen at signup.
          }
        }
        const matchedPending = pending && pending.email.toLowerCase() === email ? pending : undefined;
        const name = matchedPending ? `${matchedPending.firstName} ${matchedPending.lastName}`.trim() : claims.name;
        const user = registerAccount({
          name: name || email,
          email,
          role: matchedPending?.role,
          companyId: matchedPending?.companyId,
          entraOid: claims.oid,
          notifyEmail: matchedPending?.notifyEmail ?? true,
        });
        if (cancelled) return;
        if (!canEnterWorkspace(user, useAppStore.getState().team)) {
          setMessage("Microsoft signed you in, but this account cannot open the workspace.");
          return;
        }
        setSessionUser(user);
        const next = takeAfterAuthPath();
        router.replace(next || (user.role === "client" ? "/portal" : "/app/home"));
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Microsoft sign-in failed.");
      }
    }
    void finish();
    return () => {
      cancelled = true;
    };
  }, [registerAccount, router, setSessionUser]);

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="panel max-w-md p-8 text-center">
        <p className="font-semibold text-[var(--color-navy)]">{message}</p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">You can close this tab if nothing happens.</p>
      </div>
    </div>
  );
}
