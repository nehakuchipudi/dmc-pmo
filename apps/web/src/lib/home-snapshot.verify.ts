import assert from "node:assert/strict";
import { buildHomeSnapshot, type HomeSnapshotInput } from "./home-snapshot";
import type { Invoice, Milestone, Project, TeamMember, TimeEntry } from "./types";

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
assert.equal(snapshot.overdueCount, 0);
assert.equal(snapshot.overdueAmount, 0);
assert.equal(snapshot.activeProjects, 1);
assert.equal(snapshot.behind, 0);
assert.equal(snapshot.onTrack, 1);
assert.equal(snapshot.progress, 10);
assert.equal(snapshot.budgeted, 10000);
assert.equal(snapshot.invoiced, 400);
assert.equal(snapshot.actual, 20 * 50 + 80);
assert.equal(snapshot.utilBasis, "logged");
assert.equal(snapshot.loggedHours, 20);
assert.equal(snapshot.upcoming.length, 1);
assert.equal(snapshot.upcoming[0]?.id, "open-ms");
assert.equal(snapshot.milestoneMode, "upcoming");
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
assert.equal(allTime.behind, 1);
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
assert.equal(thisMonth.activeProjects, 1);
assert.equal(thisMonth.overdueCount, 0);
assert.equal(thisMonth.invoiced, 0);
assert.equal(thisMonth.tickets, 1);
assert.equal(thisMonth.upcoming[0]?.id, "open-ms");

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

console.log("home snapshot ok");
