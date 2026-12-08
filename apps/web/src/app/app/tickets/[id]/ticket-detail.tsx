"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Modal, PageHeader, StatusPill, TextTextarea, statusTone } from "@/components/ui";
import { TicketForm, TicketStatusMenu, ticketAssignees } from "@/components/tickets/TicketForm";
import { useAuth } from "@/lib/auth";
import { formatRecordStamp } from "@/lib/activity";
import { formatDisplayDate } from "@/lib/seed";
import { useAppStore } from "@/lib/store";

export function TicketDetail({ id }: { id: string }) {
  const { user, can } = useAuth();
  const tickets = useAppStore((s) => s.tickets);
  const messages = useAppStore((s) => s.ticketMessages);
  const companies = useAppStore((s) => s.companies);
  const team = useAppStore((s) => s.team);
  const updateTicket = useAppStore((s) => s.updateTicket);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const addTicketMessage = useAppStore((s) => s.addTicketMessage);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"client" | "internal">("client");
  const [editing, setEditing] = useState(false);

  const ticket = tickets.find((t) => t.id === id);
  const thread = useMemo(
    () => (ticket ? messages.filter((m) => m.ticketId === ticket.id).slice().reverse() : []),
    [messages, ticket],
  );

  if (!ticket) {
    return (
      <div className="fade-in panel p-6">
        <p className="font-semibold text-[var(--color-navy)]">Ticket not found</p>
        <Link href="/app/tickets" className="btn btn-primary mt-4">
          Back to tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="mb-2 text-sm text-[var(--color-muted)]">
        <Link href="/app/tickets">Tickets</Link> / #{ticket.number}
      </div>
      <PageHeader
        title={`#${ticket.number} ${ticket.subject}`}
        subtitle={`${ticket.companyName} · Submitted ${formatDisplayDate(ticket.submitted)} · SLA ${formatDisplayDate(ticket.slaDue)}`}
        actions={
          <>
            {can("update_ticket") ? (
              <TicketStatusMenu status={ticket.status} onChange={(status) => updateTicketStatus(ticket.id, status)} />
            ) : (
              <StatusPill tone={statusTone(ticket.status)}>{ticket.status}</StatusPill>
            )}
            <StatusPill tone={statusTone(ticket.priority)}>{ticket.priority}</StatusPill>
            {can("update_ticket") ? (
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
                Edit
              </button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="panel p-4">
          <h2 className="mb-3 font-semibold text-[var(--color-navy)]">Conversation</h2>
          <div className="space-y-3 mb-4">
            {thread.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-sm ${m.visibility === "internal" ? "bg-[var(--color-warning-bg)]" : "bg-[var(--color-fog)]"}`}
              >
                <div className="mb-1 flex justify-between gap-2 text-xs text-[var(--color-muted)]">
                  <span>{m.author} · {m.visibility === "internal" ? "Internal note" : "Client-visible"}</span>
                  <span>{formatRecordStamp(m.createdAt)}</span>
                </div>
                <div>{m.body}</div>
              </div>
            ))}
          </div>
          <TextTextarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply..." />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select className="field-input w-auto" value={visibility} onChange={(e) => setVisibility(e.target.value as "client" | "internal")}>
              <option value="client">Client-visible reply</option>
              <option value="internal">Internal note</option>
            </select>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!body.trim()) return;
                addTicketMessage(ticket.id, user?.name ?? "Staff", body.trim(), visibility);
                setBody("");
              }}
            >
              Post
            </button>
          </div>
        </div>
        <aside className="panel p-4 text-sm space-y-3">
          <div><div className="text-[var(--color-muted)]">Assignee</div><div className="font-medium">{ticket.assignee}</div></div>
          <div><div className="text-[var(--color-muted)]">Priority</div><StatusPill tone={statusTone(ticket.priority)}>{ticket.priority}</StatusPill></div>
          <div><div className="text-[var(--color-muted)]">Status</div><StatusPill tone={statusTone(ticket.status)}>{ticket.status}</StatusPill></div>
          <div><div className="text-[var(--color-muted)]">SLA</div><div>{formatDisplayDate(ticket.slaDue)}</div></div>
        </aside>
      </div>
      <Modal open={editing} title="Edit ticket" onClose={() => setEditing(false)}>
        <TicketForm
          key={ticket.id}
          companies={companies}
          assignees={ticketAssignees(team, ticket.assignee)}
          initial={ticket}
          submitLabel="Save ticket"
          onSubmit={(draft) => {
            updateTicket(ticket.id, draft);
            setEditing(false);
          }}
        />
      </Modal>
    </div>
  );
}
