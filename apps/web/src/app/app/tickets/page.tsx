"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { IfCan } from "@/components/auth/IfCan";
import { CreateForms, type CreateKind } from "@/components/CreateForms";
import { ConfirmModal, FilterChips, Modal, PageHeader, SideRail, StatusPill, statusTone } from "@/components/ui";
import { RowMenu } from "@/components/RowMenu";
import { TicketForm, TicketStatusMenu, ticketAssignees } from "@/components/tickets/TicketForm";
import { useAuth } from "@/lib/auth";
import { formatDisplayDate } from "@/lib/seed";
import { useAppStore } from "@/lib/store";
import type { Ticket } from "@/lib/types";

const FILTERS = [
  "All Open Tickets",
  "Recently Created",
  "Assigned To Me",
  "Unassigned",
];

function slaLabel(value: string) {
  return formatDisplayDate(value);
}

export default function TicketsPage() {
  const { user, can } = useAuth();
  const tickets = useAppStore((s) => s.tickets);
  const companies = useAppStore((s) => s.companies);
  const team = useAppStore((s) => s.team);
  const updateTicket = useAppStore((s) => s.updateTicket);
  const updateTicketStatus = useAppStore((s) => s.updateTicketStatus);
  const deleteTicket = useAppStore((s) => s.deleteTicket);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [editing, setEditing] = useState<Ticket | null>(null);
  const [removing, setRemoving] = useState<Ticket | null>(null);
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);
  const assignees = useMemo(() => ticketAssignees(team), [team]);
  const rows = useMemo(() => {
    if (filter === "Unassigned") return tickets.filter((t) => t.assignee === "Unassigned");
    if (filter === "Assigned To Me") {
      const me = user?.name ?? "";
      return tickets.filter((t) => t.assignee === me || (user?.role === "staff" && t.assignee === "J. Kim"));
    }
    if (filter === "Recently Created") return [...tickets].sort((a, b) => b.submitted.localeCompare(a.submitted));
    if (filter === "All Open Tickets") return tickets.filter((t) => t.status !== "Resolved");
    return tickets;
  }, [filter, tickets, user]);

  return (
    <div className="fade-in">
      <PageHeader
        title="Tickets"
        subtitle="Support and service requests across all clients."
        actions={
          <IfCan cap="create_ticket">
            <button type="button" className="btn btn-primary" onClick={() => setCreateKind("ticket")}>
              <Plus size={16} /> New Ticket
            </button>
          </IfCan>
        }
      />
      <FilterChips items={FILTERS} active={filter} onChange={setFilter} />
      <div className="grid gap-4 lg:grid-cols-[1fr_250px]">
        <div className="panel overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Company</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>SLA Due</th>
                <th>Status</th>
                <th className="text-right"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <Link href={`/app/tickets/view/?id=${ticket.id}`} className="font-medium text-[var(--color-navy)]">
                      #{ticket.number} {ticket.subject}
                    </Link>
                  </td>
                  <td>{ticket.companyName}</td>
                  <td><StatusPill tone={statusTone(ticket.priority)}>{ticket.priority}</StatusPill></td>
                  <td>{ticket.assignee}</td>
                  <td>{slaLabel(ticket.slaDue)}</td>
                  <td>
                    {can("update_ticket") ? (
                      <TicketStatusMenu status={ticket.status} onChange={(status) => updateTicketStatus(ticket.id, status)} />
                    ) : (
                      <StatusPill tone={statusTone(ticket.status)}>{ticket.status}</StatusPill>
                    )}
                  </td>
                  <td className="row-actions text-right">
                    <button
                      type="button"
                      className="icon-btn row-icon"
                      aria-label={`Actions for ticket ${ticket.number}`}
                      aria-haspopup="menu"
                      aria-expanded={menu?.id === ticket.id}
                      onClick={(event) => {
                        const el = event.currentTarget;
                        setMenu((current) => (current?.id === ticket.id ? null : { id: ticket.id, el }));
                      }}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    <RowMenu
                      open={menu?.id === ticket.id}
                      anchor={menu?.id === ticket.id ? menu.el : null}
                      onClose={() => setMenu(null)}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setEditing(ticket);
                          setMenu(null);
                        }}
                      >
                        Edit
                      </button>
                      {can("update_ticket") ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRemoving(ticket);
                            setMenu(null);
                          }}
                        >
                          Delete
                        </button>
                      ) : null}
                    </RowMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SideRail title="Shortcuts & Signoffs">
          <ul className="space-y-2 text-sm">
            <li><Link href="/app/reports" className="hover:underline">Tickets Dashboard</Link></li>
            <li><Link href="/app/timesheets" className="hover:underline">Ticket Timesheet Overview</Link></li>
            <li><button type="button" className="hover:underline" onClick={() => setFilter("Assigned To Me")}>Managed By Me</button></li>
          </ul>
          <p className="mt-4 text-xs text-[var(--color-muted)]">Submitted {formatDisplayDate("2026-08-05")}</p>
        </SideRail>
      </div>
      <CreateForms kind={createKind} onClose={() => setCreateKind(null)} />
      <Modal open={Boolean(editing)} title="Edit ticket" onClose={() => setEditing(null)}>
        {editing ? (
          <TicketForm
            key={editing.id}
            companies={companies}
            assignees={ticketAssignees(team, editing.assignee)}
            initial={editing}
            submitLabel="Save ticket"
            onSubmit={(draft) => {
              updateTicket(editing.id, draft);
              setEditing(null);
            }}
          />
        ) : null}
      </Modal>
      <ConfirmModal
        open={Boolean(removing)}
        title="Delete ticket"
        body={removing ? `Delete ticket #${removing.number} ${removing.subject}?` : ""}
        confirmLabel="Delete"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) deleteTicket(removing.id);
          setRemoving(null);
        }}
      />
    </div>
  );
}
