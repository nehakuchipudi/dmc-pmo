import assert from "node:assert/strict";
import {
  companyHref,
  companyInsights,
  companyManagedBy,
  companyOpenProjects,
  companyOpenTickets,
  companyRosterMetrics,
  filterCompanyRoster,
  rosterPage,
  sharePercents,
  sortCompanies,
} from "./company-roster";
import type { Company } from "./types";

function company(partial: Partial<Company> & Pick<Company, "id" | "name" | "status">): Company {
  return {
    initials: "CO",
    accountManager: "",
    openProjects: 0,
    openTickets: 0,
    lastActivity: "",
    industry: "",
    billingTerms: "",
    portalContacts: 0,
    ...partial,
  };
}

const book: Company[] = [
  company({ id: "c1", name: "Dillon Morgan Consulting", status: "Active", companyKind: "Consultant", accountManager: "M. Doyle", openProjects: 1, openTickets: 2, createdAt: "2026-01-02", lastActivity: "Nov 13, 2026" }),
  company({ id: "c2", name: "City of Garland", status: "Active", companyKind: "Client", accountManager: "A. Chen", openProjects: 4, openTickets: 0, createdAt: "2026-03-01", lastActivity: "Aug 24, 2026" }),
  company({ id: "c3", name: "Example Vendor", status: "Prospect", companyKind: "Contractor", accountManager: "M. Doyle", openProjects: 0, openTickets: 1, createdAt: "2026-04-01" }),
  company({ id: "c4", name: "North Agency", status: "Overdue Inv.", companyKind: "Agency", accountManager: "P. Rivera", openProjects: 2, openTickets: 0 }),
  company({ id: "c5", name: "Untitled company", status: "Active", companyKind: "Client", accountManager: "", openProjects: 9, openTickets: 0 }),
];

const active = filterCompanyRoster(book, {
  scope: "chip",
  chip: "All Active Companies",
  kind: "all",
  status: "Active",
  manager: "all",
  search: "",
});
assert.deepEqual(active.map((row) => row.id), ["c1", "c2", "c5"]);

const withOverdue = filterCompanyRoster(book, {
  scope: "chip",
  chip: "All Active Companies",
  kind: "all",
  status: "all",
  manager: "all",
  search: "",
});
assert.deepEqual(withOverdue.map((row) => row.id), ["c1", "c2", "c4", "c5"]);

const prospects = filterCompanyRoster(book, {
  scope: "chip",
  chip: "Prospects",
  kind: "all",
  status: "Prospect",
  manager: "all",
  search: "",
});
assert.deepEqual(prospects.map((row) => row.id), ["c3"]);

const mine = filterCompanyRoster(book, {
  scope: "chip",
  chip: "Managed By Me",
  kind: "all",
  status: "all",
  manager: "all",
  search: "",
  userName: "Morgan Doyle",
});
assert.deepEqual(mine.map((row) => row.id), ["c1", "c3"]);
assert.equal(companyManagedBy(book[1], "Alex Chen"), true);
assert.equal(companyManagedBy(book[1], "Dillon Morgan"), false);

const recent = filterCompanyRoster(book, {
  scope: "chip",
  chip: "Recently Created",
  kind: "all",
  status: "all",
  manager: "all",
  search: "vendor",
});
assert.deepEqual(recent.map((row) => row.id), ["c3"]);

const clients = filterCompanyRoster(book, {
  scope: "book",
  chip: "All Active Companies",
  kind: "Client",
  status: "all",
  manager: "all",
  search: "",
});
assert.deepEqual(clients.map((row) => row.id), ["c2", "c5"]);

const projects = [
  { companyId: "c2", status: "Active" as const },
  { companyId: "c2", status: "Completed" as const },
  { companyId: "c2", status: "Cancelled" as const },
];
assert.equal(companyOpenProjects(book[1], projects), 1);
assert.equal(companyOpenProjects(book[0], projects), 1);
assert.equal(companyOpenTickets(book[0], [{ companyId: "c1", status: "Open" }, { companyId: "c1", status: "Resolved" }]), 1);

const metrics = companyRosterMetrics(book, projects, [{ companyId: "c1", status: "Open" }]);
assert.equal(metrics.total, 5);
assert.equal(metrics.active, 3);
assert.equal(metrics.openProjects, 1 + 1 + 0 + 2 + 9);
assert.equal(metrics.openTickets, 1 + 0 + 1 + 0 + 0);

const insights = companyInsights(book);
assert.deepEqual(insights.map((row) => row.label), ["Client", "Consultant", "Vendor", "Other"]);
assert.equal(insights.reduce((sum, row) => sum + row.pct, 0), 100);
assert.equal(insights.find((row) => row.label === "Client")?.value, 2);
assert.equal(insights.find((row) => row.label === "Vendor")?.value, 1);
assert.equal(insights.find((row) => row.label === "Other")?.value, 1);
assert.deepEqual(sharePercents([0, 0, 0]), [0, 0, 0]);

const counts = new Map(book.map((row) => [row.id, { projects: row.openProjects, tickets: row.openTickets }]));
const byName = sortCompanies(book, "name", "asc", counts);
assert.equal(byName.at(-1)?.id, "c5");
assert.equal(byName[0]?.name, "City of Garland");

const page = rosterPage(25, 3, 10);
assert.equal(page.current, 3);
assert.equal(page.start, 20);
assert.equal(page.end, 25);
assert.deepEqual(rosterPage(0, 4, 10), { pages: 1, current: 1, start: 0, end: 0 });
assert.equal(companyHref("c 1"), "/app/companies/view/?id=c%201");
assert.equal(companyHref("c1", "Contacts"), "/app/companies/view/?id=c1&tab=Contacts");
assert.equal(companyHref("c1", "Overview"), "/app/companies/view/?id=c1");
