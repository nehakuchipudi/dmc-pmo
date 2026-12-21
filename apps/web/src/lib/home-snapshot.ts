import { calendarDaysBetween } from "./invoice";
import { allocationByMember, openHighRisks, projectIsOverdue } from "./ppm";
import { isOpenProjectStatus, PROJECT_LIFECYCLE_STATUSES } from "./project-lifecycle";
import type { WorkOrder } from "./service-ops";
import { hideSampleRecords, isSampleRecord, keepLiveRecords } from "./workspace-sample";
import type {
  Expense,
  Invoice,
  IssueItem,
  Milestone,
  Opportunity,
  Project,
  ProjectStatus,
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

function snapshotIds(input: HomeSnapshotInput) {
  return [
    ...input.projects.map((row) => row.id),
    ...input.milestones.flatMap((row) => [row.id, row.projectId]),
    ...input.invoices.flatMap((row) => [row.id, row.projectId]),
    ...input.expenses.flatMap((row) => [row.id, row.projectId]),
    ...input.timeEntries.flatMap((row) => [row.id, row.projectId]),
    ...input.tickets.map((row) => row.id),
    ...input.ideas.map((row) => row.id),
  ];
}

export function buildHomeSnapshot(input: HomeSnapshotInput) {
  const hideSamples = hideSampleRecords(snapshotIds(input));
  const projects = keepLiveRecords(input.projects, hideSamples);
  const milestones = keepLiveRecords(input.milestones, hideSamples);
  const invoices = keepLiveRecords(input.invoices, hideSamples);
  const expenses = keepLiveRecords(input.expenses, hideSamples);
  const timeEntries = keepLiveRecords(input.timeEntries, hideSamples);
  const tickets = keepLiveRecords(input.tickets, hideSamples);
  const ideas = hideSamples ? input.ideas.filter((row) => !isSampleRecord(row.id)) : input.ideas;
  const { today, period } = input;
  const activeProjects = projects.filter((project) => isOpenProjectStatus(project.status));
  const statuses = PROJECT_LIFECYCLE_STATUSES.filter((status) => isOpenProjectStatus(status))
    .map((status) => ({
      status,
      count: activeProjects.filter((project) => project.status === status).length,
    }))
    .filter((row) => row.count > 0);
  const countOf = (status: ProjectStatus) => statuses.find((row) => row.status === status)?.count ?? 0;
  const active = countOf("Active");
  const planning = countOf("Planning");
  const onHold = countOf("On Hold");
  const pastDue = activeProjects.filter((project) => projectIsOverdue(project, today)).length;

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
  const overdue = invoices.filter((invoice) => invoice.status === "Overdue");
  const overdueAmount = overdue.reduce((sum, invoice) => sum + invoice.amount, 0);

  const budgeted = activeProjects.reduce((sum, project) => sum + (project.budgetAmount || 0), 0);
  const invoiced = invoices
    .filter((invoice) => invoice.status !== "Draft" && inPeriod(invoice.raised || invoice.due, period, today))
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const earned = activeProjects.reduce((sum, project) => sum + (project.earnedAmount || 0), 0);
  const labor = loggedEntries.reduce((sum, entry) => {
    const rate = input.team.find((member) => member.name === entry.userName)?.costRate ?? 0;
    return sum + entry.hours * rate;
  }, 0);
  const spend = expenses
    .filter((expense) => expense.status === "Approved" && inPeriod(expense.date, period, today))
    .reduce((sum, expense) => sum + expense.amount, 0);
  const spendBasis: "earned" | "cost" = earned > 0 ? "earned" : "cost";
  const actual = spendBasis === "earned" ? earned : labor + spend;
  const progress = activeProjects.length
    ? Math.round(activeProjects.reduce((sum, project) => sum + projectProgress(project, milestones), 0) / activeProjects.length)
    : 0;

  const openMilestones = milestones.filter((row) => row.status !== "Approved" && row.due);
  const past = openMilestones.filter((row) => row.due < today).sort((a, b) => b.due.localeCompare(a.due));
  const future = openMilestones
    .filter((row) => row.due >= today && inPeriod(row.due, period, today))
    .sort((a, b) => a.due.localeCompare(b.due));
  const milestoneRows = past.length ? past : future;
  const milestoneMode: "upcoming" | "overdue" = past.length ? "overdue" : "upcoming";

  return {
    activeProjects: activeProjects.length,
    statuses,
    active,
    planning,
    onHold,
    pastDue,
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
    tickets: tickets.filter((row) => row.status !== "Resolved").length,
    ideas: ideas.filter((row) => row.stage !== "Converted" && row.stage !== "Rejected" && row.stage !== "On Hold").length,
    crew: crew.length,
    milestoneMode,
    milestoneTotal: milestoneRows.length,
    upcoming: milestoneRows.slice(0, 4),
  };
}
