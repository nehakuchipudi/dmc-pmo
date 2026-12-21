"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, TextInput, statusTone } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { formatVisitWhen, workOrderCrew, workOrderNumber, workOrderStatusLabel } from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";

export function ApprovalCenterWorkspace() {
  const { can } = useAuth();
  const workOrders = useAppStore((s) => s.workOrders);
  const updateWorkOrder = useAppStore((s) => s.updateWorkOrder);
  const [query, setQuery] = useState("");
  const canDecide = can("manage_service_ops");
  const pending = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return workOrders.filter((order) => {
      if (order.status !== "Pending approval") return false;
      const haystack = `${order.title} ${workOrderNumber(order)} ${order.companyName}`.toLowerCase();
      return !needle || haystack.includes(needle);
    });
  }, [workOrders, query]);

  return (
    <div className="fade-in service-ops">
      <PageHeader title="Approval Center" subtitle="Sign off on finished field work" />
      <div className="approval-search">
        <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search approvals" />
      </div>
      {!pending.length ? (
        <div className="panel empty-panel">
          <strong>No approvals waiting</strong>
          <span>Finished visits show up here when a crew submits them for a supervisor.</span>
        </div>
      ) : (
        <div className="approval-list">
          {pending.map((order, index) => (
            <article key={order.id} className="panel approval-card">
              <div className="approval-card-head">
                <div>
                  <Link href={`/app/work-orders/view/?id=${order.id}`}>{order.title}</Link>
                  <p>
                    {workOrderNumber(order, index)} · {order.companyName} · {formatVisitWhen(order.scheduled)}
                  </p>
                </div>
                <StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>
              </div>
              {order.completionNotes ? <p className="approval-notes">{order.completionNotes}</p> : null}
              <p className="approval-crew">Crew {workOrderCrew(order).join(", ") || "Unassigned"}</p>
              {canDecide ? (
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn btn-primary" onClick={() => updateWorkOrder(order.id, { status: "Completed" })}>
                    Approve
                  </button>
                  <button type="button" className="btn btn-ghost approval-sendback" onClick={() => updateWorkOrder(order.id, { status: "Sent back" })}>
                    Send back
                  </button>
                </div>
              ) : (
                <p className="approval-crew">Your role can view this queue. Approval needs the manage field service right.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
