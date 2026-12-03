import assert from "node:assert/strict";
import {
  seedActivities,
  seedCompanies,
  seedContacts,
  seedInvoices,
  seedProjects,
  seedRetainers,
  seedTasks,
  seedTickets,
  seedTimeEntries,
  staticRecordIds,
} from "./seed";
import { seedAllocations, seedObjectives, seedPortfolios } from "./ppm-seed";
import { EMPTY_WORKSPACE_GENERATION, emptyWorkspaceData, restoreImportedRows, workspacePatch } from "./workspace-snapshot";

assert.equal(seedCompanies.length, 0);
assert.equal(seedContacts.length, 0);
assert.equal(seedProjects.length, 0);
assert.equal(seedTickets.length, 0);
assert.equal(seedTasks.length, 0);
assert.equal(seedInvoices.length, 0);
assert.equal(seedTimeEntries.length, 0);
assert.equal(seedActivities.length, 0);
assert.equal(seedRetainers.length, 0);
assert.equal(seedObjectives.length, 0);
assert.equal(seedPortfolios.length, 0);
assert.equal(seedAllocations.length, 0);
assert.deepEqual(staticRecordIds([]), [{ id: "_" }]);

const stale = workspacePatch({
  version: 1,
  data: {
    companies: [{ id: "c-new", name: "Acme" }],
    team: [{ id: "tm-dm" }],
    enabledPacks: ["service_operations"],
    workOrders: [{ id: "wo-keep" }],
  },
});
assert.equal(stale.seedGeneration, EMPTY_WORKSPACE_GENERATION);
assert.deepEqual(stale.companies, [{ id: "c-new", name: "Acme" }]);
assert.deepEqual(stale.team, [{ id: "tm-dm" }]);
assert.deepEqual(stale.enabledPacks, ["service_operations"]);
assert.deepEqual(stale.workOrders, [{ id: "wo-keep" }]);

const fresh = workspacePatch({
  version: 1,
  data: { seedGeneration: EMPTY_WORKSPACE_GENERATION, companies: [{ id: "c-new", name: "Acme" }] },
});
assert.deepEqual(fresh.companies, [{ id: "c-new", name: "Acme" }]);
assert.equal(emptyWorkspaceData().seedGeneration, EMPTY_WORKSPACE_GENERATION);
assert.equal((emptyWorkspaceData().billingRates as unknown[]).length, 0);
assert.equal((emptyWorkspaceData().taxCodes as unknown[]).length, 0);
assert.ok(Array.isArray(stale.billingRates) && (stale.billingRates as unknown[]).length > 0);
assert.ok(Array.isArray(stale.taxCodes) && (stale.taxCodes as unknown[]).length > 0);

const kept = restoreImportedRows(
  { version: 1, data: { companies: [{ id: "c-dmc", name: "Dillon Morgan Consulting" }], invoices: [] } },
  {
    version: 1,
    data: {
      companies: [
        { id: "c-dmc", name: "Dillon Morgan Consulting" },
        { id: "accelo-co-12", name: "City of Garland" },
      ],
      invoices: [{ id: "accelo-inv-3", number: "3", amount: 40000 }],
    },
  },
);
assert.ok((kept.data.companies as { id: string }[]).some((row) => row.id === "accelo-co-12"));
assert.equal((kept.data.invoices as { id: string }[])[0]?.id, "accelo-inv-3");

console.log("empty-workspace.verify ok");
