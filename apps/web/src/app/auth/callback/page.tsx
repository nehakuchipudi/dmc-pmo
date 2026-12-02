"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { canEnterWorkspace, isSuperAdminEmail } from "@/lib/access";
import { claimsFromAccount, completeEntraRedirect, entraConfigured, pathAfterSignIn, takeAfterAuthPath } from "@/lib/entra";
import { takePendingSignup } from "@/lib/directory";
import { useAuth } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import { extractWorkspace } from "@/lib/workspace-snapshot";
import { applyWorkspaceSnapshot, mergeWorkspace, pullAzureWorkspaceStatus } from "@/lib/workspace-sync";

function within(promise: Promise<unknown>, ms: number) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export default function AuthCallbackPage() {
  const { setSessionUser } = useAuth();
  const registerAccount = useAppStore((s) => s.registerAccount);
  const sessionRef = useRef(setSessionUser);
  const registerRef = useRef(registerAccount);
  sessionRef.current = setSessionUser;
  registerRef.current = registerAccount;
  const [message, setMessage] = useState("Finishing Microsoft sign-in...");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const slow = window.setTimeout(() => {
      if (!active) return;
      setFailed(true);
      setMessage("Microsoft sign-in is taking too long. Go back and try again.");
    }, 16000);

    async function finish() {
      if (!entraConfigured()) {
        window.location.replace("/login/");
        return;
      }
      try {
        const account = await completeEntraRedirect();
        if (!account) {
          if (active) {
            setFailed(true);
            setMessage("Microsoft did not return an account. Try signing in again.");
          }
          return;
        }
        const claims = claimsFromAccount(account);
        const pending = takePendingSignup();
        const email = (claims.email || pending?.email || "").toLowerCase();
        if (!email) {
          if (active) {
            setFailed(true);
            setMessage("Microsoft signed you in, but no email was returned.");
          }
          return;
        }
        if (pending?.email && pending.email.toLowerCase() !== email && !isSuperAdminEmail(email)) {
          if (active) {
            setFailed(true);
            setMessage("Microsoft signed in a different email than the invitation. Use the invited address.");
          }
          return;
        }
        if (!isSuperAdminEmail(email)) {
          try {
            const result = (await within(pullAzureWorkspaceStatus(), 8000)) as Awaited<
              ReturnType<typeof pullAzureWorkspaceStatus>
            >;
            if (result.status === "loaded") {
              const merged = mergeWorkspace(
                extractWorkspace(useAppStore.getState() as unknown as Record<string, unknown>),
                result.snapshot,
              );
              applyWorkspaceSnapshot(merged);
            }
          } catch {
            // Microsoft already verified the email. Continue with the role chosen at signup.
          }
        }
        const matchedPending = pending && pending.email.toLowerCase() === email ? pending : undefined;
        const name = matchedPending ? `${matchedPending.firstName} ${matchedPending.lastName}`.trim() : claims.name;
        const user = registerRef.current({
          name: name || email,
          email,
          role: matchedPending?.role,
          companyId: matchedPending?.companyId,
          entraOid: claims.oid,
          notifyEmail: matchedPending?.notifyEmail ?? true,
        });
        if (!canEnterWorkspace(user, useAppStore.getState().team)) {
          if (active) {
            setFailed(true);
            setMessage("Microsoft signed you in, but this account cannot open the workspace.");
          }
          return;
        }
        sessionRef.current(user);
        window.location.replace(pathAfterSignIn(user.role, takeAfterAuthPath()));
      } catch (err) {
        if (!active) return;
        setFailed(true);
        setMessage(err instanceof Error ? err.message : "Microsoft sign-in failed.");
      }
    }

    void finish();
    return () => {
      active = false;
      window.clearTimeout(slow);
    };
  }, []);

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="panel max-w-md p-8 text-center">
        <p className="font-semibold text-[var(--color-navy)]">{message}</p>
        {failed ? (
          <Link href="/login/" className="btn btn-primary mt-4 inline-flex">
            Back to sign in
          </Link>
        ) : (
          <p className="mt-2 text-sm text-[var(--color-muted)]">Opening your workspace.</p>
        )}
      </div>
    </div>
  );
}
