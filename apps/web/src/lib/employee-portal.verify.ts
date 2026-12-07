import assert from "node:assert/strict";
import {
  firmAnnouncements,
  isPortalTab,
  loggedWeekHours,
  openPersonalTodos,
  overduePersonalTodos,
  personalTodosDueBetween,
  personalTodosDueOn,
  portalAssignments,
  portalRequests,
  postedAgo,
  todosForOwner,
  weekHoursTotal,
} from "./employee-portal";
import type { Expense, PersonalTodo, Project, Task, Ticket, TimeEntry, User } from "./types";
import type { WorkOrder } from "./service-ops";

assert.equal(isPortalTab("My Overview"), true);
assert.equal(isPortalTab("Billing"), false);
assert.ok(firmAnnouncements().length >= 3);
assert.equal(weekHoursTotal([8, 8, 6, 8, 8]), 38);

const user: User = { id: "u-admin", name: "Dillon Morgan", initials: "DM", role: "admin", email: "dillon@dillonmorgan.com" };
const empty = portalAssignments({
  user,
  projects: [] as Project[],
  allocations: [],
  workOrders: [] as WorkOrder[],
  tasks: [] as Task[],
  tickets: [] as Ticket[],
});
assert.ok(empty.some((row) => row.title === "HVAC Maintenance"));
assert.ok(empty.some((row) => row.kind === "Project"));

const live = portalAssignments({
  user,
  projects: [{ id: "p1", name: "Warehouse", companyName: "Acme", manager: "Dillon Morgan", status: "Active", projectType: "CM" } as Project],
  allocations: [],
  workOrders: [{ id: "wo1", title: "Pump check", companyName: "Acme", assignee: "Dillon Morgan", status: "Scheduled", scheduled: "2026-11-06" } as WorkOrder],
  tasks: [],
  tickets: [{ id: "t1", subject: "Badge access", companyName: "Acme", assignee: "Dillon Morgan", status: "Open" } as Ticket],
});
assert.equal(live.some((row) => row.title === "HVAC Maintenance"), false);
assert.ok(live.some((row) => row.title === "Warehouse"));
assert.ok(live.some((row) => row.title === "Pump check"));

assert.equal(loggedWeekHours([{ userName: "Dillon Morgan", date: "2099-01-01", hours: 2 } as TimeEntry], "Dillon Morgan", "2099-01-01"), 2);
assert.equal(loggedWeekHours([], "Aishwarya Phalak", "2026-12-07"), 0);
assert.equal(firmAnnouncements().some((row) => /Nov 15|Nov 27/.test(row.body)), false);
assert.equal(
  portalRequests({
    name: "Dillon Morgan",
    expenses: [{ id: "ex1", vendor: "Fuel", date: "2026-11-04", status: "Pending", userName: "Dillon Morgan" } as Expense],
  }).some((row) => row.title === "Fuel"),
  true,
);
assert.equal(postedAgo(new Date().toISOString().slice(0, 10)), "Today");

const todos: PersonalTodo[] = [
  { id: "a", ownerId: "u-ap", title: "Send invoice", due: "2026-12-02", done: false, createdAt: "2026-12-01T00:00:00Z" },
  { id: "b", ownerId: "u-ap", title: "Review plan", due: "2026-12-04", done: false, createdAt: "2026-12-01T00:00:00Z" },
  { id: "c", ownerId: "u-staff", title: "Staff only", due: "2026-12-03", done: false, createdAt: "2026-12-01T00:00:00Z" },
  { id: "d", ownerId: "u-ap", title: "Done item", due: "2026-12-03", done: true, createdAt: "2026-12-01T00:00:00Z" },
  { id: "e", ownerId: "u-ap", title: "Next month", due: "2026-12-20", done: false, createdAt: "2026-12-01T00:00:00Z" },
];
const mine = todosForOwner(todos, "u-ap");
assert.deepEqual(mine.map((row) => row.id), ["a", "b", "d", "e"]);
assert.equal(todosForOwner(todos, "u-staff").length, 1);
assert.equal(todosForOwner(todos, "").length, 0);
const open = openPersonalTodos(mine);
assert.deepEqual(personalTodosDueOn(open, "2026-12-04").map((row) => row.title), ["Review plan"]);
assert.deepEqual(personalTodosDueBetween(open, "2026-12-01", "2026-12-05").map((row) => row.id), ["a", "b"]);
assert.deepEqual(overduePersonalTodos(open, "2026-12-04").map((row) => row.id), ["a"]);

console.log("employee-portal.verify ok");
