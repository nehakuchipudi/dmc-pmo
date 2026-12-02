"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Field, Modal, PageHeader, StatusPill, TextInput, TextSelect, statusTone } from "@/components/ui";
import { isSuperAdminEmail } from "@/lib/access";
import { useAuth } from "@/lib/auth";
import {
  INCLUDED_SEATS,
  SEAT_PRICE,
  WORKSPACE_PRICE,
  inviteToken,
  monthlyPrice,
  normalizeSeats,
  offerSearch,
  rememberActiveInstance,
  type InstancePlan,
} from "@/lib/instances";
import { useAppStore } from "@/lib/store";
import { DMC_INSTANCE_NAME, instanceAdminLabel, type WorkspaceInstance } from "@/lib/service-ops";

export default function InstancesPage() {
  const { user } = useAuth();
  const superAdmin = isSuperAdminEmail(user?.email);
  const workspaceInstances = useAppStore((s) => s.workspaceInstances);
  const createInstance = useAppStore((s) => s.createInstance);
  const updateInstance = useAppStore((s) => s.updateInstance);
  const queueEmail = useAppStore((s) => s.queueEmail);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [seats, setSeats] = useState(INCLUDED_SEATS);
  const [plan, setPlan] = useState<InstancePlan>("trial");

  function sendOffer(instance: WorkspaceInstance, adminEmail: string, nextPlan: InstancePlan, nextSeats: number) {
    const origin = window.location.origin;
    const href = `${origin}${offerSearch({
      token: instance.inviteToken || inviteToken(),
      firm: instance.name,
      email: adminEmail,
      seats: nextSeats,
      plan: nextPlan,
      instanceId: instance.id,
    })}`;
    queueEmail(
      adminEmail,
      `Your ${instance.name} workspace on Uhuru`,
      `Hello,\n\nA separate Uhuru workspace is ready for ${instance.name}. It starts empty. Records from ${DMC_INSTANCE_NAME} stay in that firm's instance.\n\nOpen this link to choose a ${nextPlan === "trial" ? "14-day trial" : "paid workspace"} and create the admin account:\n${href}\n\nThe workspace plan is $${WORKSPACE_PRICE} per month for ${INCLUDED_SEATS} seats, plus $${SEAT_PRICE} for each extra seat. A trial asks for a card at signup. The paid plan starts on that card when the 14 days end. Cancel before then and the plan does not start.\n`,
    );
  }

  function createOffer() {
    if (!name.trim() || !email.trim()) return;
    const count = normalizeSeats(seats);
    const token = inviteToken();
    const id = createInstance({
      name: name.trim(),
      owner: email.trim(),
      packs: ["project_management", "project_delivery"],
      status: "Trial",
    });
    if (!id) return;
    const patch: Partial<WorkspaceInstance> = {
      adminEmail: email.trim().toLowerCase(),
      plan,
      seats: count,
      priceMonthly: plan === "workspace" ? monthlyPrice(count) : 0,
      billing: "invited",
      inviteToken: token,
      createdOn: new Date().toISOString().slice(0, 10),
      status: "Trial",
    };
    updateInstance(id, patch);
    sendOffer(
      {
        id,
        name: name.trim(),
        owner: email.trim(),
        packs: ["project_management", "project_delivery"],
        status: "Trial",
        inviteToken: token,
      },
      email.trim().toLowerCase(),
      plan,
      count,
    );
    setName("");
    setEmail("");
    setOpen(false);
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="Instances"
        subtitle={`Each firm gets an empty workspace. Records from ${DMC_INSTANCE_NAME} stay in that firm's instance.`}
        actions={
          superAdmin ? (
            <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
              <Plus size={16} /> New instance
            </button>
          ) : null
        }
      />
      <div className="panel overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Instance</th>
              <th>Admin</th>
              <th>Plan</th>
              <th>Seats</th>
              <th>Price</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {workspaceInstances.map((row) => (
              <tr key={row.id}>
                <td className="font-medium">{row.name}</td>
                <td>{instanceAdminLabel(row)}</td>
                <td>{row.plan === "workspace" ? "Workspace" : row.id === "inst-dmc" ? "Included" : "Trial"}</td>
                <td>{row.seats ?? (row.id === "inst-dmc" ? "Unlimited" : INCLUDED_SEATS)}</td>
                <td>{row.id === "inst-dmc" ? "Internal" : row.priceMonthly ? `$${row.priceMonthly}/mo` : "Trial"}</td>
                <td>
                  <StatusPill tone={statusTone(row.status)}>{row.billing === "invited" ? "Invited" : row.status}</StatusPill>
                </td>
                <td className="text-right">
                  {superAdmin && row.id !== "inst-dmc" ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        rememberActiveInstance(row);
                        window.location.assign("/app/home/");
                      }}
                    >
                      Open
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
            {!workspaceInstances.length ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  No instances yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Modal open={open} title="New instance" onClose={() => setOpen(false)}>
        <Field label="Firm name" required>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Public Works" />
        </Field>
        <Field label="Admin email" required>
          <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@acme.example" />
        </Field>
        <Field label="Seats">
          <TextInput type="number" min={INCLUDED_SEATS} value={String(seats)} onChange={(e) => setSeats(normalizeSeats(Number(e.target.value)))} />
        </Field>
        <Field label="Invitation">
          <TextSelect value={plan} onChange={(e) => setPlan(e.target.value as InstancePlan)}>
            <option value="trial">14-day empty trial</option>
            <option value="workspace">Paid workspace, ${monthlyPrice(seats)} per month</option>
          </TextSelect>
        </Field>
        <p className="mb-3 text-sm text-[var(--color-muted)]">
          The invited person confirms the plan and becomes the only admin of this workspace. ${WORKSPACE_PRICE} includes {INCLUDED_SEATS} seats. Extra seats are ${SEAT_PRICE} each.
        </p>
        <button type="button" className="btn btn-primary" onClick={createOffer}>
          Send invitation
        </button>
      </Modal>
    </div>
  );
}
