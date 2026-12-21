import assert from "node:assert/strict";
import { homeActivityItems } from "./activity";
import { buildHomeSnapshot, type HomeSnapshotInput } from "./home-snapshot";
import type { ActivityItem, Invoice, Milestone, Project, TeamMember, TimeEntry } from "./types";

const today = "2026-12-02";

function project(partial: Partial<Project> & Pick<Project, "id" | "status">): Project {
  return {
    name: partial.id,
    companyId: "c",
    companyName: "Co",
    manager: "A",
    progress: 0,
    due: "2026-12-20",
    start: "2026-01-01",
    budgetHours: 0,
    loggedHours: 0,
    marginPct: 0,
    portalShared: false,
    portalContacts: 0,
    projectType: "Client Work",
    description: "",
    budgetAmount: 0,
    materials: [],
    files: [],
    notes: [],
    scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
    ...partial,
  };
}

function invoice(partial: Partial<Invoice> & Pick<Invoice, "id" | "status" | "amount" | "due">): Invoice {
  return {
    number: partial.id,
    companyId: "c",
    companyName: "Co",
    terms: "Due on receipt",
    lineItems: [],
    ...partial,
  };
}

function milestone(partial: Partial<Milestone> & Pick<Milestone, "id" | "projectId" | "due" | "status">): Milestone {
  return { name: partial.id, start: partial.due, kind: "phase", ...partial };
}

function member(name: string, costRate: number): TeamMember {
  return {
    id: name,
    name,
    title: "Consultant",
    email: `${name}@example.com`,
    initials: "AA",
    role: "staff",
    active: true,
    billRate: 100,
    costRate,
    department: "Delivery",
  };
}

function base(overrides: Partial<HomeSnapshotInput> = {}): HomeSnapshotInput {
  return {
    today,
    period: "quarter",
    projects: [],
    milestones: [],
    allocations: [],
    invoices: [],
    expenses: [],
    timeEntries: [],
    team: [],
    workOrders: [],
    opportunities: [],
    risks: [],
    issues: [],
    tickets: [],
    ideas: [],
    ...overrides,
  };
}

const oldOpen = invoice({ id: "old", status: "Overdue", amount: 129000, due: "2023-11-01", payments: [{ id: "p", amount: 250, date: "2025-06-02", description: "Partial" }] });
const current = invoice({ id: "now", status: "Sent", amount: 400, due: "2026-12-20", raised: "2026-11-01" });
const draft = invoice({ id: "draft", status: "Draft", amount: 9000, due: "2026-12-15" });
const snapshot = buildHomeSnapshot(
  base({
    invoices: [oldOpen, current, draft],
    projects: [
      project({ id: "live", status: "Active", budgetAmount: 10000, due: "2026-12-20", progress: 10 }),
      project({ id: "late", status: "Active", budgetAmount: 5000, due: "2026-01-01", progress: 80 }),
      project({ id: "done", status: "Completed", budgetAmount: 99999, due: "2026-01-01" }),
    ],
    milestones: [
      milestone({ id: "done-ms", projectId: "live", due: "2026-11-01", status: "Approved" }),
      milestone({ id: "open-ms", projectId: "live", due: "2026-12-18", status: "In Progress" }),
      milestone({ id: "old-ms", projectId: "late", due: "2025-06-04", status: "Not Started" }),
    ],
    team: [member("Ada", 50)],
    timeEntries: [
      { id: "t1", userName: "Ada", projectId: "live", projectName: "live", date: "2026-11-15", hours: 20, billable: true, note: "", status: "Approved" } as TimeEntry,
      { id: "t2", userName: "Ada", projectId: "live", projectName: "live", date: "2026-01-15", hours: 100, billable: true, note: "", status: "Approved" } as TimeEntry,
    ],
    expenses: [{ id: "e", vendor: "Vendor", projectId: "live", projectName: "live", amount: 80, status: "Approved", date: "2026-11-02", note: "" }],
  }),
);

assert.equal(snapshot.outstanding, 129400);
assert.equal(snapshot.overdueCount, 1);
assert.equal(snapshot.overdueAmount, 129000);
assert.equal(snapshot.activeProjects, 2);
assert.equal(snapshot.onHold, 0);
assert.equal(snapshot.active, 2);
assert.equal(snapshot.planning, 0);
assert.equal(snapshot.spendBasis, "cost");
assert.equal(snapshot.progress, 45);
assert.equal(snapshot.budgeted, 15000);
assert.equal(snapshot.invoiced, 400);
assert.equal(snapshot.actual, 20 * 50 + 80);
assert.equal(snapshot.utilBasis, "logged");
assert.equal(snapshot.loggedHours, 20);
assert.equal(snapshot.upcoming.length, 1);
assert.equal(snapshot.upcoming[0]?.id, "old-ms");
assert.equal(snapshot.milestoneMode, "overdue");
assert.equal(snapshot.milestoneTotal, 1);
assert.equal(snapshot.pastDue, 1);
assert.deepEqual(snapshot.statuses.map((row) => row.status), ["Active"]);
assert.equal(snapshot.invoicing, 3);

const allTime = buildHomeSnapshot(
  base({
    period: "all",
    invoices: [oldOpen, current, draft],
    projects: [
      project({ id: "live", status: "Active", budgetAmount: 10000, due: "2026-12-20", progress: 10 }),
      project({ id: "late", status: "Active", budgetAmount: 5000, due: "2026-01-01", progress: 80 }),
      project({ id: "done", status: "Completed", budgetAmount: 99999, due: "2026-01-01" }),
    ],
    milestones: [
      milestone({ id: "done-ms", projectId: "live", due: "2026-11-01", status: "Approved" }),
      milestone({ id: "open-ms", projectId: "live", due: "2026-12-18", status: "In Progress" }),
      milestone({ id: "old-ms", projectId: "late", due: "2025-06-04", status: "Not Started" }),
    ],
    team: [member("Ada", 50)],
    timeEntries: [
      { id: "t1", userName: "Ada", projectId: "live", projectName: "live", date: "2026-11-15", hours: 20, billable: true, note: "", status: "Approved" } as TimeEntry,
      { id: "t2", userName: "Ada", projectId: "live", projectName: "live", date: "2026-01-15", hours: 100, billable: true, note: "", status: "Approved" } as TimeEntry,
    ],
    expenses: [{ id: "e", vendor: "Vendor", projectId: "live", projectName: "live", amount: 80, status: "Approved", date: "2026-11-02", note: "" }],
  }),
);
assert.equal(allTime.overdueCount, 1);
assert.equal(allTime.overdueAmount, 129000);
assert.equal(allTime.activeProjects, 2);
assert.equal(allTime.onHold, 0);
assert.equal(allTime.active, 2);
assert.equal(allTime.progress, 45);
assert.equal(allTime.budgeted, 15000);
assert.equal(allTime.invoiced, 129400);
assert.equal(allTime.loggedHours, 120);

const thisMonth = buildHomeSnapshot(
  base({
    period: "month",
    invoices: [oldOpen, current, draft],
    projects: [
      project({ id: "live", status: "Active", budgetAmount: 10000, due: "2026-12-20", progress: 10 }),
      project({ id: "late", status: "Active", budgetAmount: 5000, due: "2026-01-01", progress: 80 }),
    ],
    milestones: [
      milestone({ id: "open-ms", projectId: "live", due: "2026-12-18", status: "In Progress" }),
      milestone({ id: "old-ms", projectId: "late", due: "2025-06-04", status: "Not Started" }),
    ],
    tickets: [
      { id: "open-now", number: 1, subject: "Now", companyId: "c", companyName: "Co", priority: "Medium", assignee: "A", slaDue: "2026-12-20", status: "Open", submitted: "2026-12-01" },
      { id: "old-ticket", number: 2, subject: "Old", companyId: "c", companyName: "Co", priority: "Low", assignee: "A", slaDue: "2026-01-02", status: "Open", submitted: "2026-01-02" },
    ],
  }),
);
assert.equal(thisMonth.activeProjects, 2);
assert.equal(thisMonth.overdueCount, 1);
assert.equal(thisMonth.invoiced, 0);
assert.equal(thisMonth.tickets, 2);
assert.equal(thisMonth.milestoneMode, "overdue");
assert.equal(thisMonth.upcoming[0]?.id, "old-ms");

const onlyPast = buildHomeSnapshot(
  base({
    period: "all",
    milestones: [milestone({ id: "old-ms", projectId: "late", due: "2025-06-04", status: "Not Started" })],
  }),
);
assert.equal(onlyPast.milestoneMode, "overdue");
assert.equal(onlyPast.upcoming[0]?.id, "old-ms");

const noTime = buildHomeSnapshot(
  base({
    allocations: [{ id: "a", memberId: "ada", memberName: "Ada", projectId: "live", projectName: "live", allocationPct: 40, hoursPerWeek: 16, start: "2026-01-01", end: "2026-12-31" }],
  }),
);
assert.equal(noTime.utilBasis, "allocated");
assert.equal(noTime.util, 40);

const imported = buildHomeSnapshot(
  base({
    period: "all",
    projects: [
      project({ id: "accelo-job-4", status: "Active", budgetAmount: 8000, earnedAmount: 3200, due: "2024-06-01", progress: 40 }),
      project({ id: "accelo-job-9", status: "Planning", budgetAmount: 2000, earnedAmount: 0, due: "2026-12-20" }),
      project({ id: "accelo-job-12", status: "On Hold", budgetAmount: 1000, due: "2025-01-01" }),
      project({ id: "p-dmc-internal", status: "Active", budgetAmount: 7400, due: "2026-12-20" }),
      project({ id: "p-san-angelo-plan", status: "Active", budgetAmount: 96000, due: "2026-10-16" }),
    ],
    invoices: [
      invoice({ id: "accelo-inv-3", status: "Overdue", amount: 1500, due: "2026-11-02", raised: "2026-10-01" }),
      invoice({ id: "inv-dmc-1003", status: "Overdue", amount: 24000, due: "2026-11-02", raised: "2026-10-01" }),
    ],
    milestones: [
      milestone({ id: "accelo-ms-1", projectId: "accelo-job-4", due: "2026-12-18", status: "In Progress" }),
      milestone({ id: "ms-sa-strategy", projectId: "p-san-angelo-plan", due: "2026-10-16", status: "Not Started" }),
    ],
    tickets: [
      { id: "accelo-issue-8", number: 8, subject: "Site access", companyId: "accelo-co-1", companyName: "City", priority: "High", assignee: "A", slaDue: "", status: "Open", submitted: "2026-11-20" },
      { id: "t-dmc-login", number: 1101, subject: "Invite email not arriving", companyId: "c-dmc", companyName: "Dillon Morgan Consulting", priority: "High", assignee: "Akeal Hawkins", slaDue: "4h", status: "In Progress", submitted: "2026-12-02" },
    ],
    ideas: [
      { id: "idea-dmc-self-serve", stage: "Submitted" },
      { id: "accelo-idea", stage: "Submitted" },
    ],
    timeEntries: [
      { id: "te-dmc-mon", userName: "Akeal Hawkins", projectId: "p-dmc-internal", projectName: "DMC Internal Project", date: "2026-12-01", hours: 6, billable: false, note: "", status: "Approved" } as TimeEntry,
    ],
  }),
);
assert.equal(imported.activeProjects, 3);
assert.equal(imported.active, 1);
assert.equal(imported.planning, 1);
assert.equal(imported.onHold, 1);
assert.deepEqual(
  imported.statuses.map((row) => `${row.status}:${row.count}`),
  ["Planning:1", "Active:1", "On Hold:1"],
);
assert.equal(imported.pastDue, 2);
assert.equal(imported.budgeted, 11000);
assert.equal(imported.actual, 3200);
assert.equal(imported.spendBasis, "earned");
assert.equal(imported.overdueCount, 1);
assert.equal(imported.overdueAmount, 1500);
assert.equal(imported.tickets, 1);
assert.equal(imported.ideas, 1);
assert.equal(imported.upcoming.some((row) => row.id === "ms-sa-strategy"), false);
assert.equal(imported.loggedHours, 0);

const dmcBook = buildHomeSnapshot(
  base({
    period: "all",
    projects: [
      project({ id: "p-dmc-internal", status: "Active", budgetAmount: 7400, due: "2026-12-20" }),
      project({ id: "p-san-angelo-plan", status: "Active", budgetAmount: 96000, due: "2026-10-16" }),
    ],
    tickets: [
      { id: "t-dmc-login", number: 1101, subject: "Invite email not arriving", companyId: "c-dmc", companyName: "Dillon Morgan Consulting", priority: "High", assignee: "Akeal Hawkins", slaDue: "4h", status: "In Progress", submitted: "2026-12-02" },
      { id: "t-dmc-report", number: 1102, subject: "Weekly brief chart labels", companyId: "c-dmc", companyName: "Dillon Morgan Consulting", priority: "Low", assignee: "Akeal Hawkins", slaDue: "2d", status: "Open", submitted: "2026-12-02" },
    ],
    invoices: [invoice({ id: "inv-dmc-1003", status: "Overdue", amount: 24000, due: "2026-11-02", raised: "2026-10-01" })],
    milestones: [milestone({ id: "ms-sa-strategy", projectId: "p-san-angelo-plan", due: "2026-10-16", status: "Not Started" })],
  }),
);
assert.equal(dmcBook.activeProjects, 2);
assert.equal(dmcBook.tickets, 2);
assert.equal(dmcBook.budgeted, 103400);
assert.equal(dmcBook.overdueCount, 1);
assert.equal(dmcBook.overdueAmount, 24000);
assert.equal(dmcBook.upcoming.some((row) => row.id === "ms-sa-strategy"), true);

const currentBook = buildHomeSnapshot(
  base({
    period: "quarter",
    projects: [
      project({ id: "old-active", status: "Active", due: "2024-06-01", start: "2024-01-01", budgetAmount: 100, progress: 20 }),
      project({ id: "closed", status: "Completed", due: "2026-12-01", budgetAmount: 900 }),
    ],
    tickets: [
      { id: "old-open", number: 3, subject: "Still open", companyId: "c", companyName: "Co", priority: "Low", assignee: "A", slaDue: "", status: "Open", submitted: "2024-02-01" },
    ],
    invoices: [invoice({ id: "old-over", status: "Overdue", amount: 50, due: "2024-03-01" })],
  }),
);
assert.equal(currentBook.activeProjects, 1);
assert.equal(currentBook.active, 1);
assert.equal(currentBook.budgeted, 100);
assert.equal(currentBook.tickets, 1);
assert.equal(currentBook.overdueCount, 1);
assert.equal(currentBook.overdueAmount, 50);
assert.equal(currentBook.invoiced, 0);

const feed = homeActivityItems([
  { id: "derived-time-1", type: "time", actor: "A", action: "logged 3.05h", text: "A logged 3.05h", at: "2026-11-30T12:00:00", when: "Nov 30, 2026", projectId: "accelo-job-1" },
  { id: "accelo-act-9", type: "comment", actor: "Kishore Budde", action: "Time entry made by Kishore Budde on Nov 30, 2026", text: "Time entry made by Kishore Budde on Nov 30, 2026", entityLabel: "Time Entry - DMC Internal Project", at: "2026-11-30T15:24:00", when: "Nov 30, 2026", projectId: "accelo-job-1" },
  { id: "a-dmc-1", type: "comment", actor: "Akeal", action: "commented", text: "Internal note", at: "2026-11-20T12:00:00", when: "Nov 20, 2026", projectId: "p-dmc-internal" },
  { id: "accelo-act-2", type: "comment", actor: "Avery", action: "Met with James", text: "Met with James", entityLabel: "Kickoff notes", at: "2026-11-20T12:00:00", when: "Nov 20, 2026", projectId: "accelo-job-1" },
] as ActivityItem[]);
assert.deepEqual(feed.map((item) => item.id), ["accelo-act-2"]);

const dmcFeed = homeActivityItems([
  { id: "a-dmc-1", type: "comment", actor: "Akeal", action: "commented", text: "Internal note", at: "2026-11-20T12:00:00", when: "Nov 20, 2026", projectId: "p-dmc-internal" },
] as ActivityItem[]);
assert.deepEqual(dmcFeed.map((item) => item.id), ["a-dmc-1"]);

const split = buildHomeSnapshot(
  base({
    projects: [
      project({ id: "draft", status: "Draft", budgetAmount: 1000, due: "2026-12-20" }),
      project({ id: "risk", status: "At Risk", budgetAmount: 4000, earnedAmount: 900, due: "2026-11-01" }),
      project({ id: "plan", status: "Planning", budgetAmount: 2000, due: "2026-12-30" }),
    ],
    milestones: [
      milestone({ id: "soon", projectId: "plan", due: "2026-12-18", status: "Awaiting Signoff" }),
      milestone({ id: "late-ms", projectId: "risk", due: "2026-10-16", status: "In Progress" }),
    ],
    team: [member("Ada", 50)],
    timeEntries: [
      { id: "t-risk", userName: "Ada", projectId: "risk", projectName: "risk", date: "2026-11-15", hours: 10, billable: true, note: "", status: "Approved" } as TimeEntry,
    ],
  }),
);
assert.equal(split.active, 0);
assert.equal(split.planning, 1);
assert.deepEqual(
  split.statuses.map((row) => row.status),
  ["Draft", "Planning", "At Risk"],
);
assert.equal(split.spendBasis, "earned");
assert.equal(split.actual, 900);
assert.equal(split.pastDue, 1);
assert.equal(split.milestoneMode, "overdue");
assert.equal(split.upcoming[0]?.id, "late-ms");
assert.equal(split.upcoming[0]?.status, "In Progress");

console.log("home snapshot ok");
