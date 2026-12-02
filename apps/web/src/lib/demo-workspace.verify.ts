import assert from "node:assert/strict";
import { composeActivityFeed, formatRecordStamp } from "./activity";
import { DMC_CONSULTING_NAME, DMC_INTERNAL_PROJECT_NAME } from "./dmc-internal-project";
import { emptyDemoState, DEMO_WORKSPACE_GENERATION, withDemoWorkspace } from "./demo-workspace";
import { SAN_ANGELO_COMPANY_NAME, SAN_ANGELO_PROJECT_NAME } from "./san-angelo";
import { seedCompanies, seedInvoices, seedProjects, seedTickets } from "./seed";
import { seedIdeas, seedObjectives } from "./ppm-seed";
import { todayIso } from "./timesheet";

assert.equal(seedCompanies.length, 0);
assert.equal(seedProjects.length, 0);
assert.equal(seedTickets.length, 0);
assert.equal(seedInvoices.length, 0);
assert.equal(seedIdeas.length, 0);
assert.equal(seedObjectives.length, 0);

const empty = withDemoWorkspace(emptyDemoState());
assert.ok(empty);
assert.equal(empty.demoWorkspaceGeneration, DEMO_WORKSPACE_GENERATION);
assert.equal(empty.companies.length, 2);
assert.equal(empty.companies[0].name, DMC_CONSULTING_NAME);
assert.equal(empty.companies[1].name, SAN_ANGELO_COMPANY_NAME);
assert.equal(empty.projects.length, 2);
assert.equal(empty.projects[0].name, DMC_INTERNAL_PROJECT_NAME);
assert.equal(empty.projects[1].name, SAN_ANGELO_PROJECT_NAME);
assert.ok(!empty.companies.some((row) => row.id === "c-cascade"));
assert.ok(!empty.companies.some((row) => row.id === "c-rowlett"));
assert.ok(!empty.companies.some((row) => row.id === "c-melissa"));
assert.ok(!empty.projects.some((row) => row.id === "p-warehouse"));
assert.ok(!empty.projects.some((row) => row.id === "p-dmc-playbook"));
assert.ok(empty.tasks.length > 10);
assert.ok(empty.tickets.every((row) => row.companyId === empty.companies[0].id));
assert.ok(empty.invoices.every((row) => row.companyId === empty.companies[0].id));
assert.ok(empty.timeEntries.every((row) => empty.projects.some((project) => project.id === row.projectId)));
assert.ok(empty.retainers.every((row) => row.companyId === empty.companies[0].id));
assert.ok(empty.workOrders.every((row) => row.companyId === empty.companies[0].id));
assert.ok(empty.workOrders.some((row) => row.status === "Pending approval"));
assert.ok(empty.workOrders.some((row) => row.status === "Scheduled"));
assert.equal(empty.workspaceInstances.length, 1);
assert.equal(empty.workspaceInstances[0].id, "inst-dmc");
assert.equal(withDemoWorkspace(empty), null);

const today = todayIso();
assert.ok(empty.timeEntries.filter((row) => row.id.startsWith("te-dmc-")).every((row) => row.date <= today));
assert.ok(empty.activities.filter((row) => row.id.startsWith("a-dmc-")).every((row) => row.when.slice(0, 10) <= today));
assert.ok(empty.tickets.every((row) => row.submitted <= today));
assert.ok(empty.ticketMessages.every((row) => row.createdAt.slice(0, 10) <= today));
const scheduled = empty.workOrders.find((row) => row.status === "Scheduled");
assert.ok(scheduled && scheduled.scheduled >= today);

const repaired = withDemoWorkspace({
  ...empty,
  timeEntries: empty.timeEntries.map((row) => (row.id === "te-dmc-fri" ? { ...row, date: "2099-12-04" } : row)),
  activities: empty.activities.map((row) =>
    row.id === "a-dmc-2" ? { ...row, when: "2099-12-03 11:05", at: "2099-12-03T11:05:00" } : row,
  ),
});
assert.ok(repaired);
const repairedFri = repaired.timeEntries.find((row) => row.id === "te-dmc-fri");
const repairedNote = repaired.activities.find((row) => row.id === "a-dmc-2");
assert.ok(repairedFri && repairedFri.date <= today && repairedFri.date !== "2099-12-04");
assert.ok(repairedNote && repairedNote.when.slice(0, 10) <= today);
assert.equal(withDemoWorkspace(repaired), null);

const feed = composeActivityFeed({
  activities: repaired.activities,
  projects: repaired.projects,
  tasks: repaired.tasks,
  timeEntries: [...repaired.timeEntries, { ...repaired.timeEntries[0], id: "te-future", date: "2099-01-02", hours: 1 }],
  milestones: repaired.milestones,
});
assert.ok(feed.some((item) => item.entityId === "te-dmc-fri"));
assert.ok(!feed.some((item) => item.entityId === "te-future" || item.when.includes("2099") || item.at?.startsWith("2099")));
assert.equal(formatRecordStamp("2023-09-28 14:05"), "Sep 28, 2023");
assert.equal(formatRecordStamp("Aug 2, 2026"), "Aug 2, 2026");
assert.match(formatRecordStamp(`${today} 11:05`), /^Today,/);

const host = repaired.projects[0];
const ranked = composeActivityFeed({
  activities: [
    {
      id: "a-2023",
      type: "comment",
      actor: "Brita Van Horne",
      action: "Updates from 9/29: Kickoff meeting held on 9/28/2023",
      text: "Updates from 9/29: Kickoff meeting held on 9/28/2023",
      projectId: host.id,
      companyId: host.companyId,
      when: "",
    },
  ],
  projects: [
    {
      ...host,
      notes: [
        ...(host.notes ?? []),
        {
          id: "n-old",
          author: "Will Guerin",
          body: "Team met on 9/29/2023 to discuss intake.",
          createdAt: "",
          visibility: "internal",
        },
      ],
    },
  ],
  tasks: [],
  timeEntries: [{ ...repaired.timeEntries[0], id: "te-today", projectId: host.id, date: today, hours: 2 }],
  milestones: [],
});
assert.ok(ranked[0]?.id === "derived-time-te-today" || ranked[0]?.id === "derived-time-approval-te-today");
assert.ok(ranked.findIndex((item) => item.id === "a-2023") > 0);
assert.ok(ranked.findIndex((item) => item.id === "derived-note-n-old") > 0);
assert.ok((ranked.find((item) => item.id === "a-2023")?.at || "").startsWith("2023-09-28"));

const revived = withDemoWorkspace({
  ...empty,
  companies: [
    ...empty.companies,
    {
      id: "c-cascade",
      name: "Cascade Ventures",
      initials: "CV",
      status: "Active",
      accountManager: "J. Alvarez",
      openProjects: 1,
      openTickets: 0,
      lastActivity: "Sep 12, 2026",
      industry: "Logistics",
      billingTerms: "Net 30",
      portalContacts: 1,
    },
  ],
  projects: [
    ...empty.projects,
    {
      id: "p-warehouse",
      number: 900,
      name: "Q3 Warehouse Rollout",
      companyId: "c-cascade",
      companyName: "Cascade Ventures",
      manager: "J. Kim",
      progress: 40,
      status: "Active",
      start: "2026-07-01",
      due: "2026-09-30",
      budgetHours: 400,
      loggedHours: 120,
      marginPct: 28,
      portalShared: true,
      portalContacts: 1,
      projectType: "Client Work",
      description: "Warehouse rollout",
      budgetAmount: 80000,
      materials: [],
      files: [],
      notes: [],
      scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
    },
  ],
});
assert.ok(revived);
assert.equal(revived.companies.length, 2);
assert.equal(revived.companies[0].name, DMC_CONSULTING_NAME);
assert.equal(revived.companies[1].name, SAN_ANGELO_COMPANY_NAME);
assert.equal(revived.projects.length, 2);
assert.equal(revived.projects[0].name, DMC_INTERNAL_PROJECT_NAME);
assert.equal(revived.projects[1].name, SAN_ANGELO_PROJECT_NAME);

const leftoverNav = withDemoWorkspace({
  ...empty,
  recentlyViewed: [
    { type: "company", id: "c-cascade", label: "Cascade Ventures" },
    { type: "project", id: empty.projects[0].id, label: DMC_INTERNAL_PROJECT_NAME },
  ],
  focusCompanyId: "c-cascade",
});
assert.ok(leftoverNav);
assert.deepEqual(
  leftoverNav.recentlyViewed,
  [{ type: "project", id: empty.projects[0].id, label: DMC_INTERNAL_PROJECT_NAME }],
);
assert.equal(leftoverNav.focusCompanyId, null);

const stale = withDemoWorkspace({
  ...empty,
  demoWorkspaceGeneration: "play-v2",
  companies: [
    ...empty.companies,
    {
      id: "c-cascade",
      name: "Cascade Ventures",
      initials: "CV",
      status: "Active",
      accountManager: "J. Alvarez",
      openProjects: 1,
      openTickets: 0,
      lastActivity: "Sep 12, 2026",
      industry: "Logistics",
      billingTerms: "Net 30",
      portalContacts: 1,
    },
  ],
  projects: [
    ...empty.projects,
    {
      id: "p-warehouse",
      number: 900,
      name: "Q3 Warehouse Rollout",
      companyId: "c-cascade",
      companyName: "Cascade Ventures",
      manager: "J. Kim",
      progress: 40,
      status: "Active",
      start: "2026-07-01",
      due: "2026-09-30",
      budgetHours: 400,
      loggedHours: 120,
      marginPct: 28,
      portalShared: true,
      portalContacts: 1,
      projectType: "Client Work",
      description: "Warehouse rollout",
      budgetAmount: 80000,
      materials: [],
      files: [],
      notes: [],
      scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
    },
  ],
});
assert.ok(stale);
assert.equal(stale.companies.length, 2);
assert.equal(stale.companies[0].name, DMC_CONSULTING_NAME);
assert.equal(stale.companies[1].name, SAN_ANGELO_COMPANY_NAME);
assert.equal(stale.projects.length, 2);
assert.equal(stale.projects[0].name, DMC_INTERNAL_PROJECT_NAME);
assert.equal(stale.projects[1].name, SAN_ANGELO_PROJECT_NAME);

const existing = withDemoWorkspace({
  ...emptyDemoState(),
  companies: [
    {
      id: "c-yoa5boy",
      name: DMC_CONSULTING_NAME,
      initials: "DM",
      status: "Active",
      accountManager: "M. Doyle",
      openProjects: 0,
      openTickets: 0,
      lastActivity: "Nov 13, 2026",
      industry: "Professional Services",
      billingTerms: "Net 30",
      portalContacts: 0,
    },
  ],
});
assert.ok(existing);
assert.equal(existing.companies.filter((row) => row.name === DMC_CONSULTING_NAME).length, 1);
assert.equal(existing.companies.length, 2);
assert.equal(existing.projects.find((row) => row.name === DMC_INTERNAL_PROJECT_NAME)?.companyId, "c-yoa5boy");
assert.equal(existing.projects.find((row) => row.name === SAN_ANGELO_PROJECT_NAME)?.companyName, SAN_ANGELO_COMPANY_NAME);
assert.equal(existing.projects.length, 2);
assert.ok(existing.tickets.some((row) => row.companyId === "c-yoa5boy"));
assert.ok(existing.retainers.some((row) => row.companyId === "c-yoa5boy"));
assert.ok(existing.workOrders.some((row) => row.companyId === "c-yoa5boy"));

const imported = withDemoWorkspace({
  ...empty,
  demoWorkspaceGeneration: "play-v2",
  companies: [
    ...empty.companies,
    {
      id: "accelo-co-12",
      name: "City of Garland",
      initials: "CG",
      status: "Active",
      accountManager: "Mzee Dillon",
      openProjects: 1,
      openTickets: 0,
      lastActivity: "Nov 27, 2023",
      industry: "Government",
      billingTerms: "Net 30",
      portalContacts: 0,
    },
  ],
  projects: [
    ...empty.projects,
    {
      id: "accelo-job-70",
      number: 70,
      name: "City of Garland Council Agenda Process Improvement",
      companyId: "accelo-co-12",
      companyName: "City of Garland",
      manager: "Mzee Dillon",
      progress: 100,
      status: "Completed",
      start: "2023-10-01",
      due: "2023-12-31",
      budgetHours: 40,
      loggedHours: 12,
      marginPct: 0,
      portalShared: false,
      portalContacts: 0,
      projectType: "Client Work",
      description: "Imported from Accelo",
      budgetAmount: 40000,
      materials: [],
      files: [],
      notes: [],
      scope: { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
    },
  ],
  invoices: [
    ...empty.invoices,
    {
      id: "accelo-inv-3",
      number: "3",
      companyId: "accelo-co-12",
      companyName: "City of Garland",
      amount: 40000,
      terms: "Net 30",
      due: "2023-11-24",
      status: "Paid",
      projectId: "accelo-job-70",
      title: "Agenda Wk 1 & 2",
      lineItems: [],
    },
  ],
});
assert.ok(imported);
assert.ok(imported.companies.some((row) => row.id === "accelo-co-12" && row.name === "City of Garland"));
assert.ok(imported.projects.some((row) => row.id === "accelo-job-70"));
assert.ok(imported.invoices.some((row) => row.id === "accelo-inv-3" && row.amount === 40000));
assert.equal(imported.demoWorkspaceGeneration, DEMO_WORKSPACE_GENERATION);

console.log("demo-workspace.verify ok");
