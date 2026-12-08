import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { adjustOpenTickets } from "./ticket-counts";

const companies = [
  { id: "a", openTickets: 2 },
  { id: "b", openTickets: 0 },
];

assert.deepEqual(
  adjustOpenTickets(companies, { companyId: "a", status: "Open" }, { companyId: "a", status: "Resolved" }),
  [{ id: "a", openTickets: 1 }, { id: "b", openTickets: 0 }],
);
assert.equal(
  adjustOpenTickets(companies, { companyId: "a", status: "Open" }, { companyId: "a", status: "In Progress" }),
  companies,
);
assert.deepEqual(
  adjustOpenTickets(companies, { companyId: "a", status: "Open" }, { companyId: "b", status: "Open" }),
  [{ id: "a", openTickets: 1 }, { id: "b", openTickets: 1 }],
);
assert.deepEqual(
  adjustOpenTickets(companies, { companyId: "a", status: "Open" }, { companyId: "b", status: "Resolved" }),
  [{ id: "a", openTickets: 1 }, { id: "b", openTickets: 0 }],
);
assert.deepEqual(
  adjustOpenTickets(companies, { companyId: "a", status: "Resolved" }, { companyId: "b", status: "Open" }),
  [{ id: "a", openTickets: 2 }, { id: "b", openTickets: 1 }],
);

const root = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(root, "../app/app/tickets/page.tsx"), "utf8");
const form = readFileSync(join(root, "../components/tickets/TicketForm.tsx"), "utf8");
const store = readFileSync(join(root, "store.ts"), "utf8");
assert.match(page, /TicketStatusMenu/);
assert.match(page, /Edit ticket/);
assert.match(page, /Delete ticket/);
assert.match(page, /MoreHorizontal/);
assert.match(form, /SLA Due/);
assert.match(form, /type="date"/);
assert.match(form, /Assignee/);
assert.match(store, /deleteTicket/);
assert.match(store, /adjustOpenTickets/);

console.log("ticket-counts.verify ok");
