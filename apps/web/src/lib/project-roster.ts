import { sharePercents } from "./company-roster";
import { filterProjectList, projectDisplayId, projectEarnedValue, projectIsOverdue, type ProjectListFilter } from "./ppm";
import { PROJECT_LIFECYCLE_STATUSES } from "./project-lifecycle";
import type { Project, ProjectStatus } from "./types";

export type ProjectSortKey =
  | "name"
  | "id"
  | "company"
  | "type"
  | "manager"
  | "status"
  | "earned"
  | "budget"
  | "due"
  | "contact"
  | "progress"
  | "start";

export type ProjectSortDir = "asc" | "desc";

export type ProjectInsightLabel = "Active" | "Planning" | "On Hold" | "Overdue" | ProjectStatus;

const INSIGHT_ORDER = ["Active", "Planning", "On Hold", "Overdue", "Draft", "At Risk", "Completed", "Cancelled"] as const;

export const INSIGHT_COLORS: Record<string, string> = {
  Active: "#152942",
  Planning: "#326086",
  "On Hold": "#1a4b86",
  Overdue: "#5c7490",
  Draft: "#c5d4e4",
  "At Risk": "#8eabc8",
  Completed: "#9bb4cc",
  Cancelled: "#d5e0ea",
};

export function projectRosterMetrics(projects: Project[], today: string) {
  return {
    total: projects.length,
    active: projects.filter((project) => project.status === "Active").length,
    onHold: projects.filter((project) => project.status === "On Hold").length,
    overdue: projects.filter((project) => projectIsOverdue(project, today)).length,
  };
}

export function projectInsightLabel(project: Project, today: string) {
  if (projectIsOverdue(project, today)) return "Overdue";
  return project.status;
}

export function projectInsights(projects: Project[], today: string) {
  const present = new Set(projects.map((project) => projectInsightLabel(project, today)));
  const labels = [
    ...INSIGHT_ORDER.filter((label) => present.has(label)),
    ...[...present].filter((label) => !INSIGHT_ORDER.includes(label as (typeof INSIGHT_ORDER)[number])).sort(),
  ];
  const counts = labels.map((label) => projects.filter((project) => projectInsightLabel(project, today) === label).length);
  const percents = sharePercents(counts);
  return labels.map((label, index) => ({
    label,
    value: counts[index],
    pct: percents[index],
    color: INSIGHT_COLORS[label] ?? "#9bb4cc",
  }));
}

export function projectMatchesQuery(project: Project, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    project.name,
    project.companyName,
    project.projectType,
    project.manager,
    project.status,
    projectDisplayId(project),
    project.description,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export type ProjectRosterQuery = {
  scope: "chip" | "book";
  chip: ProjectListFilter;
  companyId: string;
  type: string;
  status: "all" | ProjectStatus;
  manager: string;
  search: string;
  userName?: string;
  today: string;
};

export function filterProjectRoster(projects: Project[], query: ProjectRosterQuery) {
  const base = query.scope === "book"
    ? projects
    : filterProjectList(projects, query.chip, { userName: query.userName, today: query.today });
  return base.filter((project) => {
    if (query.companyId !== "all" && project.companyId !== query.companyId) return false;
    if (query.type !== "all" && project.projectType !== query.type) return false;
    if (query.status !== "all" && project.status !== query.status) return false;
    if (query.manager !== "all" && project.manager !== query.manager) return false;
    return projectMatchesQuery(project, query.search);
  });
}

export function sortProjects(
  rows: Project[],
  key: ProjectSortKey,
  dir: ProjectSortDir,
  contact: Map<string, string>,
) {
  const factor = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    let diff = 0;
    if (key === "name") diff = a.name.localeCompare(b.name);
    else if (key === "id") diff = projectDisplayId(a).localeCompare(projectDisplayId(b), undefined, { numeric: true });
    else if (key === "company") diff = a.companyName.localeCompare(b.companyName);
    else if (key === "type") diff = a.projectType.localeCompare(b.projectType);
    else if (key === "manager") diff = a.manager.localeCompare(b.manager);
    else if (key === "status") diff = a.status.localeCompare(b.status);
    else if (key === "earned") diff = projectEarnedValue(a) - projectEarnedValue(b);
    else if (key === "budget") diff = (a.budgetAmount || 0) - (b.budgetAmount || 0);
    else if (key === "due") diff = (a.due || "").localeCompare(b.due || "");
    else if (key === "contact") diff = (contact.get(a.id) || "").localeCompare(contact.get(b.id) || "");
    else if (key === "progress") diff = a.progress - b.progress;
    else diff = (a.start || "").localeCompare(b.start || "");
    if (diff) return diff * factor;
    return a.name.localeCompare(b.name);
  });
}

export function projectCompanies(projects: Project[]) {
  const map = new Map<string, string>();
  for (const project of projects) {
    if (project.companyId && project.companyName) map.set(project.companyId, project.companyName);
  }
  return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}

export function projectTypes(projects: Project[]) {
  return [...new Set(projects.map((project) => project.projectType).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function projectManagers(projects: Project[]) {
  return [...new Set(projects.map((project) => project.manager.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function projectStatusOptions() {
  return PROJECT_LIFECYCLE_STATUSES;
}

export function rosterPageButtons(current: number, pages: number) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1) as Array<number | "gap">;
  const items: Array<number | "gap"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(pages - 1, current + 1);
  if (start > 2) items.push("gap");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < pages - 1) items.push("gap");
  items.push(pages);
  return items;
}
