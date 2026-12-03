import { calendarDaysBetween } from "./invoice";
import { allocationByMember, openHighRisks } from "./ppm";
import type { WorkOrder } from "./service-ops";
import { isSampleRecord } from "./workspace-sample";
import type {
  Expense,
  Invoice,
  IssueItem,
  Milestone,
  Opportunity,
  Project,
  ResourceAllocation,
  RiskItem,
  TeamMember,
  Ticket,
  TimeEntry,
} from "./types";

export type HomePeriod = "month" | "quarter" | "all";

export type HomeSnapshotInput = {
  today: string;
  period: HomePeriod;
  projects: Project[];
  milestones: Milestone[];
  allocations: ResourceAllocation[];
  invoices: Invoice[];
  expenses: Expense[];
  timeEntries: TimeEntry[];
  team: TeamMember[];
  workOrders: WorkOrder[];
  opportunities: Opportunity[];
  risks: RiskItem[];
  issues: IssueItem[];
  tickets: Ticket[];
  ideas: { id?: string; stage: string }[];
};

function inPeriod(date: string | undefined, period: HomePeriod, today: string) {
  if (period === "all") return true;
  if (!date) return false;
  const value = new Date(`${date.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(value.getTime())) return false;
  const now = new Date(`${today}T12:00:00`);
  if (period === "month") return value.getMonth() === now.getMonth() && value.getFullYear() === now.getFullYear();
  const quarter = (dateValue: Date) => Math.floor(dateValue.getMonth() / 3);
  return value.getFullYear() === now.getFullYear() && quarter(value) === quarter(now);
}

export function homePeriodIncludes(timeMs: number, period: HomePeriod, today: string) {
  if (period === "all") return true;
  if (!timeMs) return false;
  const value = new Date(timeMs);
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return inPeriod(`${value.getFullYear()}-${month}-${day}`, period, today);
}

function projectInPeriod(
  project: Project,
  period: HomePeriod,
  today: string,
  milestones: Milestone[],
  timeEntries: TimeEntry[],
) {
  if (period === "all") return true;
  if (inPeriod(project.start, period, today) || inPeriod(project.due, period, today)) return true;
  if (milestones.some((row) => row.projectId === project.id && inPeriod(row.due, period, today))) return true;
  return timeEntries.some(
    (entry) => entry.projectId === project.id && entry.status !== "Rejected" && inPeriod(entry.date, period, today),
  );
}

function daysInMonth(today: string) {
  const now = new Date(`${today}T12:00:00`);
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function capacityWeeks(period: HomePeriod, today: string, dates: string[]) {
  if (period === "month") return daysInMonth(today) / 7;
  if (period === "quarter") return 13;
  const earliest = dates.filter(Boolean).sort()[0];
  if (!earliest || earliest > today) return 1;
  return Math.max(1, (calendarDaysBetween(earliest, today) + 1) / 7);
}

function projectProgress(project: Project, milestones: Milestone[]) {
  if (project.progress) return project.progress;
  const rows = milestones.filter((row) => row.projectId === project.id);
  if (!rows.length) return 0;
  const done = rows.filter((row) => row.status === "Approved").length;
  return Math.round((done / rows.length) * 100);
}

function keepReal<T extends { id?: string; projectId?: string }>(rows: T[]) {
  return rows.filter((row) => !isSampleRecord(row.id) && !isSampleRecord(row.projectId));
}

export function buildHomeSnapshot(input: HomeSnapshotInput) {
  const projects = keepReal(input.projects);
  const milestones = keepReal(input.milestones);
  const invoices = keepReal(input.invoices);
  const expenses = keepReal(input.expenses);
  const timeEntries = keepReal(input.timeEntries);
  const tickets = keepReal(input.tickets);
  const ideas = input.ideas.filter((row) => !isSampleRecord(row.id));
  const { today, period } = input;
  const activeProjects = projects.filter(
    (project) =>
      project.status !== "Completed" &&
      project.status !== "Cancelled" &&
      projectInPeriod(project, period, today, milestones, timeEntries),
  );
  const active = activeProjects.filter((project) => project.status === "Active" || project.status === "At Risk").length;
  const planning = activeProjects.filter((project) => project.status === "Planning" || project.status === "Draft").length;
  const onHold = activeProjects.filter((project) => project.status === "On Hold").length;

  const loads = allocationByMember(input.allocations);
  const overloaded = loads.filter((row) => row.pct > 100);
  const available = loads.filter((row) => row.pct <= 80);
  const loggedEntries = timeEntries.filter((entry) => entry.status !== "Rejected" && inPeriod(entry.date, period, today));
  const loggedHours = loggedEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const crew = input.team.filter((member) => member.active);
  const weeks = capacityWeeks(
    period,
    today,
    timeEntries.map((entry) => entry.date),
  );
  const capacityHours = crew.length * 40 * weeks;
  let util = 0;
  let utilBasis: "logged" | "allocated" | "empty" = "empty";
  if (loggedHours > 0 && capacityHours > 0) {
    util = Math.round((loggedHours / capacityHours) * 100);
    utilBasis = "logged";
  } else if (loads.length) {
    util = Math.round(loads.reduce((sum, row) => sum + row.pct, 0) / loads.length);
    utilBasis = "allocated";
  }

  const openInvoices = invoices.filter((invoice) => invoice.status === "Sent" || invoice.status === "Overdue");
  const outstanding = openInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const overdue = invoices.filter((invoice) => invoice.status === "Overdue" && inPeriod(invoice.due, period, today));
  const overdueAmount = overdue.reduce((sum, invoice) => sum + invoice.amount, 0);

  const budgeted = activeProjects.reduce((sum, project) => sum + (project.budgetAmount || 0), 0);
  const invoiced = invoices
    .filter((invoice) => invoice.status !== "Draft" && inPeriod(invoice.raised || invoice.due, period, today))
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const earnedProjects = activeProjects.filter((project) => (project.earnedAmount || 0) > 0);
  const earnedIds = new Set(earnedProjects.map((project) => project.id));
  const earned = earnedProjects.reduce((sum, project) => sum + (project.earnedAmount || 0), 0);
  const labor = loggedEntries.reduce((sum, entry) => {
    if (earnedIds.has(entry.projectId)) return sum;
    const rate = input.team.find((member) => member.name === entry.userName)?.costRate ?? 0;
    return sum + entry.hours * rate;
  }, 0);
  const spend = expenses
    .filter((expense) => expense.status === "Approved" && !earnedIds.has(expense.projectId) && inPeriod(expense.date, period, today))
    .reduce((sum, expense) => sum + expense.amount, 0);
  const actual = earned + labor + spend;
  const spendBasis: "earned" | "cost" = earned > 0 ? "earned" : "cost";
  const progress = activeProjects.length
    ? Math.round(activeProjects.reduce((sum, project) => sum + projectProgress(project, milestones), 0) / activeProjects.length)
    : 0;

  const openMilestones = milestones.filter(
    (row) => row.status !== "Approved" && row.due && inPeriod(row.due, period, today),
  );
  const future = openMilestones.filter((row) => row.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  const past = openMilestones.filter((row) => row.due < today).sort((a, b) => b.due.localeCompare(a.due));
  const milestoneMode: "upcoming" | "overdue" = future.length ? "upcoming" : "overdue";

  return {
    activeProjects: activeProjects.length,
    active,
    planning,
    onHold,
    fieldOpen: input.workOrders.filter((row) => row.status !== "Completed").length,
    util,
    utilBasis,
    loggedHours,
    overloaded,
    available: available.length,
    allocated: Math.max(0, loads.length - available.length),
    outstanding,
    overdueCount: overdue.length,
    overdueAmount,
    quotes: input.opportunities.filter((row) => row.stage !== "Won" && row.stage !== "Lost").length,
    scheduled: input.workOrders.filter((row) => row.status === "Scheduled").length,
    inProgress: input.workOrders.filter((row) => row.status === "In progress").length,
    approval: input.workOrders.filter((row) => row.status === "Pending approval").length,
    invoicing: invoices.filter((row) => row.status === "Draft" || row.status === "Sent" || row.status === "Overdue").length,
    budgeted,
    invoiced,
    actual,
    spendBasis,
    variance: budgeted - actual,
    progress,
    risks: openHighRisks(input.risks).length,
    issues: input.issues.filter((row) => row.status !== "Resolved").length,
    tickets: tickets.filter((row) => row.status !== "Resolved" && inPeriod(row.submitted, period, today)).length,
    ideas: ideas.filter((row) => row.stage !== "Converted" && row.stage !== "Rejected" && row.stage !== "On Hold").length,
    crew: crew.length,
    milestoneMode,
    upcoming: (future.length ? future : past).slice(0, 4),
  };
}
