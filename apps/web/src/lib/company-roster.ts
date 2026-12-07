import { realCompanyName } from "./accelo";
import { companyKindOf } from "./company-kinds";
import { isOpenProjectStatus } from "./project-lifecycle";
import type { Company, CompanyKind, CompanyStatus, ProjectStatus, TicketStatus } from "./types";

export const COMPANY_LIST_FILTERS = [
  "All Active Companies",
  "Recently Created",
  "Managed By Me",
  "Prospects",
] as const;

export type CompanyListFilter = (typeof COMPANY_LIST_FILTERS)[number];
export type CompanySortKey = "name" | "projects" | "tickets" | "activity" | "created";
export type CompanySortDir = "asc" | "desc";
export type InsightBucket = "Client" | "Consultant" | "Vendor" | "Other";

export const INSIGHT_BUCKETS: InsightBucket[] = ["Client", "Consultant", "Vendor", "Other"];

export const INSIGHT_COLORS: Record<InsightBucket, string> = {
  Client: "#152942",
  Consultant: "#1a4b86",
  Vendor: "#326086",
  Other: "#9bb4cc",
};

export const ROSTER_PAGE_SIZES = [10, 25, 50] as const;

type ProjectCount = { companyId: string; status: ProjectStatus };
type TicketCount = { companyId: string; status: TicketStatus };

export function companyHref(id: string, tab?: string) {
  const base = `/app/companies/view/?id=${encodeURIComponent(id)}`;
  if (!tab || tab === "Overview") return base;
  return `${base}&tab=${encodeURIComponent(tab)}`;
}

export function managerNameMatches(candidate: string, userName?: string) {
  const name = userName?.trim() ?? "";
  const who = candidate.trim();
  if (!name || !who) return false;
  if (who.toLowerCase() === name.toLowerCase()) return true;
  const parts = name.split(/\s+/).filter(Boolean);
  const last = parts.at(-1)?.toLowerCase() ?? "";
  if (last.length > 1 && who.toLowerCase().includes(last)) return true;
  if (parts.length >= 2) {
    const short = `${parts[0][0]}. ${parts.slice(1).join(" ")}`.toLowerCase();
    if (who.toLowerCase() === short) return true;
  }
  return false;
}

export function companyManagedBy(company: Pick<Company, "accountManager" | "accountManagers">, userName?: string) {
  const people = [company.accountManager, ...(company.accountManagers ?? [])].map((name) => name.trim()).filter(Boolean);
  return people.some((person) => managerNameMatches(person, userName));
}

export function companyOpenProjects(company: Pick<Company, "id" | "openProjects">, projects: ProjectCount[]) {
  const related = projects.filter((project) => project.companyId === company.id);
  if (!related.length) return company.openProjects;
  return related.filter((project) => isOpenProjectStatus(project.status)).length;
}

export function companyOpenTickets(company: Pick<Company, "id" | "openTickets">, tickets: TicketCount[]) {
  const related = tickets.filter((ticket) => ticket.companyId === company.id);
  if (!related.length) return company.openTickets;
  return related.filter((ticket) => ticket.status !== "Resolved").length;
}

export function companyRosterMetrics(companies: Company[], projects: ProjectCount[], tickets: TicketCount[]) {
  return {
    total: companies.length,
    active: companies.filter((company) => company.status === "Active").length,
    openProjects: companies.reduce((sum, company) => sum + companyOpenProjects(company, projects), 0),
    openTickets: companies.reduce((sum, company) => sum + companyOpenTickets(company, tickets), 0),
  };
}

export function insightBucket(company: Pick<Company, "companyKind">): InsightBucket {
  const kind = companyKindOf(company);
  if (kind === "Client") return "Client";
  if (kind === "Consultant") return "Consultant";
  if (kind === "Contractor") return "Vendor";
  return "Other";
}

export function sharePercents(values: number[]) {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((value) => (value / total) * 100);
  const floors = raw.map((value) => Math.floor(value));
  let leftover = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);
  const out = [...floors];
  for (let i = 0; i < order.length && leftover > 0; i += 1) {
    out[order[i].index] += 1;
    leftover -= 1;
  }
  return out;
}

export function companyInsights(companies: Array<Pick<Company, "companyKind">>) {
  const counts = INSIGHT_BUCKETS.map((label) => companies.filter((company) => insightBucket(company) === label).length);
  const percents = sharePercents(counts);
  return INSIGHT_BUCKETS.map((label, index) => ({
    label,
    value: counts[index],
    pct: percents[index],
    color: INSIGHT_COLORS[label],
  }));
}

export function companyMatchesQuery(company: Company, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    company.name,
    company.accountManager,
    company.status,
    companyKindOf(company),
    company.industry,
    ...(company.accountManagers ?? []),
    ...(company.tags ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export type CompanyRosterQuery = {
  scope: "chip" | "book";
  chip: CompanyListFilter;
  kind: "all" | CompanyKind;
  status: "all" | CompanyStatus;
  manager: string;
  search: string;
  userName?: string;
};

function passesChip(company: Company, chip: CompanyListFilter, userName?: string) {
  if (chip === "Managed By Me") return companyManagedBy(company, userName);
  if (chip === "Prospects") return company.status === "Prospect";
  if (chip === "Recently Created") return true;
  return company.status === "Active" || company.status === "Overdue Inv.";
}

function managerIs(company: Company, manager: string) {
  if (company.accountManager === manager) return true;
  return (company.accountManagers ?? []).includes(manager);
}

export function filterCompanyRoster(companies: Company[], query: CompanyRosterQuery) {
  return companies.filter((company) => {
    if (query.scope !== "book" && !passesChip(company, query.chip, query.userName)) return false;
    if (query.kind !== "all" && companyKindOf(company) !== query.kind) return false;
    if (query.status !== "all" && company.status !== query.status) return false;
    if (query.manager !== "all" && !managerIs(company, query.manager)) return false;
    return companyMatchesQuery(company, query.search);
  });
}

function stamp(value?: string) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function sortCompanies(
  rows: Company[],
  key: CompanySortKey,
  dir: CompanySortDir,
  counts: Map<string, { projects: number; tickets: number }>,
) {
  const factor = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const named = Number(Boolean(realCompanyName(b.name))) - Number(Boolean(realCompanyName(a.name)));
    if (named) return named;
    let diff = 0;
    if (key === "name") diff = a.name.localeCompare(b.name);
    else if (key === "projects") diff = (counts.get(a.id)?.projects ?? 0) - (counts.get(b.id)?.projects ?? 0);
    else if (key === "tickets") diff = (counts.get(a.id)?.tickets ?? 0) - (counts.get(b.id)?.tickets ?? 0);
    else if (key === "activity") diff = stamp(a.lastActivity) - stamp(b.lastActivity);
    else diff = stamp(a.createdAt) - stamp(b.createdAt);
    if (diff) return diff * factor;
    return a.name.localeCompare(b.name);
  });
}

export function rosterPage(total: number, page: number, pageSize: number) {
  const size = Math.max(1, pageSize);
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = total === 0 ? 0 : (current - 1) * size;
  const end = Math.min(total, start + size);
  return { pages, current, start, end };
}

export function rosterManagers(companies: Company[]) {
  const names = new Set<string>();
  for (const company of companies) {
    if (company.accountManager.trim()) names.add(company.accountManager.trim());
    for (const manager of company.accountManagers ?? []) {
      if (manager.trim()) names.add(manager.trim());
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}
