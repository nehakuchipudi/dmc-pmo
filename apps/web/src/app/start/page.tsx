"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";
import {
  INCLUDED_SEATS,
  SEAT_PRICE,
  TRIAL_DAYS,
  WORKSPACE_PRICE,
  bindWorkspaceOwner,
  instanceFromOffer,
  inviteToken,
  monthlyPrice,
  normalizeSeats,
  offerFromSearch,
  saveInstanceOffer,
  storeCustomerWorkspace,
  type InstanceOffer,
  type InstancePlan,
} from "@/lib/instances";
import { useAuth } from "@/lib/auth";
import { useAppStore } from "@/lib/store";

function StartWorkspace() {
  const params = useSearchParams();
  const router = useRouter();
  const preset = useMemo(() => offerFromSearch(params), [params]);
  const { setSessionUser } = useAuth();
  const registerAccount = useAppStore((s) => s.registerAccount);
  const [firm, setFirm] = useState(preset?.firm ?? "");
  const [email, setEmail] = useState(preset?.email ?? "");
  const [seats, setSeats] = useState(preset?.seats ?? INCLUDED_SEATS);
  const [plan, setPlan] = useState<InstancePlan>(preset?.plan ?? "trial");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = Boolean(preset?.email);
  const price = plan === "trial" ? 0 : monthlyPrice(seats);

  function offer(): InstanceOffer | null {
    if (!firm.trim() || !email.trim()) {
      setError("Firm name and work email are required.");
      return null;
    }
    setError("");
    return {
      token: preset?.token || inviteToken(),
      firm: firm.trim(),
      email: email.trim().toLowerCase(),
      seats: normalizeSeats(seats),
      plan,
      instanceId: preset?.instanceId,
    };
  }

  async function continueWithMicrosoft() {
    const next = offer();
    if (!next) return;
    saveInstanceOffer(next);
    if (!entraConfigured()) {
      const instance = instanceFromOffer(next, next.email);
      storeCustomerWorkspace(instance);
      bindWorkspaceOwner(instance.id);
      const user = registerAccount({
        name: instance.owner,
        email: next.email,
        role: "admin",
        instanceId: instance.id,
      });
      setSessionUser(user);
      window.localStorage.setItem("dmc-pmo-user", user.id);
      router.push("/app/home/");
      return;
    }
    setBusy(true);
    try {
      await startEntraSignIn({ email: email.trim(), create: true, returnTo: "/app/home/" });
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Microsoft sign-up could not start.");
    }
  }

  return (
    <AuthCard
      title="Start a workspace"
      subtitle="A new firm gets an empty workspace. Dillon Morgan records stay in the Dillon Morgan instance."
    >
      <div className="space-y-3">
        <Field label="Firm name" required>
          <TextInput value={firm} onChange={(e) => setFirm(e.target.value)} placeholder="Acme Public Works" readOnly={Boolean(preset?.firm)} />
        </Field>
        <Field label="Admin email" required>
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            readOnly={locked}
          />
        </Field>
        <Field label="Seats">
          <TextInput
            type="number"
            min={INCLUDED_SEATS}
            max={100}
            value={String(seats)}
            onChange={(e) => setSeats(normalizeSeats(Number(e.target.value)))}
          />
        </Field>
        <div className="grid gap-2">
          <PlanChoice
            selected={plan === "trial"}
            title={`${TRIAL_DAYS}-day trial`}
            detail={`Empty workspace, ${normalizeSeats(seats)} seats, $0 today. Then $${monthlyPrice(seats)} per month.`}
            onSelect={() => setPlan("trial")}
          />
          <PlanChoice
            selected={plan === "workspace"}
            title="Workspace plan"
            detail={`$${WORKSPACE_PRICE} per month includes ${INCLUDED_SEATS} seats. Each extra seat is $${SEAT_PRICE}. ${normalizeSeats(seats)} seats are $${monthlyPrice(seats)} per month.`}
            onSelect={() => setPlan("workspace")}
          />
        </div>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button type="button" className="btn btn-primary w-full justify-center" disabled={busy} onClick={() => void continueWithMicrosoft()}>
          {plan === "trial" ? "Start empty trial" : `Confirm $${price} per month`}
        </button>
        <p className="text-sm text-[var(--color-muted)]">
          The person who confirms this order becomes the admin of this workspace only.
        </p>
        <p className="text-sm text-[var(--color-muted)]">
          Already invited to Dillon Morgan? <Link href="/login/" className="font-semibold text-[var(--color-navy)]">Sign in</Link>
        </p>
      </div>
    </AuthCard>
  );
}

function PlanChoice({
  selected,
  title,
  detail,
  onSelect,
}: {
  selected: boolean;
  title: string;
  detail: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className="panel p-3 text-left"
      aria-pressed={selected}
      onClick={onSelect}
      style={selected ? { outline: "2px solid var(--color-navy)" } : undefined}
    >
      <span className="block font-semibold text-[var(--color-navy)]">{title}</span>
      <span className="mt-1 block text-sm text-[var(--color-muted)]">{detail}</span>
    </button>
  );
}

export default function StartPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-[var(--color-muted)]">Loading workspace offer...</div>}>
      <StartWorkspace />
    </Suspense>
  );
}
