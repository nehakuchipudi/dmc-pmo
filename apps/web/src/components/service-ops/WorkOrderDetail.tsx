"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader, StatusPill, TextInput, TextSelect, statusTone } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { invoiceViewHref, projectWorkspaceHref } from "@/lib/project-tabs";
import { moneyExact } from "@/lib/seed";
import {
  formatVisitWhen,
  workOrderActions,
  workOrderCrew,
  workOrderNumber,
  workOrderStatusLabel,
  type WorkOrderLine,
} from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";
import { buildJourneyJobs, journeyStageCopy } from "@/lib/work-journey";
import { uid } from "@/lib/seed";

export function WorkOrderDetail({ id }: { id: string }) {
  const { can } = useAuth();
  const workOrders = useAppStore((s) => s.workOrders);
  const projects = useAppStore((s) => s.projects);
  const tasks = useAppStore((s) => s.tasks);
  const invoices = useAppStore((s) => s.invoices);
  const opportunities = useAppStore((s) => s.opportunities);
  const updateWorkOrder = useAppStore((s) => s.updateWorkOrder);
  const createInvoiceDraft = useAppStore((s) => s.createInvoiceDraft);
  const order = workOrders.find((row) => row.id === id);
  const [note, setNote] = useState(order?.completionNotes ?? "");
  const [lineKind, setLineKind] = useState<WorkOrderLine["kind"]>("Labor");
  const [lineText, setLineText] = useState("");
  const [lineAmount, setLineAmount] = useState("");

  const job = useMemo(() => {
    if (!order) return undefined;
    return buildJourneyJobs({ opportunities, projects, tasks, workOrders, invoices }).find((row) =>
      row.orders.some((item) => item.id === order.id),
    );
  }, [order, opportunities, projects, tasks, workOrders, invoices]);

  if (!order) {
    return (
      <div className="fade-in">
        <PageHeader title="Work order" subtitle="This visit is not in the workspace." />
        <Link href="/app/work-orders">Back to work orders</Link>
      </div>
    );
  }

  const project = projects.find((row) => row.id === order.projectId);
  const invoice = invoices.find((row) => row.id === order.invoiceId);
  const lines = order.lines ?? [];
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const stages = job ? journeyStageCopy(job) : null;

  return (
    <div className="fade-in service-ops">
      <PageHeader
        kicker={workOrderNumber(order)}
        title={order.title}
        subtitle={`${order.companyName} · ${formatVisitWhen(order.scheduled, order.scheduledTime)} · ${order.location || "No location"}`}
        actions={<StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>}
      />

      {job && stages ? (
        <section className="panel journey-detail">
          <h3>Customer journey</h3>
          <p>Quote, project, tasks, work orders, and invoices on this job.</p>
          <div className="journey-records">
            <article className="journey-record">
              <h4>1 · Quote</h4>
              <p>The price the customer answers</p>
              <span>{job.quote ? job.quote.name : "None on this job yet"}</span>
            </article>
            <article className="journey-record">
              <h4>2 · Project</h4>
              <p>Holds the customer, the budget, and the team</p>
              <span>{job.project ? `${job.project.name} · ${job.project.status}` : "None on this job yet"}</span>
            </article>
            <article className="journey-record">
              <h4>3 · Tasks</h4>
              <p>{stages.taskProgress}</p>
              {job.tasks.length ? job.tasks.map((task) => <div key={task.id}>{task.name}</div>) : <span>None on this job yet</span>}
            </article>
            <article className="journey-record">
              <h4>4 · Work orders</h4>
              <p>Visits that carry out the project</p>
              {job.orders.map((row, index) => (
                <div key={row.id}>
                  {workOrderNumber(row, index)} {row.title}
                </div>
              ))}
            </article>
            <article className="journey-record">
              <h4>5 · Invoices</h4>
              <p>Bills sent from a completed visit</p>
              <span>{job.invoices[0]?.number ?? "None on this job yet"}</span>
            </article>
          </div>
        </section>
      ) : null}

      <section className="panel journey-detail mt-4">
        <h3>Job</h3>
        <p>{order.notes || "No description yet."}</p>
        <p>Crew: {workOrderCrew(order).join(", ") || "Unassigned"}</p>
        <p>Approver: {order.approver || "No approval"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {workOrderActions(order.status)
            .filter((action) => !action.manage || can("manage_service_ops"))
            .map((action) => (
              <button
                key={action.label}
                type="button"
                className={action.label === "Approve" ? "btn btn-primary" : "btn btn-ghost"}
                onClick={() => updateWorkOrder(order.id, { status: action.next, completionNotes: note })}
              >
                {action.label}
              </button>
            ))}
        </div>
      </section>

      {(order.status === "Pending approval" || order.completionNotes) && (
        <section className="panel journey-detail mt-4">
          <h3>Approval</h3>
          <p>{order.completionNotes || "No completion notes yet."}</p>
        </section>
      )}

      <section className="panel journey-detail mt-4">
        <h3>Completion notes</h3>
        <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was finished?" />
        <button type="button" className="btn btn-ghost mt-2" onClick={() => updateWorkOrder(order.id, { completionNotes: note })}>
          Save notes
        </button>
      </section>

      <section className="panel journey-detail mt-4">
        <h3>Estimate · {moneyExact(total)}</h3>
        {lines.map((line) => (
          <div key={line.id} className="journey-line">
            <span>
              {line.description}
              <small>{line.kind}</small>
            </span>
            <strong>{moneyExact(line.amount)}</strong>
          </div>
        ))}
        <div className="mt-3 grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)_120px_auto]">
          <TextSelect value={lineKind} onChange={(e) => setLineKind(e.target.value as WorkOrderLine["kind"])}>
            <option>Labor</option>
            <option>Material</option>
            <option>Equipment</option>
          </TextSelect>
          <TextInput value={lineText} onChange={(e) => setLineText(e.target.value)} placeholder="Line description" />
          <TextInput value={lineAmount} onChange={(e) => setLineAmount(e.target.value)} placeholder="Amount" />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              if (!lineText.trim()) return;
              updateWorkOrder(order.id, {
                lines: [...lines, { id: uid("wol"), kind: lineKind, description: lineText.trim(), amount: Number(lineAmount) || 0 }],
              });
              setLineText("");
              setLineAmount("");
            }}
          >
            Add line
          </button>
        </div>
      </section>

      <section className="panel journey-detail mt-4">
        <h3>Invoice</h3>
        {invoice ? (
          <Link href={invoiceViewHref(invoice.id, `/app/work-orders/view/?id=${order.id}`)}>
            {invoice.number} · {invoice.status}
          </Link>
        ) : order.status === "Completed" ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const invoiceId = createInvoiceDraft(order.companyId, {
                projectId: order.projectId,
                title: order.title,
                description: order.completionNotes || order.title,
                amount: total || undefined,
              });
              if (invoiceId) updateWorkOrder(order.id, { invoiceId });
            }}
          >
            Create invoice
          </button>
        ) : (
          <p>An invoice can be sent after the job is completed.</p>
        )}
      </section>

      <div className="mt-4 flex flex-wrap gap-3">
        {project ? <Link href={projectWorkspaceHref(project.id)}>Open the project</Link> : null}
        <Link href={`/app/work-journey/?job=${job?.id ?? ""}`}>See where this visit sits in the journey</Link>
        <Link href="/app/work-orders">Back to work orders</Link>
      </div>
    </div>
  );
}
