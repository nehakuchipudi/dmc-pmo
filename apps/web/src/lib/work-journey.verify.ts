import assert from "node:assert/strict";
import { buildJourneyJobs, journeyCounts, journeyFocus } from "./work-journey";
import type { Invoice, Opportunity, Project, Task } from "./types";
import type { WorkOrder } from "./service-ops";

const project = {
  id: "p1",
  name: "Lakeside seasonal service",
  companyId: "c1",
  companyName: "Lakeside Clinic",
  status: "Active",
} as Project;

const quote = {
  id: "opp-2",
  name: "Waiting room repaint",
  companyId: "c1",
  companyName: "Lakeside Clinic",
  stage: "Propose",
  amount: 1200,
  close: "2026-12-22",
} as Opportunity;

const order = {
  id: "wo-1",
  number: "WO-5103",
  title: "Clinic air filter change",
  companyId: "c1",
  companyName: "Lakeside Clinic",
  assignee: "Jonah Ellis",
  priority: "Medium",
  status: "Pending approval",
  scheduled: "2026-12-20",
  notes: "",
  projectId: "p1",
} as WorkOrder;

const standalone = {
  ...order,
  id: "wo-2",
  number: "WO-5104",
  title: "Parking garage sweep",
  projectId: undefined,
  status: "Completed",
  invoiceId: "inv-1",
} as WorkOrder;

const task = { id: "t1", projectId: "p1", name: "Change air filters", status: "Done", assignee: "Jonah Ellis" } as Task;
const invoice = { id: "inv-1", number: "INV-501", companyId: "c1", companyName: "Meridian", amount: 180, terms: "Due on receipt", status: "Sent", due: "2027-01-02", lineItems: [] } as Invoice;

const jobs = buildJourneyJobs({
  opportunities: [quote],
  projects: [project],
  tasks: [task],
  workOrders: [order, standalone],
  invoices: [invoice],
});

assert.equal(jobs.length, 3);
assert.equal(jobs.find((job) => job.id === "project:p1")?.focus, "Waiting on a supervisor");
assert.equal(jobs.find((job) => job.id === "quote:opp-2")?.focus, "Waiting on a price");
assert.equal(jobs.find((job) => job.id === "order:wo-2")?.focus, "Ready to collect");
assert.equal(journeyFocus({ tasks: [], orders: [standalone], invoices: [invoice] }), "Ready to collect");
assert.deepEqual(journeyCounts({ opportunities: [quote], projects: [project], tasks: [task], workOrders: [order, standalone], invoices: [invoice] }), {
  quotes: 1,
  projects: 1,
  workOrders: 2,
  approvals: 1,
  invoices: 1,
});

console.log("work-journey.verify ok");
