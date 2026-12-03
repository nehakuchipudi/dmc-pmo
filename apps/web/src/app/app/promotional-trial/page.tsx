"use client";

import { useState } from "react";
import { PageHeader, TextInput } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { activeInstanceId, isDmcInstance, readActiveInstance, rememberActiveInstance } from "@/lib/instances";
import { useAppStore } from "@/lib/store";
import type { WorkspaceInstance } from "@/lib/service-ops";
import { billingDateLabel, cardSummary, settleWorkspacePlan, workspacePrice } from "@/lib/workspace-billing";

export default function PromotionalTrialPage() {
  const [activeId] = useState(() => activeInstanceId());
  if (!isDmcInstance(activeId)) return <WorkspacePlan instanceId={activeId} />;
  return <ServiceTrial />;
}

function WorkspacePlan({ instanceId }: { instanceId: string }) {
  const { user } = useAuth();
  const stored = useAppStore((s) => s.workspaceInstances.find((row) => row.id === instanceId) ?? null);
  const updateInstance = useAppStore((s) => s.updateInstance);
  const instance = settleWorkspacePlan(stored ?? readActiveInstance() ?? fallbackInstance(instanceId));
  const amount = workspacePrice(instance);
  const ends = billingDateLabel(instance.trialEnds);
  const card = cardSummary(instance);
  const admin = user?.role === "admin";
  const trial = instance.billing === "trial" && instance.status !== "Cancelled";
  const cancelled = instance.status === "Cancelled" || instance.cancelAtPeriodEnd;
  const paid = instance.billing === "paid";

  function save(patch: Partial<WorkspaceInstance>) {
    const next = { ...instance, ...patch };
    updateInstance(instance.id, patch, true);
    rememberActiveInstance(next);
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="Workspace plan"
        subtitle={
          paid
            ? "The trial has ended and the paid plan is active."
            : instance.cancelAtPeriodEnd || instance.status === "Cancelled"
              ? "This trial ends without a charge."
              : card
                ? "The card you added at signup is used when the trial ends."
                : "No card was saved for this workspace, so the trial will not continue into a paid plan."
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Status</div>
          <div className="mt-1 text-lg font-semibold">{paid ? "Paid" : cancelled && !trial ? "Ended" : cancelled ? "Cancels at trial end" : "Trial"}</div>
          {instance.trialEnds ? <div className="mt-1 text-sm text-[var(--color-muted)]">{paid ? `First charge ${ends}` : `Through ${ends}`}</div> : null}
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{trial && !cancelled ? "Billed when the trial ends" : "Monthly price"}</div>
          <div className="mt-1 text-lg font-semibold">${amount}/mo</div>
          <div className="mt-1 text-sm text-[var(--color-muted)]">{instance.seats ?? 5} seats</div>
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Payment method</div>
          <div className="mt-1 text-lg font-semibold">{card || "No card on file"}</div>
          {instance.cardExp ? <div className="mt-1 text-sm text-[var(--color-muted)]">Expires {instance.cardExp}</div> : null}
        </div>
      </div>
      <div className="panel space-y-3 p-4">
        {trial && card && !instance.cancelAtPeriodEnd ? (
          <p className="text-sm text-[var(--color-muted)]">
            No charge during the trial. On {ends}, the paid plan starts at ${amount} per month on {card}. It renews each month. Cancel before {ends} and the plan does not start.
          </p>
        ) : null}
        {trial && instance.cancelAtPeriodEnd ? (
          <p className="text-sm text-[var(--color-muted)]">
            This trial ends on {ends}. The card on file will not be billed.
          </p>
        ) : null}
        {trial && !card ? (
          <p className="text-sm text-[var(--color-muted)]">
            This workspace was created before a card was required. It will not be billed. Access stops on {ends || "the trial end"}.
          </p>
        ) : null}
        {paid ? (
          <p className="text-sm text-[var(--color-muted)]">
            The trial has ended. The paid plan is ${amount} each month{card ? ` on ${card}` : ""}.
          </p>
        ) : null}
        {!trial && !paid ? (
          <p className="text-sm text-[var(--color-muted)]">This trial ended without a charge.</p>
        ) : null}
        {admin && trial && card && !instance.cancelAtPeriodEnd ? (
          <button type="button" className="btn btn-ghost" onClick={() => save({ cancelAtPeriodEnd: true })}>
            Cancel before billing
          </button>
        ) : null}
      </div>
    </div>
  );
}

function fallbackInstance(id: string): WorkspaceInstance {
  return {
    id,
    name: "Workspace",
    owner: "",
    packs: ["project_management", "project_delivery"],
    status: "Trial",
    billing: "trial",
  };
}

function ServiceTrial() {
  const { can } = useAuth();
  const canEdit = can("manage_users") || can("manage_service_ops");
  const promotionalTrial = useAppStore((s) => s.promotionalTrial);
  const enabledPacks = useAppStore((s) => s.enabledPacks);
  const saveTrial = useAppStore((s) => s.saveTrial);
  const startTrial = useAppStore((s) => s.startTrial);
  const [days, setDays] = useState(String(promotionalTrial.days));
  const [slots, setSlots] = useState(String(promotionalTrial.slots));
  const remaining = Math.max(0, promotionalTrial.slots - promotionalTrial.used);
  const serviceOn = enabledPacks.includes("service_operations");

  return (
    <div className="fade-in">
      <PageHeader
        title="Promotional Trial"
        subtitle="Offer field service operations for a limited window without turning the pack on forever."
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Status</div>
          <div className="mt-1 text-lg font-semibold">{promotionalTrial.active ? "Trial live" : "Not started"}</div>
          {promotionalTrial.startedOn ? (
            <div className="mt-1 text-sm text-[var(--color-muted)]">Started {promotionalTrial.startedOn}</div>
          ) : null}
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Slots used</div>
          <div className="mt-1 text-lg font-semibold">
            {promotionalTrial.used} / {promotionalTrial.slots}
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Service operations</div>
          <div className="mt-1 text-lg font-semibold">{serviceOn ? "Enabled" : "Off"}</div>
        </div>
      </div>
      <div className="panel space-y-4 p-4">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--color-muted)]">Trial days</span>
          <TextInput type="number" min={1} value={days} disabled={!canEdit} onChange={(e) => setDays(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--color-muted)]">Available slots</span>
          <TextInput type="number" min={1} value={slots} disabled={!canEdit} onChange={(e) => setSlots(e.target.value)} />
        </label>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => saveTrial({ days: Number(days) || 30, slots: Number(slots) || 1 })}>
              Save trial
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={remaining < 1}
              onClick={() => {
                saveTrial({ days: Number(days) || 30, slots: Number(slots) || 1 });
                startTrial();
              }}
            >
              Start service operations trial
            </button>
          </div>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">Only an admin can start or edit the trial.</p>
        )}
      </div>
    </div>
  );
}
