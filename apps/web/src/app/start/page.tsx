"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, TextInput } from "@/components/ui";
import { entraConfigured, startEntraSignIn } from "@/lib/entra";
import { isGmailAddress } from "@/lib/gmail-account";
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
  trialEndDate,
  type InstanceOffer,
  type InstancePlan,
} from "@/lib/instances";
import { billingDateLabel, readPaymentCard } from "@/lib/workspace-billing";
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
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = Boolean(preset?.email);
  const seatCount = normalizeSeats(seats);
  const price = monthlyPrice(seatCount);

  function offer(): InstanceOffer | null {
    if (!firm.trim() || !email.trim()) {
      setError("Organization and work email are required.");
      return null;
    }
    const payment = readPaymentCard({ name: cardName, number: cardNumber, exp: cardExp, cvc: cardCvc });
    if (!payment.ok) {
      setError(payment.error);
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
      card: payment.card,
    };
  }

  async function continueWithMicrosoft() {
    if (busy) return;
    const next = offer();
    if (!next) return;
    saveInstanceOffer(next);
    if (!entraConfigured() || isGmailAddress(next.email)) {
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
    <AuthCard title="Start a workspace" subtitle="Choose a plan for your organization.">
      <div className="space-y-3">
        <Field label="Organization" required>
          <TextInput value={firm} onChange={(e) => setFirm(e.target.value)} placeholder="Acme Public Works" readOnly={Boolean(preset?.firm)} />
        </Field>
        <Field label="Work email" required>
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
            detail={`Full access for ${TRIAL_DAYS} days at no charge, with ${seatCount} seats. Continues at $${price} per month.`}
            onSelect={() => setPlan("trial")}
          />
          <PlanChoice
            selected={plan === "workspace"}
            title="Workspace plan"
            detail={
              seatCount === INCLUDED_SEATS
                ? `$${WORKSPACE_PRICE} per month, with ${INCLUDED_SEATS} seats included. Additional seats are $${SEAT_PRICE} per month.`
                : `$${price} per month for ${seatCount} seats. Includes ${INCLUDED_SEATS} seats, then $${SEAT_PRICE} per month for each additional seat.`
            }
            onSelect={() => setPlan("workspace")}
          />
        </div>
        <div className="panel space-y-3 p-3">
          <p className="font-semibold text-[var(--color-navy)]">Payment method</p>
          <p className="text-sm text-[var(--color-muted)]">
            {plan === "trial"
              ? `No charge today. On ${billingDateLabel(trialEndDate())} the paid plan starts at $${price} per month on this card. Cancel before that date and the plan does not start.`
              : `The paid plan starts today at $${price} per month on this card, then renews each month.`}
          </p>
          <Field label="Name on card" required>
            <TextInput value={cardName} onChange={(e) => setCardName(e.target.value)} autoComplete="cc-name" placeholder="Jordan Lee" />
          </Field>
          <Field label="Card number" required>
            <TextInput
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4242 4242 4242 4242"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Expiry" required>
              <TextInput
                value={cardExp}
                onChange={(e) => setCardExp(e.target.value)}
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
              />
            </Field>
            <Field label="Security code" required>
              <TextInput
                value={cardCvc}
                onChange={(e) => setCardCvc(e.target.value)}
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="123"
                type="password"
              />
            </Field>
          </div>
        </div>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <button type="button" className="btn btn-primary w-full justify-center" disabled={busy} onClick={() => void continueWithMicrosoft()}>
          {plan === "trial" ? "Start trial" : `Pay $${price} and start`}
        </button>
        <p className="text-sm text-[var(--color-muted)]">
          Already have an Uhuru account? <Link href="/login/" className="font-semibold text-[var(--color-navy)]">Sign in</Link>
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
