import type {
  ActivityItem,
  ActivityType,
  Company,
  CompanyFile,
  Contact,
  Invoice,
  Milestone,
  Project,
  ProjectFile,
  ProjectNote,
  Task,
  TimeEntry,
} from "./types";
import { contactProjects } from "./contacts";
import { todayIso } from "./timesheet";
import { hideSampleRecords, isSampleRecord } from "./workspace-sample";

export const ACTIVITY_TYPES: { id: ActivityType; label: string }[] = [
  { id: "comment", label: "Comments" },
  { id: "status", label: "Status" },
  { id: "task", label: "Tasks" },
  { id: "time", label: "Time" },
  { id: "approval", label: "Approvals" },
  { id: "file", label: "Files" },
  { id: "budget", label: "Budget" },
  { id: "milestone", label: "Milestones" },
  { id: "project", label: "Projects" },
];

export type DateFilter = "all" | "today" | "7d" | "30d";

export const DATE_FILTERS: { id: DateFilter; label: string }[] = [
  { id: "all", label: "All dates" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
];

export function makeActivity(input: {
  companyId?: string;
  projectId?: string;
  type: ActivityType;
  actor: string;
  action: string;
  entityType?: string;
  entityId?: string;
  entityLabel?: string;
  href?: string;
  text?: string;
  id?: string;
  at?: string;
  when?: string;
}): ActivityItem {
  const at = input.at ?? new Date().toISOString();
  const when = input.when ?? formatWhen(at);
  const entity = input.entityLabel ? ` on ${input.entityLabel}` : "";
  return {
    id: input.id ?? `a-${Math.random().toString(36).slice(2, 9)}`,
    companyId: input.companyId,
    projectId: input.projectId,
    type: input.type,
    actor: input.actor,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    entityLabel: input.entityLabel,
    href: input.href,
    at,
    when,
    text: input.text ?? `${input.actor} ${input.action}${entity}.`,
  };
}

export function inferActivityType(text: string): ActivityType {
  const t = text.toLowerCase();
  if (t.includes("logged") && t.includes("h")) return "time";
  if (t.includes("approved") || t.includes("signoff") || t.includes("gate")) return "approval";
  if (t.includes("attachment") || t.includes("uploaded") || t.includes("file")) return "file";
  if (t.includes("budget")) return "budget";
  if (t.includes("milestone") || t.includes("phase") || t.includes("workstream")) return "milestone";
  if (t.includes("task")) return "task";
  if (t.includes("status")) return "status";
  if (t.includes("project")) return "project";
  return "comment";
}

export function normalizeActivity(item: ActivityItem): ActivityItem {
  const type = item.type ?? inferActivityType(item.text);
  const actor = item.actor ?? guessActor(item.text);
  const action = item.action ?? item.text.replace(new RegExp(`^${actor}\\s*`, "i"), "").replace(/\.$/, "");
  const at = item.at || isoFromWhen(item.when) || dateInText(`${action} ${item.text}`) || undefined;
  return {
    ...item,
    type,
    actor,
    action,
    at,
    when: item.when || (at ? at.slice(0, 10) : ""),
    href: item.href ?? defaultHref(item),
  };
}

export function isAutomaticTimeActivity(item: ActivityItem) {
  const body = `${item.action ?? ""} ${item.text ?? ""}`.trim().toLowerCase();
  const label = (item.entityLabel ?? "").trim().toLowerCase();
  if (body.includes("time entry made by")) return true;
  if (body.startsWith("time entry")) return true;
  if (label.startsWith("time entry")) return true;
  return false;
}

export function homeActivityItems(activities: ActivityItem[]) {
  const hideSamples = hideSampleRecords(activities.flatMap((item) => [item.id, item.projectId]));
  return activities
    .filter((item) => {
      if (!item.id || item.id.startsWith("derived-")) return false;
      if (hideSamples && (isSampleRecord(item.id) || isSampleRecord(item.projectId))) return false;
      if (isAutomaticTimeActivity(item)) return false;
      return true;
    })
    .map(normalizeActivity)
    .filter(happenedAlready)
    .sort((a, b) => activityTime(b) - activityTime(a));
}

export function activityTime(item: ActivityItem) {
  const raw = item.at || isoFromWhen(item.when);
  const time = raw ? new Date(raw).getTime() : NaN;
  return Number.isFinite(time) ? time : 0;
}

export function filterActivities(
  items: ActivityItem[],
  type: ActivityType | "all",
  date: DateFilter,
) {
  const start = dateStart(date);
  return items.filter((item) => {
    if (type !== "all" && item.type !== type) return false;
    if (start && activityTime(item) < start) return false;
    return true;
  });
}

export function composeActivityFeed({
  companyId,
  projectId,
  activities,
  projects,
  tasks,
  timeEntries,
  milestones,
  invoices = [],
  company,
}: {
  companyId?: string;
  projectId?: string;
  activities: ActivityItem[];
  projects: Project[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  milestones: Milestone[];
  invoices?: Invoice[];
  company?: Company;
}): ActivityItem[] {
  const scopedProjects = projects.filter((p) => {
    if (projectId) return p.id === projectId;
    if (companyId) return p.companyId === companyId;
    return true;
  });
  const projectIds = new Set(scopedProjects.map((p) => p.id));
  const stored = activities
    .filter((a) => {
      if (projectId) return a.projectId === projectId;
      if (companyId) return a.companyId === companyId || (!!a.projectId && projectIds.has(a.projectId));
      return true;
    })
    .map(normalizeActivity);

  const covered = new Set<string>();
  for (const event of stored) {
    for (const key of activityKeys(event)) covered.add(key);
  }
  const derived: ActivityItem[] = [];

  function add(item: ActivityItem) {
    const keys = activityKeys(item);
    if (keys.some((key) => covered.has(key))) return;
    keys.forEach((key) => covered.add(key));
    derived.push(item);
  }

  for (const project of scopedProjects) {
    for (const file of project.files) {
      add(
        makeActivity({
          id: `derived-file-${project.id}-${file.id}`,
          type: "file",
          actor: project.manager,
          action: "uploaded a file",
          companyId: project.companyId,
          projectId: project.id,
          entityType: "file",
          entityId: file.id,
          entityLabel: file.name,
          href: `/app/projects/view/?id=${project.id}`,
          at: `${project.start}T10:00:00`,
          when: formatWhen(`${project.start}T10:00:00`),
        }),
      );
    }
    for (const note of project.notes) {
      add(
        makeActivity({
          id: `derived-note-${note.id}`,
          type: "comment",
          actor: note.author,
          action: note.body,
          companyId: project.companyId,
          projectId: project.id,
          entityType: "note",
          entityId: note.id,
          entityLabel: project.name,
          href: `/app/projects/view/?id=${project.id}`,
          at: isoFromWhen(note.createdAt) || dateInText(note.body),
          when: note.createdAt || dateInText(note.body).slice(0, 10),
        }),
      );
    }
  }

  const scopedTime = timeEntries.filter((t) => projectIds.has(t.projectId));
  for (const entry of scopedTime) {
    const project = scopedProjects.find((p) => p.id === entry.projectId);
    add(
      makeActivity({
        id: `derived-time-${entry.id}`,
        type: "time",
        actor: entry.userName,
        action: `logged ${entry.hours}h`,
        companyId: project?.companyId,
        projectId: entry.projectId,
        entityType: entry.taskId ? "task" : "project",
        entityId: entry.id,
        entityLabel: entry.taskName ?? entry.projectName,
        href: `/app/projects/view/?id=${entry.projectId}`,
        at: `${entry.date}T12:00:00`,
        when: formatWhen(`${entry.date}T12:00:00`),
        text: `${entry.userName} logged ${entry.hours}h on ${entry.projectName}.`,
      }),
    );
    if (entry.status === "Approved") {
      add(
        makeActivity({
          id: `derived-time-approval-${entry.id}`,
          type: "approval",
          actor: project?.manager ?? "PM",
          action: "approved time",
          companyId: project?.companyId,
          projectId: entry.projectId,
          entityType: "time",
          entityId: entry.id,
          entityLabel: `${entry.hours}h · ${entry.projectName}`,
          href: "/app/timesheets",
          at: `${entry.date}T16:00:00`,
          when: formatWhen(`${entry.date}T16:00:00`),
        }),
      );
    }
  }

  const scopedMilestones = milestones.filter((m) => projectIds.has(m.projectId));
  for (const milestone of scopedMilestones) {
    const project = scopedProjects.find((p) => p.id === milestone.projectId);
    add(
      makeActivity({
        id: `derived-ms-${milestone.id}`,
        type: "milestone",
        actor: project?.manager ?? "PM",
        action: milestone.status === "Not Started" ? "added a milestone" : `updated milestone to ${milestone.status}`,
        companyId: project?.companyId,
        projectId: milestone.projectId,
        entityType: "milestone",
        entityId: milestone.id,
        entityLabel: milestone.name,
        href: `/app/projects/view/?id=${milestone.projectId}`,
        at: `${milestone.start}T09:00:00`,
        when: formatWhen(`${milestone.start}T09:00:00`),
      }),
    );
    if (milestone.status === "Approved") {
      add(
        makeActivity({
          id: `derived-ms-approval-${milestone.id}`,
          type: "approval",
          actor: project?.manager ?? "PM",
          action: "approved milestone",
          companyId: project?.companyId,
          projectId: milestone.projectId,
          entityType: "milestone",
          entityId: milestone.id,
          entityLabel: milestone.name,
          href: `/app/projects/view/?id=${milestone.projectId}`,
          at: `${milestone.due}T15:00:00`,
          when: formatWhen(`${milestone.due}T15:00:00`),
        }),
      );
    }
  }

  if (company && !projectId) {
    for (const item of collectCompanyFileEvents(company)) add(item);
  }

  for (const invoice of invoices) {
    if (invoice.status === "Draft") continue;
    if (projectId && invoice.projectId !== projectId) continue;
    if (companyId && invoice.companyId !== companyId) continue;
    const stamp = invoice.raised || invoice.due;
    if (!stamp) continue;
    add(
      makeActivity({
        id: `derived-invoice-${invoice.id}`,
        type: "status",
        actor: invoice.owner || invoice.creator || "Finance",
        action: `${invoice.status.toLowerCase()} ${invoice.number}`,
        companyId: invoice.companyId,
        projectId: invoice.projectId,
        entityType: "invoice",
        entityId: invoice.id,
        entityLabel: invoice.companyName,
        href: "/app/billing",
        at: `${stamp}T11:00:00`,
        when: formatWhen(`${stamp}T11:00:00`),
        text: `${invoice.owner || invoice.creator || "Finance"} ${invoice.status.toLowerCase()} ${invoice.number}.`,
      }),
    );
  }

  const scopedTasks = tasks.filter((t) => projectIds.has(t.projectId));
  for (const task of scopedTasks.filter((t) => t.status === "Done" || t.status === "In Progress" || t.status === "Review")) {
    const project = scopedProjects.find((p) => p.id === task.projectId);
    add(
      makeActivity({
        id: `derived-task-${task.id}`,
        type: "task",
        actor: task.assignee,
        action: `moved task to ${task.status}`,
        companyId: project?.companyId,
        projectId: task.projectId,
        entityType: "task",
        entityId: task.id,
        entityLabel: task.name,
        href: `/app/projects/view/?id=${task.projectId}`,
        at: `${task.start}T14:00:00`,
        when: formatWhen(`${task.start}T14:00:00`),
      }),
    );
  }

  return [...stored, ...derived].filter(happenedAlready).sort((a, b) => activityTime(b) - activityTime(a));
}

export function composeContactFeed({
  contact,
  activities,
  projects,
  tasks,
  timeEntries,
  milestones,
  company,
}: {
  contact: Contact;
  activities: ActivityItem[];
  projects: Project[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  milestones: Milestone[];
  company?: Company;
}): ActivityItem[] {
  const companyFeed = composeActivityFeed({
    companyId: contact.companyId,
    activities,
    projects,
    tasks,
    timeEntries,
    milestones,
    company,
  });
  const linkedIds = new Set(contactProjects(contact, projects).map((p) => p.id));
  const name = contact.name.toLowerCase();
  const related = companyFeed.filter((item) => {
    if (item.entityType === "contact" && item.entityId === contact.id) return true;
    if (item.projectId && linkedIds.has(item.projectId)) return true;
    const blob = `${item.actor ?? ""} ${item.action ?? ""} ${item.text} ${item.entityLabel ?? ""}`.toLowerCase();
    return blob.includes(name);
  });
  const notes = (contact.noteItems ?? []).map((note) =>
    makeActivity({
      id: `derived-cnote-${note.id}`,
      type: "comment",
      actor: note.author,
      action: note.body,
      companyId: contact.companyId,
      entityType: "contact",
      entityId: contact.id,
      entityLabel: contact.name,
      href: `/app/contacts/view/?id=${contact.id}`,
      when: note.createdAt,
    }),
  );
  const covered = new Set<string>();
  const merged: ActivityItem[] = [];
  for (const item of [...notes, ...related].sort((a, b) => activityTime(b) - activityTime(a))) {
    const keys = activityKeys(item);
    if (keys.some((key) => covered.has(key))) continue;
    keys.forEach((key) => covered.add(key));
    merged.push(item);
  }
  return merged.filter(happenedAlready);
}

export function composeCompanyFiles(company: Company | undefined): { files: CompanyFile[]; company?: Company } {
  return { files: company?.files ?? [], company };
}

export function collectCompanyFileEvents(company: Company | undefined): ActivityItem[] {
  if (!company) return [];
  return (company.files ?? []).map((file: ProjectFile | CompanyFile) =>
    makeActivity({
      id: `derived-cfile-${company.id}-${file.id}`,
      type: "file",
      actor: company.accountManager,
      action: "uploaded a file",
      companyId: company.id,
      entityType: "file",
      entityId: file.id,
      entityLabel: file.name,
      href: `/app/companies/view/?id=${company.id}`,
      at: company.createdAt ? `${company.createdAt}T11:00:00` : undefined,
    }),
  );
}

function activityKeys(item: ActivityItem) {
  const keys = [`${item.type}:${item.entityId ?? item.id}:${item.action}`];
  if (item.type === "comment") {
    keys.push(`comment:${item.projectId ?? item.companyId ?? ""}:${item.actor}:${item.action}`);
  }
  return keys;
}

function guessActor(text: string) {
  const match = text.match(/^([A-Z][a-z]+(?:\s[A-Z]\.?\s[A-Z][a-z]+)?|[A-Z]\.\s[A-Z][a-z]+)/);
  return match?.[1] ?? "Staff";
}

function defaultHref(item: ActivityItem) {
  if (item.projectId) return `/app/projects/view/?id=${item.projectId}`;
  if (item.companyId) return `/app/companies/view/?id=${item.companyId}`;
  return undefined;
}

export function formatRecordStamp(value: string | undefined) {
  if (!value) return "";
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!match) return trimmed;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hasTime = match[4] != null;
  const date = new Date(year, month, day, hasTime ? Number(match[4]) : 12, hasTime ? Number(match[5]) : 0);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayStart = new Date(year, month, day).getTime();
  const clock = date.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" });
  if (dayStart === start) return hasTime ? `Today, ${clock}` : "Today";
  if (dayStart === start - 86400000) return hasTime ? `Yesterday, ${clock}` : "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatWhen(iso: string) {
  return formatRecordStamp(iso);
}

export function isFutureStamp(value: string | undefined) {
  if (!value) return false;
  const match = value.trim().match(/(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}` > todayIso();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return false;
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${parsed.getFullYear()}-${month}-${day}` > todayIso();
}

function happenedAlready(item: ActivityItem) {
  return !isFutureStamp(item.at || item.when);
}

function isoFromWhen(when: string) {
  const value = when.trim();
  if (!value) return "";
  if (/today/i.test(value)) return new Date().toISOString();
  if (/yesterday/i.test(value)) return new Date(Date.now() - 86400000).toISOString();
  const embedded = dateInText(value);
  if (embedded) return embedded;
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime()) && /\d{4}|,/.test(value)) return parsed.toISOString();
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const idx = months.findIndex((m) => value.toLowerCase().includes(m));
  if (idx >= 0) {
    const day = Number((value.match(/\d{1,2}/) ?? ["1"])[0]);
    return new Date(2026, idx, day, 12, 0, 0).toISOString();
  }
  return "";
}

function dateInText(text: string) {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}T12:00:00`;
  const us = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (!us) return "";
  const month = Number(us[1]);
  const day = Number(us[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${us[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00:00`;
}

function dateStart(filter: DateFilter) {
  if (filter === "all") return 0;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (filter === "today") return start;
  if (filter === "7d") return start - 6 * 86400000;
  return start - 29 * 86400000;
}
