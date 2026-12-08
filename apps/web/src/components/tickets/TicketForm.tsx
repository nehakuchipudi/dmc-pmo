"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Field, StatusPill, TextInput, TextSelect, statusTone } from "@/components/primitives";
import { todayIso } from "@/lib/timesheet";
import type { TeamMember, TicketPriority, TicketStatus } from "@/lib/types";

export const TICKET_PRIORITIES: TicketPriority[] = ["Urgent", "High", "Medium", "Low"];
export const TICKET_STATUSES: TicketStatus[] = ["Open", "In Progress", "Resolved"];

export type TicketDraft = {
  subject: string;
  companyId: string;
  priority: TicketPriority;
  assignee: string;
  slaDue: string;
  status: TicketStatus;
};

export function ticketAssignees(team: TeamMember[], current?: string) {
  const names = team.filter((member) => member.active).map((member) => member.name.trim()).filter(Boolean);
  if (current && current !== "Unassigned" && !names.includes(current)) names.push(current);
  return ["Unassigned", ...Array.from(new Set(names)).sort((a, b) => a.localeCompare(b))];
}

function isoDay(value?: string) {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
}

export function TicketForm({
  companies,
  assignees,
  initial,
  submitLabel,
  requireDate,
  onSubmit,
}: {
  companies: { id: string; name: string }[];
  assignees: string[];
  initial?: Partial<TicketDraft>;
  submitLabel: string;
  requireDate?: boolean;
  onSubmit: (draft: TicketDraft) => void;
}) {
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [companyId, setCompanyId] = useState(initial?.companyId ?? companies[0]?.id ?? "");
  const [priority, setPriority] = useState<TicketPriority>(initial?.priority ?? "Medium");
  const [assignee, setAssignee] = useState(initial?.assignee ?? "Unassigned");
  const [slaDue, setSlaDue] = useState(isoDay(initial?.slaDue) || (requireDate ? todayIso() : ""));
  const [status, setStatus] = useState<TicketStatus>(initial?.status ?? "Open");
  const people = useMemo(() => {
    const list = assignees.includes(assignee) || assignee === "Unassigned" ? assignees : [assignee, ...assignees];
    return list;
  }, [assignee, assignees]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!subject.trim() || !companyId) return;
        onSubmit({
          subject: subject.trim(),
          companyId,
          priority,
          assignee,
          slaDue: slaDue || initial?.slaDue || "",
          status,
        });
      }}
    >
      <Field label="Subject">
        <TextInput value={subject} onChange={(event) => setSubject(event.target.value)} required />
      </Field>
      <Field label="Company">
        <TextSelect value={companyId} onChange={(event) => setCompanyId(event.target.value)} required>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Priority">
        <TextSelect value={priority} onChange={(event) => setPriority(event.target.value as TicketPriority)}>
          {TICKET_PRIORITIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Assignee">
        <TextSelect value={assignee} onChange={(event) => setAssignee(event.target.value)}>
          {people.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="SLA Due">
        <TextInput type="date" value={slaDue} onChange={(event) => setSlaDue(event.target.value)} required={requireDate} />
      </Field>
      <Field label="Status">
        <TextSelect value={status} onChange={(event) => setStatus(event.target.value as TicketStatus)}>
          {TICKET_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </TextSelect>
      </Field>
      <button type="submit" className="btn btn-primary">
        {submitLabel}
      </button>
    </form>
  );
}

export function TicketStatusMenu({
  status,
  onChange,
}: {
  status: TicketStatus;
  onChange: (status: TicketStatus) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  function place() {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ top: rect.bottom + 4, left: rect.left });
  }

  function show() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    place();
    setOpen(true);
  }

  function hideSoon() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 160);
  }

  useEffect(() => {
    if (!open) return;
    function onScroll() {
      place();
    }
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="ticket-status-hover"
      onMouseEnter={show}
      onMouseLeave={hideSoon}
      onFocus={show}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node) && !menuRef.current?.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      <StatusPill tone={statusTone(status)}>{status}</StatusPill>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              className="ticket-status-menu is-fixed"
              role="menu"
              aria-label="Change status"
              style={{ top: pos.top, left: pos.left }}
              onMouseEnter={show}
              onMouseLeave={hideSoon}
            >
              {TICKET_STATUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="menuitem"
                  className={item === status ? "is-current" : undefined}
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
