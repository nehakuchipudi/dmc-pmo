import assert from "node:assert/strict";
import { filterProjectRoster, projectInsights, projectRosterMetrics, rosterPageButtons, sortProjects } from "./project-roster";
import type { Project } from "./types";

function project(partial: Partial<Project> & Pick<Project, "id" | "status" | "name">): Project {
  return {
    companyId: "c1",
    companyName: "City",
    manager: "A. Patel",
    progress: 10,
    due: "2026-12-20",
    start: "2026-01-01",
    budgetHours: 0,
    loggedHours: 0,
    marginPct: 0,
    portalShared: false,
    portalContacts: 0,
    projectType: "Client Work",
    description: "",
    budgetAmount: 1000,
    materials: [],
    files: [],
    notes: [],
    scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
    ...partial,
  };
}

const today = "2026-12-07";
const rows = [
  project({ id: "p-active", name: "Active work", status: "Active", number: 2, manager: "A. Patel", due: "2026-12-20" }),
  project({ id: "p-late", name: "Late work", status: "Active", number: 10, manager: "J. Kim", due: "2026-11-01", companyId: "c2", companyName: "County" }),
  project({ id: "p-hold", name: "Paused", status: "On Hold", number: 3, start: "2026-06-01" }),
  project({ id: "p-plan", name: "Planning work", status: "Planning", number: 1, projectType: "Internal", companyId: "", companyName: "Dillon Morgan Consulting" }),
  project({ id: "p-done", name: "Finished", status: "Completed", number: 4, due: "2026-08-01" }),
];

const metrics = projectRosterMetrics(rows, today);
assert.equal(metrics.total, 5);
assert.equal(metrics.active, 2);
assert.equal(metrics.onHold, 1);
assert.equal(metrics.overdue, 1);

const insights = projectInsights(rows, today);
assert.equal(insights.reduce((sum, part) => sum + part.value, 0), rows.length);
assert.equal(insights.reduce((sum, part) => sum + part.pct, 0), 100);
assert.equal(insights.find((part) => part.label === "Overdue")?.value, 1);
assert.equal(insights.find((part) => part.label === "Active")?.value, 1);

const open = filterProjectRoster(rows, {
  scope: "chip",
  chip: "All Open Projects",
  companyId: "all",
  type: "all",
  status: "all",
  manager: "all",
  search: "",
  today,
});
assert.equal(open.length, 4);
assert.ok(open.every((row) => row.status !== "Completed"));

const county = filterProjectRoster(rows, {
  scope: "book",
  chip: "All Open Projects",
  companyId: "c2",
  type: "all",
  status: "all",
  manager: "all",
  search: "late",
  today,
});
assert.deepEqual(county.map((row) => row.id), ["p-late"]);

const sorted = sortProjects(rows, "id", "asc", new Map());
assert.deepEqual(sorted.map((row) => row.number), [1, 2, 3, 4, 10]);

assert.deepEqual(rosterPageButtons(1, 5), [1, 2, 3, 4, 5]);
assert.ok(rosterPageButtons(5, 12).includes("gap"));

console.log("project roster ok");
