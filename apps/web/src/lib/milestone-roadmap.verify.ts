import assert from "node:assert/strict";
import { milestoneRoadmap, roadmapJoin } from "./milestone-roadmap";
import type { Milestone, Task } from "./types";

const today = "2026-12-07";

function phase(patch: Partial<Milestone> & Pick<Milestone, "id" | "name" | "due" | "status">): Milestone {
  return {
    projectId: "p1",
    start: "2026-08-01",
    kind: "phase",
    ...patch,
  };
}

function task(patch: Partial<Task> & Pick<Task, "id" | "name" | "milestoneId" | "progress" | "status">): Task {
  return {
    projectId: "p1",
    projectName: "Project",
    assignee: "Akeal Hawkins",
    assigneeInitials: "AH",
    priority: "Med",
    start: "2026-08-01",
    due: "2026-09-01",
    clientEditable: false,
    estimateHours: 1,
    links: [],
    ...patch,
  };
}

const approved = phase({ id: "done", name: "Project Initiation", due: "2026-08-24", status: "Approved" });
const slipped = phase({ id: "late", name: "Mobilization", due: "2026-09-04", status: "In Progress" });
const current = phase({ id: "now", name: "Council Review", due: "2026-12-18", status: "In Progress" });
const later = phase({ id: "next", name: "Final Plan", due: "2026-12-20", status: "Not Started" });
const signoff = phase({ id: "sign", name: "Signoff", due: "2026-12-20", status: "Awaiting Signoff" });
const finishedTasks = phase({ id: "tasks-done", name: "Closeout", due: "2026-09-01", status: "In Progress" });

const group: Milestone = {
  id: "group",
  projectId: "p1",
  name: "Workstream",
  start: "2026-08-01",
  due: "2026-09-04",
  status: "In Progress",
  kind: "group",
  parentId: "late",
};

const stops = milestoneRoadmap(
  [approved, slipped, current, later, signoff, finishedTasks],
  [approved, slipped, current, later, signoff, finishedTasks, group],
  [
    task({ id: "t1", name: "Draft", milestoneId: "late", progress: 40, status: "In Progress" }),
    task({ id: "t2", name: "Review", milestoneId: "group", progress: 60, status: "In Progress" }),
    task({ id: "t3", name: "Brief", milestoneId: "now", progress: 25, status: "In Progress" }),
    task({ id: "t4", name: "Pack", milestoneId: "tasks-done", progress: 40, status: "Done" }),
    task({ id: "t5", name: "File", milestoneId: "tasks-done", progress: 10, status: "Done" }),
  ],
  today,
);

assert.deepEqual(
  stops.map((stop) => [stop.id, stop.tone, stop.progress, stop.status]),
  [
    ["done", "done", 100, "Approved"],
    ["late", "risk", 50, "Overdue"],
    ["now", "progress", 25, "In Progress"],
    ["next", "upcoming", 0, "Not Started"],
    ["sign", "progress", 0, "Awaiting Signoff"],
    ["tasks-done", "done", 100, "Complete"],
  ],
);

assert.equal(roadmapJoin("done", "done"), "done");
assert.equal(roadmapJoin("done", "progress"), "muted");
assert.equal(roadmapJoin("done", "risk"), "risk");
assert.equal(roadmapJoin("risk", "upcoming"), "risk");
assert.equal(roadmapJoin("progress", "upcoming"), "muted");

console.log("milestone roadmap ok");
