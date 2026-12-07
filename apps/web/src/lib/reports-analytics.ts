import { isOpenProjectStatus } from "./project-lifecycle";
import { projectWorkspaceHref } from "./project-tabs";
import type {
  Expense,
  Invoice,
  IssueItem,
  Milestone,
  Project,
  ReportCategory,
  ReportSchedule,
  ReportSource,
  ResourceAllocation,
  RiskItem,
  TeamMember,
  Ticket,
  TimeEntry,
} from "./types";

export type PortfolioBucket = "On Track" | "On Hold" | "Completed" | "Not Started" | "Overdue" | "Other";
export type MilestoneBucket = "Completed" | "In Progress" | "At Risk" | "Overdue" | "Not Started";
export type RiskLevelLabel = "High" | "Medium" | "Low";

export type ReportsInput = {
  today: string;
  from: string;
  to: string;
  projectId: string;
  companyId: string;
  projectType: string;
  projects: Project[];
  milestones: Milestone[];
  timeEntries: TimeEntry[];
  expenses: Expense[];
  invoices: Invoice[];
  tickets: Ticket[];
  risks: RiskItem[];
  issues: IssueItem[];
  allocations: ResourceAllocation[];
  team: TeamMember[];
};

export type PortfolioSlice = { id: PortfolioBucket; count: number; pct: number };
export type MilestoneSlice = { id: MilestoneBucket; count: number; pct: number };
export type ResourceRow = { id: string; name: string; hours: number; allocationPct: number; projects: number };
export type MonthPoint = { key: string; label: string; hours: number; pct: number };
export type RiskRow = {
  id: string;
  title: string;
  level: RiskLevelLabel;
  detail: string;
  href: string;
};
export type MilestoneRow = {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  due: string;
  status: string;
  bucket: MilestoneBucket;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PORTFOLIO_ORDER: PortfolioBucket[] = ["On Track", "On Hold", "Completed", "Not Started", "Overdue", "Other"];
const MILESTONE_ORDER: MilestoneBucket[] = ["Completed", "In Progress", "At Risk", "Overdue", "Not Started"];

export const BUILT_IN_REPORTS: {
  id: string;
  name: string;
  category: ReportCategory;
  schedule: ReportSchedule;
  source: ReportSource;
}[] = [
  { id: "portfolio-performance", name: "Portfolio performance", category: "Portfolio", schedule: "Weekly", source: "projects" },
  { id: "budget-vs-actual", name: "Budget vs. actual", category: "Financial", schedule: "Monthly", source: "projects" },
  { id: "resource-utilization", name: "Resource utilization", category: "Resource", schedule: "Weekly", source: "resources" },
  { id: "project-health", name: "Project health", category: "Project", schedule: "Weekly", source: "projects" },
  { id: "milestone-status", name: "Milestone status", category: "Project", schedule: "Weekly", source: "milestones" },
  { id: "open-risks", name: "Open risks and issues", category: "Portfolio", schedule: "Weekly", source: "risks" },
  { id: "profitability", name: "Profitability", category: "Financial", schedule: "Monthly", source: "invoices" },
  { id: "time-and-expenses", name: "Time and expenses", category: "Resource", schedule: "Weekly", source: "time" },
  { id: "tickets", name: "Tickets", category: "Project", schedule: "Weekly", source: "tickets" },
];

export const REPORT_CATEGORIES = ["All", "Portfolio", "Project", "Financial", "Resource", "Custom"] as const;

function day(value: string | undefined) {
  return (value || "").slice(0, 10);
}

function inRange(value: string | undefined, from: string, to: string) {
  const date = day(value);
  return Boolean(date) && date >= from && date <= to;
}

function overlaps(start: string | undefined, end: string | undefined, from: string, to: string) {
  const a = day(start) || day(end);
  const b = day(end) || day(start);
  if (!a && !b) return true;
  return a <= to && b >= from;
}

export function portfolioBucket(project: Project, today: string): PortfolioBucket {
  if (project.status === "Completed") return "Completed";
  if (project.status === "Cancelled") return "Other";
  if (project.status === "On Hold") return "On Hold";
  if (project.status === "Draft" || project.status === "Planning") return "Not Started";
  if (project.status === "At Risk" || (project.due && day(project.due) < today)) return "Overdue";
  return "On Track";
}

function milestoneBucket(row: Milestone, today: string): MilestoneBucket {
  if (row.status === "Approved") return "Completed";
  if (row.due && day(row.due) < today) return "Overdue";
  if (row.status === "Awaiting Signoff") return "At Risk";
  if (row.due && day(row.due) <= addDays(today, 7)) return "At Risk";
  if (row.status === "In Progress") return "In Progress";
  return "Not Started";
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${dayOfMonth}`;
}

function levelOf(value: string | undefined): RiskLevelLabel {
  if (value === "Critical" || value === "High") return "High";
  if (value === "Medium") return "Medium";
  return "Low";
}

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function monthLabel(key: string) {
  const month = Number(key.slice(5, 7));
  return MONTHS[month - 1] || key;
}

function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function daysInMonth(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

export function reportRangePresets(today: string) {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const monthKeyValue = today.slice(0, 7);
  const quarterStart = Math.floor((month - 1) / 3) * 3 + 1;
  const quarterEnd = quarterStart + 2;
  const quarterFrom = `${year}-${String(quarterStart).padStart(2, "0")}-01`;
  const quarterTo = `${year}-${String(quarterEnd).padStart(2, "0")}-${String(daysInMonth(`${year}-${String(quarterEnd).padStart(2, "0")}`)).padStart(2, "0")}`;
  return [
    { id: "month", label: "This month", from: `${monthKeyValue}-01`, to: `${monthKeyValue}-${String(daysInMonth(monthKeyValue)).padStart(2, "0")}` },
    { id: "quarter", label: "This quarter", from: quarterFrom, to: quarterTo },
    { id: "year", label: "This year", from: `${year}-01-01`, to: `${year}-12-31` },
    { id: "all", label: "All dates", from: "2000-01-01", to: "2099-12-31" },
  ];
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${dayOfMonth}`;
}

export function previousRange(from: string, to: string) {
  const start = new Date(`${from}T12:00:00`);
  const end = new Date(`${to}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return { from, to };
  }
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const priorEnd = new Date(start);
  priorEnd.setDate(priorEnd.getDate() - 1);
  const priorStart = new Date(priorEnd);
  priorStart.setDate(priorStart.getDate() - (days - 1));
  return { from: isoDate(priorStart), to: isoDate(priorEnd) };
}

export function periodDelta(current: number, prior: number) {
  if (prior <= 0) return current === 0 ? 0 : null;
  return Math.round(((current - prior) / prior) * 100);
}

export function formatReportRange(from: string, to: string) {
  const label = (iso: string) => {
    const date = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };
  if (from <= "2000-01-01" && to >= "2099-01-01") return "All dates";
  return `${label(from)} to ${label(to)}`;
}

function includedProjects(input: ReportsInput) {
  return input.projects.filter((project) => {
    if (input.companyId !== "all" && project.companyId !== input.companyId) return false;
    if (input.projectId !== "all" && project.id !== input.projectId) return false;
    if (input.projectType !== "all" && (project.projectType || "Unset") !== input.projectType) return false;
    if (isOpenProjectStatus(project.status)) return true;
    return overlaps(project.start, project.due, input.from, input.to);
  });
}

function slices<T extends string>(order: T[], counts: Map<T, number>, total: number) {
  return order
    .map((id) => {
      const count = counts.get(id) ?? 0;
      return { id, count, pct: total ? Math.round((count / total) * 100) : 0 };
    })
    .filter((row) => row.count > 0 || order.includes(row.id));
}

export function buildReportsSnapshot(input: ReportsInput) {
  const projects = includedProjects(input);
  const ids = new Set(projects.map((project) => project.id));
  const bucketCounts = new Map<PortfolioBucket, number>();
  for (const project of projects) {
    const bucket = portfolioBucket(project, input.today);
    bucketCounts.set(bucket, (bucketCounts.get(bucket) ?? 0) + 1);
  }
  const onTrack = bucketCounts.get("On Track") ?? 0;
  const completed = bucketCounts.get("Completed") ?? 0;
  const other = projects.length - onTrack - completed;

  const budget = projects.reduce((sum, project) => sum + (project.budgetAmount || 0), 0);
  const earned = projects.reduce((sum, project) => sum + (project.earnedAmount || 0), 0);
  const earnedIds = new Set(projects.filter((project) => (project.earnedAmount || 0) > 0).map((project) => project.id));
  const rateFor = (name: string) => input.team.find((member) => member.name === name)?.costRate ?? 0;
  const loggedEntries = input.timeEntries.filter(
    (entry) => ids.has(entry.projectId) && entry.status !== "Rejected" && inRange(entry.date, input.from, input.to),
  );
  const labor = loggedEntries.reduce((sum, entry) => {
    if (earnedIds.has(entry.projectId)) return sum;
    return sum + entry.hours * rateFor(entry.userName);
  }, 0);
  const expenseSpend = input.expenses
    .filter((expense) => ids.has(expense.projectId) && expense.status === "Approved" && !earnedIds.has(expense.projectId) && inRange(expense.date, input.from, input.to))
    .reduce((sum, expense) => sum + expense.amount, 0);
  const spent = earned + labor + expenseSpend;
  const spendBasis: "earned" | "cost" = earned > 0 ? "earned" : "cost";
  const remaining = budget - spent;
  const spentPct = budget > 0 ? Math.round((spent / budget) * 100) : 0;

  const people = new Map<string, ResourceRow>();
  const touch = (key: string, name: string) => {
    const current = people.get(key) ?? { id: key, name, hours: 0, allocationPct: 0, projects: 0 };
    current.name = name || current.name;
    people.set(key, current);
    return current;
  };
  for (const project of projects) {
    if (!isOpenProjectStatus(project.status) || !project.manager) continue;
    const row = touch(`name:${project.manager}`, project.manager);
    row.projects += 1;
  }
  for (const entry of loggedEntries) {
    const row = touch(`name:${entry.userName}`, entry.userName);
    row.hours += entry.hours;
  }
  for (const allocation of input.allocations) {
    if (!ids.has(allocation.projectId) || !overlaps(allocation.start, allocation.end, input.from, input.to)) continue;
    const row = touch(allocation.memberId || `name:${allocation.memberName}`, allocation.memberName);
    row.allocationPct += allocation.allocationPct;
    row.projects += 1;
  }
  const resources = [...people.values()].sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  const loggedHours = loggedEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const fromDate = new Date(`${input.from}T12:00:00`);
  const toDate = new Date(`${(input.to < input.today ? input.to : input.today)}T12:00:00`);
  const spanDays = Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())
    ? 7
    : Math.max(1, Math.round((toDate.getTime() - fromDate.getTime()) / 86400000) + 1);
  const weeks = Math.max(1, spanDays / 7);
  const capacity = resources.length * 40 * weeks;
  let utilization = 0;
  let utilBasis: "logged" | "allocated" | "empty" = "empty";
  if (loggedHours > 0 && capacity > 0) {
    utilization = Math.round((loggedHours / capacity) * 100);
    utilBasis = "logged";
  } else if (resources.some((row) => row.allocationPct > 0)) {
    const allocated = resources.filter((row) => row.allocationPct > 0);
    utilization = Math.round(allocated.reduce((sum, row) => sum + row.allocationPct, 0) / allocated.length);
    utilBasis = "allocated";
  }

  const endKey = monthKey(input.to < input.today ? input.to : input.today);
  let startKey = monthKey(input.from);
  if (startKey < shiftMonth(endKey, -11)) startKey = shiftMonth(endKey, -11);
  const trend: MonthPoint[] = [];
  for (let key = startKey; key <= endKey; key = shiftMonth(key, 1)) {
    const hours = loggedEntries.filter((entry) => monthKey(entry.date) === key).reduce((sum, entry) => sum + entry.hours, 0);
    const monthCapacity = resources.length * 40 * (daysInMonth(key) / 7);
    trend.push({ key, label: monthLabel(key), hours, pct: monthCapacity ? Math.round((hours / monthCapacity) * 100) : 0 });
    if (trend.length > 18) break;
  }

  const schedulePct = projects.length
    ? Math.round((projects.filter((project) => portfolioBucket(project, input.today) !== "Overdue").length / projects.length) * 100)
    : 0;
  const scopePct = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + (project.progress || 0), 0) / projects.length)
    : 0;

  const milestoneRows: MilestoneRow[] = input.milestones
    .filter((row) => ids.has(row.projectId))
    .map((row) => ({
      id: row.id,
      name: row.name,
      projectId: row.projectId,
      projectName: projects.find((project) => project.id === row.projectId)?.name || "Project",
      due: row.due,
      status: row.status,
      bucket: milestoneBucket(row, input.today),
    }));
  const milestoneCounts = new Map<MilestoneBucket, number>();
  for (const row of milestoneRows) milestoneCounts.set(row.bucket, (milestoneCounts.get(row.bucket) ?? 0) + 1);
  const overdueList = milestoneRows.filter((row) => row.bucket === "Overdue");

  const risks: RiskRow[] = [
    ...input.risks
      .filter((row) => row.status !== "Closed" && (!row.projectId || ids.has(row.projectId)))
      .map((row) => ({
        id: row.id,
        title: row.title,
        level: levelOf(row.impact),
        detail: projects.find((project) => project.id === row.projectId)?.name || "Portfolio",
        href: row.projectId ? projectWorkspaceHref(row.projectId) : "/app/risks",
      })),
    ...input.issues
      .filter((row) => row.status !== "Resolved" && ids.has(row.projectId))
      .map((row) => ({
        id: row.id,
        title: row.title,
        level: levelOf(row.severity),
        detail: projects.find((project) => project.id === row.projectId)?.name || "Project",
        href: projectWorkspaceHref(row.projectId),
      })),
  ].sort((a, b) => ["High", "Medium", "Low"].indexOf(a.level) - ["High", "Medium", "Low"].indexOf(b.level));

  const invoices = input.invoices.filter((invoice) => {
    if (input.companyId !== "all" && invoice.companyId !== input.companyId) return false;
    if (invoice.projectId && !ids.has(invoice.projectId)) return false;
    if (input.projectId !== "all" && invoice.projectId !== input.projectId) return false;
    return inRange(invoice.raised || invoice.due, input.from, input.to);
  });
  const tickets = input.tickets.filter((ticket) => {
    if (input.companyId !== "all" && ticket.companyId !== input.companyId) return false;
    if (ticket.projectId && !ids.has(ticket.projectId)) return false;
    return true;
  });

  return {
    projects,
    totalProjects: projects.length,
    onTrack,
    completed,
    other,
    buckets: slices(PORTFOLIO_ORDER, bucketCounts, projects.length).filter((row) => row.count > 0),
    budget,
    spent,
    remaining,
    spentPct,
    spendBasis,
    resources,
    activeResources: resources.length,
    loggedHours,
    utilization,
    utilBasis,
    trend,
    schedulePct,
    scopePct,
    milestones: milestoneRows,
    milestoneTotal: milestoneRows.length,
    milestoneBuckets: slices(MILESTONE_ORDER, milestoneCounts, milestoneRows.length).filter((row) => row.count > 0),
    overdueMilestones: overdueList.length,
    overdueProjects: new Set(overdueList.map((row) => row.projectId)).size,
    risks,
    invoices,
    tickets,
    loggedEntries,
  };
}

export type ReportsSnapshot = ReturnType<typeof buildReportsSnapshot>;

export function reportExportRows(source: ReportSource, snapshot: ReportsSnapshot, showMoney: boolean) {
  const moneyCell = (value: number) => (showMoney ? value : "Hidden");
  if (source === "milestones") {
    return snapshot.milestones.map((row) => ({
      milestone: row.name,
      project: row.projectName,
      status: row.status,
      group: row.bucket,
      due: row.due || "",
    }));
  }
  if (source === "resources") {
    return snapshot.resources.map((row) => ({
      person: row.name,
      hours: Number(row.hours.toFixed(2)),
      allocation: row.allocationPct,
      projects: row.projects,
    }));
  }
  if (source === "time") {
    return snapshot.loggedEntries.map((row) => ({
      person: row.userName,
      project: row.projectName,
      date: row.date,
      hours: row.hours,
      status: row.status,
    }));
  }
  if (source === "invoices") {
    return snapshot.invoices.map((row) => ({
      number: row.number,
      company: row.companyName,
      status: row.status,
      amount: moneyCell(row.amount),
      raised: row.raised || "",
      due: row.due || "",
    }));
  }
  if (source === "risks") {
    return snapshot.risks.map((row) => ({
      title: row.title,
      level: row.level,
      where: row.detail,
    }));
  }
  if (source === "tickets") {
    return snapshot.tickets.map((row) => ({
      number: row.number,
      subject: row.subject,
      company: row.companyName,
      status: row.status,
      priority: row.priority,
    }));
  }
  return snapshot.projects.map((project) => {
    const row: Record<string, string | number> = {
      project: project.name,
      company: project.companyName,
      type: project.projectType || "",
      status: project.status,
      manager: project.manager || "",
      progress: project.progress || 0,
      due: project.due || "",
    };
    if (showMoney) {
      row.budget = project.budgetAmount || 0;
      row.earned = project.earnedAmount || 0;
    }
    return row;
  });
}

export function reportIsDue(schedule: ReportSchedule, lastRun: string | undefined, today: string) {
  if (schedule === "None") return false;
  if (!lastRun) return true;
  const last = lastRun.slice(0, 10);
  if (schedule === "Daily") return last < today;
  if (schedule === "Weekly") return last <= addDays(today, -7);
  return lastRun.slice(0, 7) < today.slice(0, 7);
}
