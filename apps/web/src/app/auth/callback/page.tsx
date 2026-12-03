"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { canEnterWorkspace, isSuperAdminEmail } from "@/lib/access";
import { claimsFromAccount, completeEntraRedirect, entraConfigured, pathAfterSignIn, takeAfterAuthPath } from "@/lib/entra";
import { bindWorkspaceOwner, clearInstanceOffer, instanceFromOffer, readInstanceOffer, rememberActiveInstance, storeCustomerWorkspace, workspaceOfferAction, WORKSPACE_OWNER_KEY } from "@/lib/instances";
import { findAccountByEmail, takePendingSignup } from "@/lib/directory";
import { useAuth } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import { extractWorkspace } from "@/lib/workspace-snapshot";
import { applyWorkspaceSnapshot, mergeWorkspace, pullAzureWorkspaceStatus } from "@/lib/workspace-sync";
import { shouldAcceptInvite, takeInviteSignIn } from "@/lib/user-invite";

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
  const [inviteBlock, setInviteBlock] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");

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
        const offer = readInstanceOffer();
        const existing = findAccountByEmail(email);
        const alreadyInInstance = Boolean(
          existing?.instanceId && existing.instanceId !== "inst-dmc" && existing.signInAllowed !== false,
        );
        const offerAction = workspaceOfferAction(email, offer, alreadyInInstance);
        if (offerAction === "ignore") {
          clearInstanceOffer();
          if (isSuperAdminEmail(email)) {
            rememberActiveInstance(null);
            window.sessionStorage.removeItem(WORKSPACE_OWNER_KEY);
          }
        }
        if (offerAction === "ignore" && alreadyInInstance && existing?.instanceId) {
          rememberActiveInstance({
            id: existing.instanceId,
            name: existing.name || email,
            owner: existing.name || email,
            adminEmail: email,
            packs: ["project_management", "project_delivery"],
            status: "Active",
          });
          bindWorkspaceOwner(existing.instanceId);
          const user = registerRef.current({
            name: existing.name || claims.name || email,
            email,
            role: existing.role || "admin",
            entraOid: claims.oid,
            notifyEmail: true,
            instanceId: existing.instanceId,
          });
          window.localStorage.setItem("dmc-pmo-user", user.id);
          window.location.replace("/app/home/");
          return;
        }
        if (offerAction === "accept" && offer) {
          const offerName = pending && pending.email.toLowerCase() === email
            ? `${pending.firstName} ${pending.lastName}`.trim()
            : claims.name;
          const instance = instanceFromOffer(offer, offerName || email);
          storeCustomerWorkspace(instance);
          bindWorkspaceOwner(instance.id);
          const user = registerRef.current({
            name: instance.owner,
            email,
            role: "admin",
            entraOid: claims.oid,
            notifyEmail: true,
            instanceId: instance.id,
          });
          window.localStorage.setItem("dmc-pmo-user", user.id);
          clearInstanceOffer();
          window.location.replace("/app/home/");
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
        const invite = takeInviteSignIn();
        const fromInvite = Boolean(invite.email);
        if (fromInvite) setInviteEmail(invite.email);
        if (fromInvite && invite.email !== email && !isSuperAdminEmail(email)) {
          if (active) {
            setFailed(true);
            setInviteBlock(true);
            setMessage("Microsoft signed in a different email than the invitation. Sign in with the invited address.");
          }
          return;
        }
        const acceptInvite = shouldAcceptInvite(invite.email, email);
        const name = matchedPending ? `${matchedPending.firstName} ${matchedPending.lastName}`.trim() : claims.name;
        const user = registerRef.current({
          name: name || email,
          email,
          role: invite.role ?? matchedPending?.role,
          companyId: matchedPending?.companyId,
          entraOid: claims.oid,
          notifyEmail: matchedPending?.notifyEmail ?? true,
          acceptInvite: acceptInvite ? true : undefined,
        });
        if (!canEnterWorkspace(user, useAppStore.getState().team)) {
          if (active) {
            setFailed(true);
            setInviteBlock(fromInvite);
            setMessage(
              fromInvite
                ? "Microsoft signed in, but this email is not open for the workspace yet. Ask an admin to send the invite again."
                : offerAction === "mismatch"
                  ? "Sign in with the invited email address for this workspace."
                  : "This workspace is for invited people. Start your own workspace, or ask a Super Admin to invite you.",
            );
          }
          return;
        }
        clearInstanceOffer();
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
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {inviteBlock ? (
              <Link
                href={
                  inviteEmail
                    ? `/login/?email=${encodeURIComponent(inviteEmail)}&invite=1`
                    : "/login/?invite=1"
                }
                className="btn btn-primary"
              >
                Sign in
              </Link>
            ) : (
              <>
                <Link href="/start/" className="btn btn-primary">
                  Start a workspace
                </Link>
                <Link href="/login/" className="btn btn-ghost">
                  Back to sign in
                </Link>
              </>
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm text-[var(--color-muted)]">Opening your workspace.</p>
        )}
      </div>
    </div>
  );
}
