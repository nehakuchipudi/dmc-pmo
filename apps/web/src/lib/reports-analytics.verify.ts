import assert from "node:assert/strict";
import { buildReportsSnapshot, periodDelta, portfolioBucket, previousRange, reportExportRows, reportIsDue, reportRangePresets } from "./reports-analytics";
import type { Project } from "./types";

const today = "2026-12-04";
const project = (patch: Partial<Project>): Project => ({
  id: "p1",
  name: "Road",
  companyId: "c1",
  companyName: "City",
  manager: "Akeal Hawkins",
  progress: 40,
  status: "Active",
  due: "2026-10-16",
  start: "2026-01-02",
  budgetHours: 10,
  loggedHours: 4,
  marginPct: 0,
  portalShared: false,
  portalContacts: 0,
  projectType: "Client Work",
  description: "",
  budgetAmount: 60000,
  earnedAmount: 15000,
  materials: [],
  files: [],
  notes: [],
  scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
  ...patch,
});

const snapshot = buildReportsSnapshot({
  today,
  from: "2026-01-01",
  to: "2026-12-31",
  projectId: "all",
  companyId: "all",
  projectType: "all",
  projects: [
    project({}),
    project({ id: "p2", name: "Hold", status: "On Hold", due: "2026-08-01", budgetAmount: 1000, earnedAmount: 0, manager: "Brita Van Horne" }),
    project({ id: "p3", name: "Done", status: "Completed", due: "2024-01-01", start: "2023-01-01", budgetAmount: 500, earnedAmount: 500 }),
  ],
  milestones: [
    { id: "m1", projectId: "p1", name: "Late", due: "2026-01-02", start: "2026-01-01", status: "In Progress", kind: "phase" },
    { id: "m2", projectId: "p1", name: "Signed", due: "2026-03-01", start: "2026-02-01", status: "Approved", kind: "phase" },
  ],
  timeEntries: [
    { id: "t1", userName: "Akeal Hawkins", projectId: "p2", projectName: "Hold", date: "2026-06-01", hours: 8, status: "Approved", note: "", billable: false },
  ],
  expenses: [],
  invoices: [],
  tickets: [],
  risks: [{ id: "r1", title: "Capacity", projectId: "p1", owner: "Akeal", probability: "High", impact: "High", status: "Open", due: "2026-07-01", mitigation: "" }],
  issues: [],
  allocations: [],
  team: [],
});

assert.equal(snapshot.totalProjects, 2);
assert.equal(snapshot.completed, 0);
assert.equal(portfolioBucket(project({ status: "Completed", due: "2024-01-01" }), today), "Completed");
assert.equal(snapshot.onTrack, 0);
assert.equal(snapshot.buckets.find((row) => row.id === "Overdue")?.count, 1);
assert.equal(snapshot.buckets.find((row) => row.id === "On Hold")?.count, 1);
assert.equal(snapshot.overdueMilestones, 1);
assert.equal(snapshot.budget, 61000);
assert.equal(snapshot.spent, 15000);
assert.equal(snapshot.risks[0]?.title, "Capacity");
assert.ok(snapshot.activeResources >= 2);
const rows = reportExportRows("projects", snapshot, false);
assert.equal("budget" in rows[0], false);
assert.equal(reportIsDue("Weekly", undefined, today), true);
assert.equal(reportIsDue("Weekly", "2026-12-04T00:00:00.000Z", today), false);
assert.equal(reportRangePresets(today).find((row) => row.id === "year")?.from, "2026-01-01");
assert.deepEqual(previousRange("2026-01-01", "2026-12-31"), { from: "2025-01-01", to: "2025-12-31" });
assert.equal(periodDelta(112, 100), 12);
assert.equal(periodDelta(80, 100), -20);
assert.equal(periodDelta(0, 0), 0);
assert.equal(periodDelta(4, 0), null);
const old = buildReportsSnapshot({
  today,
  from: "2026-01-01",
  to: "2026-12-31",
  projectId: "all",
  companyId: "all",
  projectType: "all",
  projects: [project({ id: "old", status: "Completed", start: "2020-01-01", due: "2020-06-01" })],
  milestones: [],
  timeEntries: [],
  expenses: [],
  invoices: [],
  tickets: [],
  risks: [],
  issues: [],
  allocations: [],
  team: [],
});
assert.equal(old.totalProjects, 0);

console.log("reports-analytics.verify ok");
