import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROJECT_WORKSPACE_TABS, resolveProjectTab } from "./project-tabs";
import { buildPlanRows, moveIdInList, phaseMilestones, scheduleWindow, sortPlanItems } from "./project-plan";
import type { Milestone, Task } from "./types";

const root = dirname(fileURLToPath(import.meta.url));

assert.deepEqual([...PROJECT_WORKSPACE_TABS], [
  "Overview",
  "Team",
  "Schedule",
  "Insights",
  "Activity",
  "Attachments",
  "Expenses",
  "Billing",
]);
assert.equal(resolveProjectTab("Tasks"), "Schedule");
assert.equal(resolveProjectTab("plan"), "Schedule");
assert.equal(resolveProjectTab("Rates"), "Team");
assert.equal(resolveProjectTab("Assets"), "Attachments");
assert.equal(resolveProjectTab("Details"), "Overview");
const droppedTabs = ["Tasks", "Rates", "Assets", "Details"];
for (const tab of droppedTabs) {
  assert.equal((PROJECT_WORKSPACE_TABS as readonly string[]).includes(tab), false);
}

assert.deepEqual(scheduleWindow("2026-06-03", "2026-11-10", "2026-08-10"), {
  elapsed: 68,
  remaining: 92,
  over: 0,
});
assert.equal(scheduleWindow("2026-06-03", "2026-11-09", "2026-11-10").over, 1);
assert.deepEqual(
  sortPlanItems([
    { name: "New milestone", sortOrder: 2 },
    { name: "Milestone 1", sortOrder: 0 },
    { name: "Milestone 2", sortOrder: 1 },
  ]).map((row) => row.name),
  ["Milestone 1", "Milestone 2", "New milestone"],
);
assert.deepEqual(moveIdInList(["a", "b", "c"], "b", -1), ["b", "a", "c"]);
assert.deepEqual(moveIdInList(["a", "b", "c"], "b", 1), ["a", "c", "b"]);
assert.equal(moveIdInList(["a", "b"], "a", -1), null);
assert.equal(moveIdInList(["a", "b"], "b", 1), null);
assert.equal(moveIdInList(["a"], "a", 1), null);

const orphan: Milestone = { id: "ms-orphan", projectId: "p-denton", name: "Workshop", start: "2026-12-01", due: "2026-12-15", status: "Not Started", kind: "group", parentId: "missing" };
const loose: Task = {
  id: "task-loose",
  name: "Kickoff call",
  projectId: "p-denton",
  projectName: "Denton",
  assignee: "Mzee Dillon",
  assigneeInitials: "MD",
  status: "Not Started",
  priority: "Med",
  progress: 0,
  start: "2026-12-01",
  due: "2026-12-02",
  clientEditable: false,
  estimateHours: 2,
  links: [],
};
assert.deepEqual(phaseMilestones([orphan]).map((row) => row.id), ["ms-orphan"]);
const plan = buildPlanRows({
  project: { id: "p-denton", name: "Business Transformation Cohort Program - Denton", status: "Planning", start: "", due: "" },
  milestones: [orphan],
  tasks: [loose],
  hoursByTaskId: {},
  rateFor: () => 0,
  collapsed: {},
});
assert.deepEqual(plan.map((row) => row.name), ["Business Transformation Cohort Program - Denton", "Workshop", "Kickoff call"]);
assert.equal(plan[0]?.start, "2026-12-01");
assert.equal(plan[0]?.due, "2026-12-15");

const detail = readFileSync(join(root, "../app/app/projects/[id]/project-detail.tsx"), "utf8");
assert.match(detail, /ProjectOverviewBoard/);
assert.match(detail, /onEditPlan/);
assert.match(detail, /createMilestone/);
assert.match(detail, /projectTabHref/);
assert.match(detail, /router\.push\(href, \{ scroll: false \}\)/);
assert.doesNotMatch(detail, /project-health-strip/);
assert.doesNotMatch(detail, /tab === "Tasks"/);
assert.doesNotMatch(detail, /tab === "Rates"/);
assert.doesNotMatch(detail, /tab === "Assets"/);
assert.doesNotMatch(detail, /tab === "Details"/);
assert.match(detail, /className="record-tabs"/);

const schedule = readFileSync(join(root, "../components/schedule/ProjectSchedule.tsx"), "utf8");
assert.match(schedule, /Add milestone/);
assert.match(schedule, /Add task/);
assert.match(schedule, /Move up/);
assert.match(schedule, /Move down/);
assert.match(schedule, /PDF/);
assert.match(schedule, /Project plan/);
assert.match(schedule, /Gantt chart/);
assert.match(schedule, />Budget</);
assert.match(schedule, />Time</);
assert.match(schedule, /plan-gantt-deps/);
assert.match(schedule, /onReorderMilestones/);
assert.match(schedule, /onReorderTasks\(ordered\)/);
assert.match(schedule, /selected\.kind === "milestone"/);
assert.match(schedule, /plan-gantt-caption/);
assert.match(schedule, /plan-board is-split/);
assert.doesNotMatch(schedule, /GanttBoard/);
assert.doesNotMatch(schedule, /setView/);

const overview = readFileSync(join(root, "../components/projects/ProjectOverviewBoard.tsx"), "utf8");
assert.match(overview, /overview-plan-toolbar/);
assert.match(overview, /MilestoneRoadmap/);
assert.match(overview, /Edit plan/);
assert.match(overview, /Add task/);
assert.match(overview, /Milestones and tasks/);
assert.match(overview, />Status</);
assert.match(overview, />Start</);
assert.match(overview, />Due</);
assert.match(overview, />Assigned to</);
assert.match(overview, /overview-assign-menu/);
assert.match(overview, /onAssignMilestone/);
assert.match(overview, /onAssignTask/);
assert.doesNotMatch(overview, />Actions</);

const teamPanel = readFileSync(join(root, "../components/records/ProjectTeamPanel.tsx"), "utf8");
assert.doesNotMatch(teamPanel, /Phase contractors/);
assert.doesNotMatch(teamPanel, /Consultants and contractors are assigned to a phase/);
assert.doesNotMatch(overview, /Earned value/);
assert.doesNotMatch(overview, /Usage \/ budget/);
assert.doesNotMatch(overview, /hoursByTaskId/);

const css = readFileSync(join(root, "../app/globals.css"), "utf8");
assert.match(css, /\.overview-plan \{[^}]*gap:\s*14px/);
assert.match(css, /\.plan-toolbar/);
assert.match(css, /\.plan-toolbar \.btn/);
assert.match(css, /\.plan-gantt-caption/);
assert.match(css, /\.record-tabs/);
assert.match(css, /\.crumb-link \{[^}]*white-space: nowrap/);
assert.doesNotMatch(css, /\.crumb-link \{[^}]*max-width/);
assert.doesNotMatch(css, /\.crumb-current \{[^}]*max-width/);

console.log("project-plan-overview.verify ok");
