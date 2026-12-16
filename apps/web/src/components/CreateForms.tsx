"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExpenseCreateForm } from "@/components/billing/ExpenseCreateForm";
import { CompanyCreateForm } from "@/components/CompanyCreateForm";
import { ProjectCreateForm } from "@/components/ProjectCreateForm";
import { PortfolioEditForm } from "@/components/ppm/PpmRecordForms";
import { Field, Modal, TextInput, TextSelect, TextTextarea } from "@/components/primitives";
import { TicketForm, ticketAssignees } from "@/components/tickets/TicketForm";
import { activeInstanceId, isDmcInstance } from "@/lib/instances";
import { resolveIdeaObjective } from "@/lib/ppm";
import { taskCategories, taskCategoryValue } from "@/lib/task-categories";
import type { TaskPriority } from "@/lib/types";
import { canCreateKind } from "@/lib/rbac";
import { useAppStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";

export type CreateKind =
  | "company"
  | "contact"
  | "project"
  | "ticket"
  | "task"
  | "expense"
  | "time"
  | "milestone"
  | "idea"
  | "risk"
  | "portfolio"
  | "objective"
  | null;

export function CreateForms({
  kind,
  onClose,
  defaults,
}: {
  kind: CreateKind;
  onClose: () => void;
  defaults?: {
    companyId?: string;
    projectId?: string;
    milestoneId?: string;
    taskId?: string;
    workKind?: "project" | "phase" | "task" | "subtask";
    hours?: number;
    date?: string;
    start?: string;
  };
}) {
  const { user } = useAuth();
  const companies = useAppStore((s) => s.companies);
  const projects = useAppStore((s) => s.projects);
  const team = useAppStore((s) => s.team);
  const tasks = useAppStore((s) => s.tasks);
  const milestones = useAppStore((s) => s.milestones);
  const router = useRouter();
  const createCompany = useAppStore((s) => s.createCompany);
  const createContact = useAppStore((s) => s.createContact);
  const updateContact = useAppStore((s) => s.updateContact);
  const createProject = useAppStore((s) => s.createProject);
  const createTicket = useAppStore((s) => s.createTicket);
  const createTask = useAppStore((s) => s.createTask);
  const createTimeEntry = useAppStore((s) => s.createTimeEntry);
  const createMilestone = useAppStore((s) => s.createMilestone);
  const createExpense = useAppStore((s) => s.createExpense);
  const createIdea = useAppStore((s) => s.createIdea);
  const createRisk = useAppStore((s) => s.createRisk);
  const createPortfolio = useAppStore((s) => s.createPortfolio);
  const createObjective = useAppStore((s) => s.createObjective);
  const objectives = useAppStore((s) => s.objectives);

  const title = useMemo(() => {
    switch (kind) {
      case "company":
        return "New company";
      case "contact":
        return "New contact";
      case "project":
        return "New project";
      case "ticket":
        return "New ticket";
      case "task":
        return "New task";
      case "expense":
        return "New expense";
      case "time":
        return "Log time";
      case "milestone":
        return "New milestone";
      case "idea":
        return "New idea";
      case "risk":
        return "Log risk";
      case "portfolio":
        return "New portfolio";
      case "objective":
        return "New objective";
      default:
        return "";
    }
  }, [kind]);

  if (!kind) return null;
  if (!canCreateKind(user?.role, kind, user?.id)) {
    return (
      <Modal open title="Restricted" onClose={onClose}>
        <p className="text-sm text-[var(--color-muted)]">Your role cannot create this record.</p>
        <button type="button" className="btn btn-primary mt-3" onClick={onClose}>
          Close
        </button>
      </Modal>
    );
  }

  return (
    <Modal open={!!kind} title={title} onClose={onClose} xl={kind === "company" || kind === "expense"} wide={kind === "portfolio" || kind === "project"}>
      {kind === "company" && (
        <CompanyCreateForm
          onCancel={onClose}
          onSubmit={(payload) => {
            const id = createCompany(payload.company);
            payload.newContacts.forEach((contact) => {
              createContact({
                ...contact,
                companyId: id,
                companyName: payload.company.name,
              });
            });
            payload.linkedContactIds.forEach((contactId) => {
              updateContact(contactId, { companyId: id, companyName: payload.company.name });
            });
            onClose();
            router.push(`/app/companies/view/?id=${id}`);
          }}
        />
      )}
      {kind === "contact" && (
        <ContactForm
          companies={companies}
          defaultCompanyId={defaults?.companyId}
          onSubmit={(v) => {
            createContact(v);
            onClose();
          }}
        />
      )}
      {kind === "project" && (
        <ProjectCreateForm
          companies={companies}
          defaultCompanyId={defaults?.companyId}
          onSubmit={(v) => {
            createProject(v);
            onClose();
          }}
        />
      )}
      {kind === "ticket" && (
        <TicketForm
          companies={companies}
          assignees={ticketAssignees(team)}
          initial={{ companyId: defaults?.companyId }}
          submitLabel="Create ticket"
          requireDate
          onSubmit={(draft) => {
            const id = createTicket({
              ...draft,
              projectId: projects.find((project) => project.companyId === draft.companyId)?.id,
            });
            if (id) onClose();
          }}
        />
      )}
      {kind === "task" && (
        <TaskForm
          projects={projects}
          assignees={team.filter((member) => member.active).map((member) => member.name)}
          dmcInstance={isDmcInstance(activeInstanceId())}
          defaultAssignee={user?.name}
          defaultProjectId={defaults?.projectId}
          defaultMilestoneId={defaults?.milestoneId}
          onSubmit={(draft) => {
            const id = createTask(draft);
            if (id) onClose();
          }}
        />
      )}
      {kind === "milestone" && (
        <MilestoneForm
          project={projects.find((row) => row.id === (defaults?.projectId ?? projects[0]?.id))}
          onSubmit={(name, due, start) => {
            if (!defaults?.projectId && !projects[0]) return;
            const id = createMilestone(defaults?.projectId ?? projects[0].id, name, due, { start });
            if (id) onClose();
          }}
        />
      )}
      {kind === "time" && (
        <TimeForm
          projects={projects}
          tasks={tasks}
          milestones={milestones}
          userName={user?.name ?? "Staff"}
          defaultProjectId={defaults?.projectId}
          defaultMilestoneId={defaults?.milestoneId}
          defaultTaskId={defaults?.taskId}
          defaultHours={defaults?.hours}
          defaultDate={defaults?.date}
          defaultStart={defaults?.start}
          onSubmit={(v) => {
            createTimeEntry(v);
            onClose();
          }}
        />
      )}
      {kind === "expense" && (
        <ExpenseCreateForm
          defaultProjectId={defaults?.projectId}
          defaultCompanyId={defaults?.companyId}
          onSubmit={(v, addAnother) => {
            const id = createExpense(v);
            if (!id) return false;
            if (!addAnother) onClose();
          }}
        />
      )}
      {kind === "idea" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const id = createIdea({
              name: String(data.get("name") ?? ""),
              summary: String(data.get("summary") ?? ""),
              submitter: user?.name ?? "Staff",
              requestedBudget: Number(data.get("budget") ?? 0),
              companyId: String(data.get("companyId") || "") || undefined,
              ...resolveIdeaObjective(String(data.get("objective") ?? ""), objectives),
            });
            onClose();
            router.push(`/app/ideas/view/?id=${id}`);
          }}
        >
          <Field label="Name">
            <TextInput name="name" required />
          </Field>
          <Field label="Company">
            <TextSelect name="companyId" defaultValue="">
              <option value="">Internal / unassigned</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </TextSelect>
          </Field>
          <Field label="Objective">
            <TextInput name="objective" placeholder="What outcome does this idea serve?" />
          </Field>
          <Field label="Requested budget">
            <TextInput name="budget" type="number" defaultValue={25000} />
          </Field>
          <Field label="Summary">
            <TextTextarea name="summary" />
          </Field>
          <button type="submit" className="btn btn-primary">
            Submit idea
          </button>
        </form>
      )}
      {kind === "risk" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            createRisk({
              title: String(data.get("title") ?? ""),
              owner: user?.name ?? "PMO",
              projectId: String(data.get("projectId") || "") || undefined,
              probability: String(data.get("probability") ?? "Medium") as "Low" | "Medium" | "High" | "Critical",
              impact: String(data.get("impact") ?? "High") as "Low" | "Medium" | "High" | "Critical",
              mitigation: String(data.get("mitigation") ?? ""),
              due: String(data.get("due") ?? new Date().toISOString().slice(0, 10)),
            });
            onClose();
          }}
        >
          <Field label="Title">
            <TextInput name="title" required />
          </Field>
          <Field label="Project">
            <TextSelect name="projectId" defaultValue={projects[0]?.id}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </TextSelect>
          </Field>
          <Field label="Probability">
            <TextSelect name="probability" defaultValue="Medium">
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </TextSelect>
          </Field>
          <Field label="Impact">
            <TextSelect name="impact" defaultValue="High">
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </TextSelect>
          </Field>
          <Field label="Due">
            <TextInput name="due" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
          </Field>
          <Field label="Mitigation">
            <TextTextarea name="mitigation" />
          </Field>
          <button type="submit" className="btn btn-primary">
            Save risk
          </button>
        </form>
      )}
      {kind === "portfolio" && (
        <PortfolioEditForm
          projects={projects}
          objectives={objectives}
          onSubmit={(values) => {
            const id = createPortfolio({
              ...values,
              owner: values.owner || user?.name || "PMO",
            });
            onClose();
            router.push(`/app/portfolios/view/?id=${id}`);
          }}
        />
      )}
      {kind === "objective" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const id = createObjective({
              name: String(data.get("name") ?? ""),
              owner: user?.name ?? "Dillon Morgan",
              horizon: String(data.get("horizon") ?? "2026 Q4"),
              target: String(data.get("target") ?? "Define target"),
              description: String(data.get("description") ?? ""),
            });
            onClose();
            router.push(`/app/strategy/view/?id=${id}`);
          }}
        >
          <Field label="Name">
            <TextInput name="name" required placeholder="What must be true?" />
          </Field>
          <Field label="Target">
            <TextInput name="target" placeholder="Measurable outcome" />
          </Field>
          <Field label="Horizon">
            <TextInput name="horizon" defaultValue="2026 Q4" />
          </Field>
          <Field label="Description">
            <TextTextarea name="description" />
          </Field>
          <button type="submit" className="btn btn-primary">
            Save objective
          </button>
        </form>
      )}
    </Modal>
  );
}

function ContactForm({
  companies,
  defaultCompanyId,
  onSubmit,
}: {
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
  onSubmit: (v: {
    name: string;
    companyId: string;
    companyName: string;
    title: string;
    email: string;
    phone?: string;
    notes?: string;
    portal: "Enabled" | "Not Invited";
    primary?: boolean;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState(defaultCompanyId ?? companies[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [portal, setPortal] = useState<"Enabled" | "Not Invited">("Not Invited");
  const [primary, setPrimary] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const company = companies.find((c) => c.id === companyId);
        if (!company || !name.trim()) return;
        onSubmit({
          name: name.trim(),
          companyId: company.id,
          companyName: company.name,
          title: title.trim() || "Stakeholder",
          email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
          phone: phone.trim(),
          notes: notes.trim(),
          portal,
          primary,
        });
      }}
    >
      <Field label="Full name">
        <TextInput name="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Company">
        <TextSelect name="companyId" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Role / title">
        <TextInput name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VP Operations" />
      </Field>
      <Field label="Email">
        <TextInput name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Phone">
        <TextInput name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 503 555 0100" />
      </Field>
      <Field label="Portal">
        <TextSelect value={portal} onChange={(e) => setPortal(e.target.value as "Enabled" | "Not Invited")}>
          <option value="Not Invited">Not Invited</option>
          <option value="Enabled">Enabled</option>
        </TextSelect>
      </Field>
      <Field label="Notes">
        <textarea className="field-input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={primary} onChange={(e) => setPrimary(e.target.checked)} />
        Set as primary contact
      </label>
      <button type="submit" className="btn btn-primary">
        Create contact
      </button>
    </form>
  );
}

const TASK_PRIORITIES: TaskPriority[] = ["Critical", "High", "Med", "Low"];

function TaskForm({
  projects,
  assignees,
  dmcInstance,
  defaultAssignee,
  defaultProjectId,
  defaultMilestoneId,
  onSubmit,
}: {
  projects: { id: string; name: string; start: string; due: string }[];
  assignees: string[];
  dmcInstance: boolean;
  defaultAssignee?: string;
  defaultProjectId?: string;
  defaultMilestoneId?: string;
  onSubmit: (v: {
    name: string;
    projectId: string;
    assignee: string;
    due: string;
    start: string;
    milestoneId?: string;
    priority: TaskPriority;
    progress: number;
    category: string;
    notes: string;
    attachmentName?: string;
    estimateHours: number;
  }) => void;
}) {
  const people = useMemo(() => {
    const names = assignees.map((name) => name.trim()).filter(Boolean);
    if (defaultAssignee && !names.includes(defaultAssignee)) names.push(defaultAssignee);
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b));
  }, [assignees, defaultAssignee]);
  const categories = taskCategories(dmcInstance);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? "");
  const project = projects.find((row) => row.id === projectId) ?? projects[0];
  const [start, setStart] = useState(project?.start ?? "");
  const [due, setDue] = useState(project?.due ?? "");
  const [category, setCategory] = useState(categories[0] ?? "Project");
  const [otherCategory, setOtherCategory] = useState("");
  const [progress, setProgress] = useState("0");
  const [priority, setPriority] = useState<TaskPriority>("Med");
  const [assignee, setAssignee] = useState(people.includes(defaultAssignee ?? "") ? defaultAssignee ?? people[0] ?? "" : people[0] ?? "");
  const [notes, setNotes] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !projectId) return;
        const parsed = Math.min(100, Math.max(0, Number(progress) || 0));
        onSubmit({
          name: name.trim(),
          projectId,
          assignee: assignee || "Unassigned",
          start,
          due,
          milestoneId: defaultMilestoneId,
          priority,
          progress: parsed,
          category: taskCategoryValue(category, otherCategory),
          notes: notes.trim(),
          attachmentName: attachmentName || undefined,
          estimateHours: 0,
        });
      }}
    >
      <Field label="Task Name">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Project">
        <TextSelect
          value={projectId}
          onChange={(e) => {
            const nextId = e.target.value;
            setProjectId(nextId);
            const next = projects.find((row) => row.id === nextId);
            if (next) {
              setStart(next.start);
              setDue(next.due);
            }
          }}
          required
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start Date">
          <TextInput type="date" min={project?.start} max={due || project?.due} value={start} onChange={(e) => setStart(e.target.value)} required />
        </Field>
        <Field label="Due Date">
          <TextInput type="date" min={start || project?.start} max={project?.due} value={due} onChange={(e) => setDue(e.target.value)} required />
        </Field>
      </div>
      <Field label="Category">
        <TextSelect value={category} onChange={(e) => setCategory(e.target.value as (typeof categories)[number])}>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </TextSelect>
      </Field>
      {category === "Others" ? (
        <Field label="Other category">
          <TextInput value={otherCategory} onChange={(e) => setOtherCategory(e.target.value)} placeholder="Write a category" required />
        </Field>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Progress">
          <TextInput type="number" min={0} max={100} value={progress} onChange={(e) => setProgress(e.target.value)} />
        </Field>
        <Field label="Priority">
          <TextSelect value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
            {TASK_PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </TextSelect>
        </Field>
      </div>
      <Field label="Assigned To">
        <TextSelect value={assignee} onChange={(e) => setAssignee(e.target.value)} required>
          {people.map((person) => (
            <option key={person} value={person}>
              {person}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Notes">
        <TextTextarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <Field label="Attachment">
        <input
          type="file"
          className="field-input"
          onChange={(e) => setAttachmentName(e.target.files?.[0]?.name ?? "")}
        />
      </Field>
      {attachmentName ? <p className="mb-3 text-xs text-[var(--color-muted)]">{attachmentName}</p> : null}
      <button type="submit" className="btn btn-primary">
        Create task
      </button>
    </form>
  );
}

function MilestoneForm({
  project,
  onSubmit,
}: {
  project?: { id: string; start: string; due: string };
  onSubmit: (name: string, due: string, start: string) => void;
}) {
  const [name, setName] = useState("");
  const [start, setStart] = useState(project?.start ?? "");
  const [due, setDue] = useState(project?.due ?? "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !project) return;
        onSubmit(name.trim(), due, start);
      }}
    >
      <Field label="Milestone name">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date">
          <TextInput type="date" min={project?.start} max={due || project?.due} value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Due date">
          <TextInput type="date" min={start || project?.start} max={project?.due} value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
      <button type="submit" className="btn btn-primary">
        Add milestone
      </button>
    </form>
  );
}

function TimeForm({
  projects,
  tasks,
  milestones,
  userName,
  defaultProjectId,
  defaultMilestoneId,
  defaultTaskId,
  defaultHours,
  defaultDate,
  defaultStart,
  onSubmit,
}: {
  projects: { id: string; name: string }[];
  tasks: { id: string; name: string; projectId: string; milestoneId?: string; parentTaskId?: string }[];
  milestones: { id: string; name: string; projectId: string; kind?: string }[];
  userName: string;
  defaultProjectId?: string;
  defaultMilestoneId?: string;
  defaultTaskId?: string;
  defaultHours?: number;
  defaultDate?: string;
  defaultStart?: string;
  onSubmit: (v: {
    userName: string;
    projectId: string;
    milestoneId?: string;
    taskId?: string;
    workKind?: "project" | "phase" | "task" | "subtask";
    date: string;
    start?: string;
    hours: number;
    billable: boolean;
    note: string;
  }) => void;
}) {
  const seededTask = tasks.find((item) => item.id === defaultTaskId);
  const [projectId, setProjectId] = useState(defaultProjectId ?? seededTask?.projectId ?? projects[0]?.id ?? "");
  const [milestoneId, setMilestoneId] = useState(defaultMilestoneId ?? seededTask?.milestoneId ?? "");
  const [taskId, setTaskId] = useState(seededTask?.parentTaskId ?? defaultTaskId ?? "");
  const [subtaskId, setSubtaskId] = useState(seededTask?.parentTaskId ? seededTask.id : "");
  const [date, setDate] = useState(defaultDate || new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState(defaultStart || "09:00");
  const [hours, setHours] = useState(String(defaultHours && defaultHours > 0 ? defaultHours : 1));
  const [note, setNote] = useState("");
  const [billable, setBillable] = useState(true);
  const phases = milestones.filter((item) => item.projectId === projectId && item.kind === "phase");
  const parentTasks = tasks.filter(
    (item) => item.projectId === projectId && !item.parentTaskId && (!milestoneId || item.milestoneId === milestoneId),
  );
  const subtasks = tasks.filter((item) => item.parentTaskId === taskId);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const chosenTaskId = subtaskId || taskId || undefined;
        const workKind = subtaskId ? "subtask" : taskId ? "task" : milestoneId ? "phase" : "project";
        onSubmit({
          userName,
          projectId,
          milestoneId: milestoneId || undefined,
          taskId: chosenTaskId,
          workKind,
          date,
          start,
          hours: Number(hours) || 0,
          billable,
          note,
        });
      }}
    >
      <Field label="Project">
        <TextSelect
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value);
            setMilestoneId("");
            setTaskId("");
            setSubtaskId("");
          }}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Phase (optional)">
        <TextSelect
          value={milestoneId}
          onChange={(e) => {
            setMilestoneId(e.target.value);
            setTaskId("");
            setSubtaskId("");
          }}
        >
          <option value="">Whole project</option>
          {phases.map((phase) => (
            <option key={phase.id} value={phase.id}>
              {phase.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Task (optional)">
        <TextSelect
          value={taskId}
          onChange={(e) => {
            setTaskId(e.target.value);
            setSubtaskId("");
          }}
        >
          <option value="">No task</option>
          {parentTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Subtask (optional)">
        <TextSelect value={subtaskId} onChange={(e) => setSubtaskId(e.target.value)} disabled={!subtasks.length}>
          <option value="">{subtasks.length ? "No subtask" : "No subtasks on this task"}</option>
          {subtasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <Field label="Date">
        <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Start">
        <TextInput type="time" value={start} onChange={(e) => setStart(e.target.value)} />
      </Field>
      <Field label="Hours">
        <TextInput type="number" step="0.25" min="0.25" value={hours} onChange={(e) => setHours(e.target.value)} />
      </Field>
      <Field label="Note">
        <TextTextarea value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} />
        Billable
      </label>
      <button type="submit" className="btn btn-primary">
        Save time
      </button>
    </form>
  );
}
