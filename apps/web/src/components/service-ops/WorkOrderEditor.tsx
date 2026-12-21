"use client";

import { useMemo, useState } from "react";
import { Field, Modal, TextInput, TextSelect, TextTextarea } from "@/components/ui";
import { WORK_ORDER_ACTIVITIES, WORK_ORDER_PRIORITIES } from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";

export function WorkOrderEditor({
  open,
  onClose,
  projectId,
  companyId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  companyId?: string;
  onCreated?: (id: string) => void;
}) {
  const companies = useAppStore((s) => s.companies);
  const projects = useAppStore((s) => s.projects);
  const team = useAppStore((s) => s.team);
  const createWorkOrder = useAppStore((s) => s.createWorkOrder);
  const people = team.filter((member) => member.active && member.role !== "client");
  const [project, setProject] = useState(projectId ?? "");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState(companyId ?? companies[0]?.id ?? "");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [scheduled, setScheduled] = useState(new Date().toISOString().slice(0, 10));
  const [scheduledTime, setScheduledTime] = useState("08:00");
  const [hours, setHours] = useState("2");
  const [activity, setActivity] = useState<(typeof WORK_ORDER_ACTIVITIES)[number]>("Medium");
  const [priority, setPriority] = useState<(typeof WORK_ORDER_PRIORITIES)[number]>("Medium");
  const [approver, setApprover] = useState("");
  const [crew, setCrew] = useState<string[]>([]);

  const projectOptions = useMemo(
    () => projects.filter((row) => !company || row.companyId === company),
    [projects, company],
  );

  function submit() {
    if (!title.trim() || !company) return;
    const id = createWorkOrder({
      title,
      companyId: company,
      assignee: crew[0] ?? "",
      assigneeNames: crew,
      priority,
      scheduled,
      scheduledTime,
      notes,
      projectId: project || undefined,
      location,
      estimatedHours: Number(hours) || 2,
      activity,
      approver: approver || undefined,
    });
    if (!id) return;
    setTitle("");
    setNotes("");
    setLocation("");
    setCrew([]);
    onCreated?.(id);
    onClose();
  }

  return (
    <Modal open={open} title="New Work Order" onClose={onClose}>
      <p className="mb-3 text-sm text-[var(--color-muted)]">The visit lands on the schedule and stays tied to the project you pick.</p>
      <Field label="Project">
        <TextSelect
          value={project}
          onChange={(e) => {
            const next = e.target.value;
            setProject(next);
            const match = projects.find((row) => row.id === next);
            if (match) setCompany(match.companyId);
          }}
        >
          <option value="">None</option>
          {projectOptions.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Title" required>
        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Lawn mowing and trimming" />
      </Field>
      <Field label="Customer" required>
        <TextSelect value={company} onChange={(e) => setCompany(e.target.value)}>
          <option value="">Select customer...</option>
          {companies.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Location">
        <TextInput value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Job site address" />
      </Field>
      <Field label="Description">
        <TextTextarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional details about the work order..." />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Scheduled Date" required>
          <TextInput type="date" value={scheduled} onChange={(e) => setScheduled(e.target.value)} />
        </Field>
        <Field label="Scheduled Time">
          <TextInput type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} />
        </Field>
        <Field label="Estimated Duration (hours)">
          <TextInput type="number" min="0.5" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} />
        </Field>
        <Field label="Activity Level">
          <TextSelect value={activity} onChange={(e) => setActivity(e.target.value as typeof activity)}>
            {WORK_ORDER_ACTIVITIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </TextSelect>
        </Field>
        <Field label="Priority">
          <TextSelect value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>
            {WORK_ORDER_PRIORITIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </TextSelect>
        </Field>
        <Field label="Approver">
          <TextSelect value={approver} onChange={(e) => setApprover(e.target.value)}>
            <option value="">No approval</option>
            {people.map((member) => (
              <option key={member.id} value={member.name}>
                {member.name}
              </option>
            ))}
          </TextSelect>
        </Field>
      </div>
      <div className="mt-3">
        <div className="mb-2 text-sm font-medium">Assign to People</div>
        <div className="flex flex-wrap gap-2">
          {people.map((member) => {
            const on = crew.includes(member.name);
            return (
              <button
                key={member.id}
                type="button"
                className={on ? "filter-chip active" : "filter-chip"}
                onClick={() => setCrew((current) => (on ? current.filter((name) => name !== member.name) : [...current, member.name]))}
              >
                {member.firstName || member.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={submit}>
          Create Work Order
        </button>
      </div>
    </Modal>
  );
}
