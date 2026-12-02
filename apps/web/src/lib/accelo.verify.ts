import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { acceloImportEnabled, applyAcceloBatch, repairPlaceholderCompanies, type AcceloAffiliationRow, type AcceloCompanyRow, type AcceloFileRow, type AcceloInvoiceLineRow, type AcceloInvoiceRow, type AcceloJobRow, type AcceloMilestoneRow, type AcceloStreamRow, type AcceloTaskRow, type AcceloWorkspace } from "./accelo";
import type { Company, Project } from "./types";

const require = createRequire(import.meta.url);
const lib = require("../../../../api/accelo/_lib.js") as {
  acceloDate: (value: unknown) => string;
  hoursFromActivity: (row: { billable?: number; nonbillable?: number }) => number;
  mapCompany: (row: unknown) => AcceloCompanyRow;
  mapAffiliation: (row: unknown) => AcceloAffiliationRow;
  mapStream: (row: unknown) => AcceloStreamRow | null;
  mapJob: (row: unknown) => AcceloJobRow;
  mapAsset: (row: unknown) => { id: string; companyId: string; name: string; kind: string; projectId?: string; status: string } | null;
  mapInvoice: (row: unknown) => AcceloInvoiceRow;
  mapInvoiceLine: (row: unknown) => AcceloInvoiceLineRow;
  mapMilestone: (row: unknown) => AcceloMilestoneRow;
  mapTask: (row: unknown) => AcceloTaskRow;
  mapResource: (row: unknown) => AcceloFileRow;
  mapActivity: (row: unknown) => { hours: number; billable: boolean; projectId: string } | null;
  RESOURCES: { has: (value: string) => boolean };
  activityScanDone: (rows: Array<{ billable?: number; nonbillable?: number }>, field: string) => boolean;
};

assert.equal(lib.acceloDate(1700000000), "2023-11-14");
assert.equal(lib.acceloDate("2026-11-01"), "2026-11-01");
assert.equal(lib.hoursFromActivity({ billable: 3600, nonbillable: 1800 }), 1.5);
assert.equal(lib.mapActivity({ id: "9", billable: 0, nonbillable: 0, subject: "Email" }), null);
const time = lib.mapActivity({ id: "8", billable: 7200, nonbillable: 0, subject: "Design", against_type: "job", against_id: "4", staff: { id: "2", firstname: "Avery", surname: "Chen" } });
assert.equal(time?.hours, 2);
assert.equal(time?.projectId, "accelo-job-4");
assert.equal(time?.billable, true);

const company = lib.mapCompany({ id: "3", name: "North Supply", standing: "prospect", website: "https://north.example" }) as AcceloCompanyRow;
assert.equal(company.id, "accelo-co-3");
assert.equal(company.status, "Prospect");
const town = lib.mapCompany({
  id: "65",
  name: "Town of Flower Mound",
  phone: "972-555-0100",
  fax: "972-555-0199",
  website: "https://flower.example",
  comments: "Municipal client",
  standing: "active",
  manager: { firstname: "Akeal", surname: "Hawkins" },
  postal_address: { id: "4", street1: "2121 Cross Timbers Rd", city: "Flower Mound", zipcode: "75028", state: { title: "TX" }, country: { title: "United States" } },
});
assert.equal(town.phone, "972-555-0100");
assert.equal(town.fax, "972-555-0199");
assert.equal(town.accountManager, "Akeal Hawkins");
assert.equal(town.address, "2121 Cross Timbers Rd, Flower Mound, TX, 75028, United States");
assert.equal(town.addressParts?.city, "Flower Mound");
const link = lib.mapAffiliation({ id: "9", contact: "3", company: "65", email: "james@flower.example", mobile: "972-555-0142", position: "Town Manager", portal_access: "1", postal_address: { full: "2121 Cross Timbers Rd, Flower Mound, TX" } });
assert.equal(link.contactId, "accelo-ct-3");
assert.equal(link.mobile, "972-555-0142");
assert.equal(link.title, "Town Manager");
assert.equal(link.portal, "Enabled");
assert.equal(link.address, "2121 Cross Timbers Rd, Flower Mound, TX");
const note = lib.mapStream({ id: "20", subject: "Kickoff notes", body: "Met with James", medium: "Note", against_type: "company", against_id: "65", billable: 0, nonbillable: 0, staff: { firstname: "Mzee", surname: "Dillon" } });
assert.equal(note?.companyId, "accelo-co-65");
assert.equal(note?.subject, "Kickoff notes");
assert.equal(lib.mapStream({ id: "21", subject: "Time", billable: 3600, nonbillable: 0, against_type: "job", against_id: "69" }), null);
const job = lib.mapJob({
  id: "4",
  title: "Bridge rehab",
  against_type: "company",
  against_id: "3",
  against: "companies/3",
  company: { id: "3", name: "North Supply" },
  manager: { id: "2", firstname: "Avery", surname: "Chen" },
  job_type: { id: "1", title: "Client Work" },
  status: { title: "Active" },
  date_started: "2026-01-15",
  job_object_budget: { service_price_subtotal_estimate: "60000", charged_subtotal: "15000", material_price_subtotal: "0", expense_price: "0" },
}) as AcceloJobRow;
assert.equal(job.companyId, "accelo-co-3");
assert.equal(job.companyName, "North Supply");
assert.equal(job.manager, "Avery Chen");
assert.equal(job.projectType, "Client Work");
assert.equal(job.number, 4);
assert.equal(job.budgetAmount, 60000);
assert.equal(job.earnedAmount, 15000);
assert.equal(job.status, "Active");
assert.equal(job.name, "Bridge rehab");
const invoice = lib.mapInvoice({ id: "15", invoice_number: "1042", amount: 1200, outstanding: 0, against_id: "3", subject: "November", date_raised: "2026-11-01", standing: "sent" });
assert.equal(invoice.number, "1042");
assert.equal(invoice.status, "Paid");
assert.equal(invoice.amount, 1200);
const flowerInvoice = lib.mapInvoice({
  id: "146",
  subject: "Invoice for Business Transformation Cohort Program",
  amount: "5000.00",
  tax: "0.00",
  outstanding: "5000.00",
  against_type: "job",
  against_id: "69",
  date_raised: "2026-11-18",
  date_due: "2026-11-18",
  owner: { firstname: "Mzee", surname: "Dillon" },
  affiliation: { contact: { id: "9", firstname: "James", surname: "Childers" }, company: { name: "Town of Flower Mound" } },
});
assert.equal(flowerInvoice.number, "146");
assert.equal(flowerInvoice.projectId, "accelo-job-69");
assert.equal(flowerInvoice.billToName, "Town of Flower Mound - James Childers");
assert.equal(flowerInvoice.owner, "Mzee Dillon");
assert.equal(flowerInvoice.amount, 5000);
const line = lib.mapInvoiceLine({ id: "1", invoice_id: "146", description: "Business Transformation Cohort Program - Phase 1 of 2", quantity: "1", rate: "5000", total: "5000", tax: "0", type: "service" });
assert.equal(line.invoiceId, "accelo-inv-146");
assert.equal(line.description, "Business Transformation Cohort Program - Phase 1 of 2");
assert.equal(line.amount, 5000);
const phase = lib.mapMilestone({ id: "8", title: "Phase 1 of 2", job: "69", parent: "0", standing: "active", date_started: "2026-11-06", date_due: "2026-12-18", milestone_object_budget: { service_price_subtotal: "5000" } });
assert.equal(phase.projectId, "accelo-job-69");
assert.equal(phase.kind, "phase");
assert.equal(phase.awardAmount, 5000);
const child = lib.mapMilestone({ id: "9", title: "Kickoff", job: "69", parent: "8", standing: "pending" });
assert.equal(child.kind, "group");
assert.equal(child.parentId, "accelo-ms-8");
const plannedStart = String(Math.floor(Date.parse("2026-12-01T00:00:00Z") / 1000));
const plannedDue = String(Math.floor(Date.parse("2026-12-31T00:00:00Z") / 1000));
const denton = lib.mapJob({
  id: "70",
  title: "Business Transformation Cohort Program - Denton",
  standing: "pending",
  status: { title: "Planned" },
  against_type: "company",
  against_id: "12",
  company: { id: "12", name: "City of Denton" },
  manager: { firstname: "Mzee", surname: "Dillon" },
  job_type: { title: "Client Work - Standard" },
  job_object_budget: { service_price_subtotal: "7500" },
  job_object_schedule: { date_planned_start: plannedStart, date_planned_due: plannedDue },
});
assert.equal(denton.companyName, "City of Denton");
assert.equal(denton.status, "Planning");
assert.equal(denton.budgetAmount, 7500);
assert.equal(denton.start, "2026-12-01");
assert.equal(denton.due, "2026-12-31");
const objectParent = lib.mapMilestone({ id: "21", title: "Workshop", job: { id: "70" }, parent: { id: "0" }, standing: "pending" });
assert.equal(objectParent.kind, "phase");
assert.equal(objectParent.projectId, "accelo-job-70");
assert.equal(objectParent.parentId, "");
const nested = lib.mapMilestone({ id: "22", title: "Field day", job: "70", parent: { id: "21" }, milestone_object_schedule: { date_planned_start: plannedStart, date_planned_due: plannedDue } });
assert.equal(nested.kind, "group");
assert.equal(nested.parentId, "accelo-ms-21");
assert.equal(nested.start, "2026-12-01");
const jobTask = lib.mapTask({ id: "30", title: "Kickoff call", against_type: "job", against_id: "70", task_object_schedule: { date_planned_start: plannedStart, date_planned_due: plannedDue } });
assert.equal(jobTask.projectId, "accelo-job-70");
assert.equal(jobTask.milestoneId, "");
assert.equal(jobTask.start, "2026-12-01");
const laptop = lib.mapAsset({ id: "4", title: "Council laptop", standing: "active", against_type: "company", against_id: "12", asset_type: { title: "Hardware" }, manager: { firstname: "Mzee", surname: "Dillon" }, latest_asset_link: { linked_object_type: "job", linked_object_id: "70", description: "Used on site" } });
assert.equal(laptop?.companyId, "accelo-co-12");
assert.equal(laptop?.projectId, "accelo-job-70");
assert.equal(laptop?.kind, "Hardware");
assert.ok(lib.RESOURCES.has("assets"));
const task = lib.mapTask({ id: "3", title: "Council workshop", against_type: "milestone", against_id: "8", milestone: { id: "8", job: "69" }, assignee: { firstname: "Mzee", surname: "Dillon" }, standing: "started" });
assert.equal(task.projectId, "accelo-job-69");
assert.equal(task.milestoneId, "accelo-ms-8");
assert.equal(task.assignee, "Mzee Dillon");
assert.equal(task.status, "In Progress");
const file = lib.mapResource({ id: "4", title: "invoice_146.pdf", mimetype: "application/pdf", filesize: "2048", collection: { against_type: "job", against_id: "69", title: "Invoices" } });
assert.equal(file.projectId, "accelo-job-69");
assert.equal(file.kind, "pdf");
assert.ok(lib.RESOURCES.has("companies"));
assert.ok(lib.RESOURCES.has("milestones"));
assert.ok(lib.RESOURCES.has("invoice_lines"));
assert.equal(lib.RESOURCES.has("secrets"), false);

const empty: AcceloWorkspace = { companies: [], contacts: [], projects: [], invoices: [], tickets: [], timeEntries: [], team: [] };
const detailed = applyAcceloBatch(empty, {
  companies: [town],
  contacts: [{ id: "accelo-ct-3", name: "James Childers", firstName: "James", lastName: "Childers" }],
  affiliations: [link],
  streams: note ? [note] : [],
});
assert.equal(detailed.companies[0]?.fax, "972-555-0199");
assert.equal(detailed.companies[0]?.accountManager, "Akeal Hawkins");
assert.equal(detailed.companies[0]?.addresses?.[0]?.city, "Flower Mound");
assert.equal(detailed.contacts[0]?.email, "james@flower.example");
assert.equal(detailed.contacts[0]?.mobile, "972-555-0142");
assert.equal(detailed.contacts[0]?.title, "Town Manager");
assert.equal(detailed.contacts[0]?.companyName, "Town of Flower Mound");
assert.equal(detailed.activities?.[0]?.action, "Met with James");
assert.equal(detailed.activities?.[0]?.entityLabel, "Kickoff notes");
assert.equal(detailed.activities?.[0]?.text, "Met with James");
assert.equal(detailed.activities?.[0]?.companyId, "accelo-co-65");
const next = applyAcceloBatch(empty, {
  companies: [company],
  jobs: [{ ...job, start: "2026-01-15", due: "2026-06-01", description: "Rehab", manager: "Avery Chen" }],
});
assert.equal(next.companies[0].name, "North Supply");
assert.equal(next.projects[0].companyId, "accelo-co-3");
assert.equal(next.projects[0].companyName, "North Supply");
assert.equal(next.projects[0].manager, "Avery Chen");
assert.equal(next.projects[0].projectType, "Client Work");
assert.equal(next.projects[0].number, 4);
assert.equal(next.projects[0].budgetAmount, 60000);
assert.equal(next.projects[0].earnedAmount, 15000);
const importedCompany = next.companies[0];
assert.ok(importedCompany);
assert.equal(importedCompany.industry, "");
assert.equal(importedCompany.tags?.length ?? 0, 0);
const flower = applyAcceloBatch(
  {
    ...empty,
    team: [{ id: "accelo-staff-4", name: "Mzee Dillon", email: "mzee@dillonmorgan.com", title: "", initials: "MD", role: "pm", active: true }],
    contacts: [{ id: "accelo-ct-9", name: "James Childers", initials: "JC", companyId: "accelo-co-65", companyName: "Town of Flower Mound", title: "", email: "", portal: "Not Invited", lastInteraction: "" }],
  },
  {
    companies: [{ id: "accelo-co-65", name: "Town of Flower Mound", status: "Active" }],
    jobs: [{
      id: "accelo-job-69",
      number: 69,
      name: "Business Transformation Cohort Program - Flower Mound",
      companyId: "accelo-co-65",
      companyName: "Town of Flower Mound",
      manager: "Mzee Dillon",
      managerId: "accelo-staff-4",
      contactId: "accelo-ct-9",
      contactName: "James Childers",
      projectType: "Client Work - Standard",
      status: "Active",
      start: "2026-11-06",
      due: "2026-11-06",
      description: "Cohort delivery",
      budgetAmount: 0,
      earnedAmount: 0,
    }],
    milestones: [phase, child],
    tasks: [task],
    invoices: [flowerInvoice],
    invoiceLines: [line],
    resources: [file],
  },
);
assert.equal(flower.projects[0]?.budgetAmount, 5000);
assert.equal(flower.projects[0]?.contactId, "accelo-ct-9");
assert.equal(flower.projects[0]?.notes?.[0]?.body, "Cohort delivery");
assert.equal(flower.projects[0]?.files?.[0]?.name, "invoice_146.pdf");
assert.equal(flower.milestones?.length, 2);
assert.equal(flower.tasks?.[0]?.projectId, "accelo-job-69");
assert.equal(flower.tasks?.[0]?.milestoneId, "accelo-ms-8");
assert.equal(flower.invoices[0]?.projectId, "accelo-job-69");
assert.equal(flower.invoices[0]?.number, "146");
assert.equal(flower.invoices[0]?.lineItems[0]?.description, "Business Transformation Cohort Program - Phase 1 of 2");
assert.equal(flower.invoices[0]?.billToName, "Town of Flower Mound - James Childers");
assert.equal(flower.allocations?.[0]?.memberName, "Mzee Dillon");
assert.equal(flower.allocations?.[0]?.projectRole, "Project Manager");
assert.equal(flower.companies.find((item) => item.id === "accelo-co-65")?.primaryContactId, "accelo-ct-9");
const again = applyAcceloBatch(next, { companies: [{ ...company, name: "North Supply LLC" }] });
assert.equal(again.companies.length, 1);
assert.equal(again.companies[0].name, "North Supply LLC");

const root = dirname(fileURLToPath(import.meta.url));
const ui = readFileSync(join(root, "../components/settings/SettingsAccelo.tsx"), "utf8");
assert.match(ui, /ACCELO_DEPLOYMENT/);
assert.match(ui, /Count Accelo/);
assert.match(ui, /Import into Uhuru/);
assert.equal(acceloImportEnabled(true, "count"), true);
assert.equal(acceloImportEnabled(true, null), true);
assert.equal(acceloImportEnabled(true, "import"), false);
assert.equal(acceloImportEnabled(false, null), false);
const timed = Array.from({ length: 100 }, (_, index) => ({ billable: 1000 - index, nonbillable: 0 }));
const emails = Array.from({ length: 100 }, () => ({ billable: 0, nonbillable: 0 }));
const unsorted = Array.from({ length: 100 }, (_, index) => ({ billable: index, nonbillable: 0 }));
assert.equal(lib.activityScanDone(timed, "billable"), false);
assert.equal(lib.activityScanDone(emails, "billable"), true);
assert.equal(lib.activityScanDone(unsorted, "billable"), false);
assert.equal(lib.activityScanDone([{ billable: 30, nonbillable: 0 }], "billable"), true);
assert.doesNotMatch(ui, /[\u2013\u2014]/);

assert.equal(lib.mapCompany({ id: "71", name: "Accelo company", title: "Northwind Civic Works" }).name, "Northwind Civic Works");
const fromCrumb = lib.mapJob({
  id: "71",
  title: "Riverfront Wayfinding",
  against_type: "company",
  against_id: "71",
  against: "companies/71",
  company: { id: "71", name: "Accelo company" },
  breadcrumbs: [{ table: "company", title: "Northwind Civic Works" }],
});
assert.equal(fromCrumb.companyId, "accelo-co-71");
assert.equal(fromCrumb.companyName, "Northwind Civic Works");
const fromAffiliation = lib.mapJob({
  id: "72",
  title: "Gallery refresh",
  company: { id: "8" },
  affiliation: { company: { id: "8", name: "Harbor Street Partners" } },
});
assert.equal(fromAffiliation.companyId, "accelo-co-8");
assert.equal(fromAffiliation.companyName, "Harbor Street Partners");
const linkedInvoice = lib.mapInvoice({
  id: "9",
  amount: 100,
  against_type: "job",
  against_id: "70",
  affiliation: { company: { id: "71", name: "Northwind Civic Works" }, contact: { firstname: "Riley", surname: "Chen" } },
});
assert.equal(linkedInvoice.companyId, "accelo-co-71");
assert.equal(linkedInvoice.companyName, "Northwind Civic Works");
assert.equal(linkedInvoice.projectId, "accelo-job-70");
assert.equal(linkedInvoice.billToName, "Northwind Civic Works - Riley Chen");

function placeholderCompany(id: string, name: string): Company {
  return {
    id,
    name,
    initials: "AC",
    status: "Active",
    accountManager: "",
    openProjects: 0,
    openTickets: 0,
    lastActivity: "",
    industry: "",
    billingTerms: "Net 30",
    portalContacts: 0,
    tags: [],
    notes: "",
  };
}

const renamed = applyAcceloBatch(
  { ...empty, companies: [placeholderCompany("accelo-co-71", "Accelo company")] },
  {
    jobs: [{
      id: "accelo-job-70",
      number: 70,
      name: "Riverfront Wayfinding",
      companyId: "accelo-co-71",
      companyName: "Northwind Civic Works",
      status: "Active",
      manager: "",
    }],
  },
);
assert.equal(renamed.companies.find((item) => item.id === "accelo-co-71")?.name, "Northwind Civic Works");
assert.equal(renamed.companies.find((item) => item.id === "accelo-co-71")?.initials, "NC");
assert.equal(renamed.projects[0]?.companyName, "Northwind Civic Works");
assert.equal(renamed.companies.find((item) => item.id === "accelo-co-71")?.openProjects, 1);
const kept = applyAcceloBatch(renamed, { companies: [{ id: "accelo-co-71", name: "Accelo company", status: "Active" }] });
assert.equal(kept.companies.find((item) => item.id === "accelo-co-71")?.name, "Northwind Civic Works");
const named = applyAcceloBatch(
  { ...empty, companies: [placeholderCompany("accelo-co-71", "Untitled company")] },
  { companies: [{ id: "accelo-co-71", name: "Brightline Studio", status: "Active" }] },
);
assert.equal(named.companies[0]?.name, "Brightline Studio");
const project: Project = {
  id: "accelo-job-70",
  name: "Riverfront Wayfinding",
  companyId: "accelo-co-71",
  companyName: "Northwind Civic Works",
  manager: "",
  progress: 0,
  status: "Active",
  due: "",
  start: "",
  budgetHours: 0,
  loggedHours: 0,
  marginPct: 0,
  portalShared: false,
  portalContacts: 0,
  projectType: "",
  description: "",
  budgetAmount: 0,
  materials: [],
  files: [],
  notes: [],
  scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
};
const repaired = repairPlaceholderCompanies({
  companies: [placeholderCompany("accelo-co-71", "Accelo company")],
  contacts: [],
  projects: [project],
  invoices: [],
  tickets: [],
});
assert.equal(repaired?.companies[0]?.name, "Northwind Civic Works");
assert.equal(repaired?.projects[0]?.companyName, "Northwind Civic Works");
assert.equal(repairPlaceholderCompanies({ companies: named.companies, contacts: [], projects: [], invoices: [], tickets: [] }), null);

console.log("accelo.verify ok");
