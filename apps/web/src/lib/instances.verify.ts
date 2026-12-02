import assert from "node:assert/strict";
import { DMC_CONSULTING_NAME, DMC_INTERNAL_PROJECT_ID } from "./dmc-internal-project";
import { customerWorkspaceSnapshot, instanceFromOffer, isDmcInstance, monthlyPrice, offerFromSearch, offerSearch, workspaceOfferAction } from "./instances";
import { SAN_ANGELO_PROJECT_NAME } from "./san-angelo";
import { DEFAULT_INSTANCES, instanceAdminLabel, withDmcInstanceIdentity } from "./service-ops";
import { mergeWorkspace, workspacePatch } from "./workspace-snapshot";

const sampleOffer = { token: "abc", firm: "Acme", email: "owner@acme.example", seats: 5, plan: "trial" as const };
assert.equal(workspaceOfferAction("aishwarya.phalak@dillonmorgan.com", sampleOffer, false), "ignore");
assert.equal(workspaceOfferAction("owner@acme.example", sampleOffer, true), "ignore");
assert.equal(workspaceOfferAction("owner@acme.example", sampleOffer, false), "accept");
assert.equal(workspaceOfferAction("other@acme.example", sampleOffer, false), "mismatch");
assert.equal(workspaceOfferAction("owner@acme.example", null, false), "ignore");
assert.equal(isDmcInstance("default"), true);
assert.equal(isDmcInstance("inst-dmc"), true);
assert.equal(isDmcInstance("inst-acme"), false);
assert.equal(monthlyPrice(5), 149);
assert.equal(monthlyPrice(7), 199);
assert.equal(monthlyPrice(1), 149);

const offer = offerFromSearch(new URLSearchParams(offerSearch({
  token: "abc123",
  firm: "Acme Public Works",
  email: "owner@acme.example",
  seats: 6,
  plan: "trial",
  instanceId: "inst-acme",
}).split("?")[1]));
assert.equal(offer?.firm, "Acme Public Works");
assert.equal(offer?.instanceId, "inst-acme");
assert.equal(offer?.seats, 6);

const instance = instanceFromOffer(offer!, "Ada Admin");
const snapshot = customerWorkspaceSnapshot(instance);
assert.equal((snapshot.data.companies as unknown[]).length, 0);
assert.equal((snapshot.data.projects as unknown[]).length, 0);
assert.equal((snapshot.data.contacts as unknown[]).length, 0);
assert.equal((snapshot.data.team as unknown[]).length, 0);
const blob = JSON.stringify(snapshot.data);
assert.equal(blob.includes(DMC_INTERNAL_PROJECT_ID), false);
assert.equal(blob.includes(DMC_CONSULTING_NAME), false);
assert.equal(blob.includes(SAN_ANGELO_PROJECT_NAME), false);
assert.equal(instance.billing, "trial");
assert.equal(instance.priceMonthly, 174);
assert.equal(instanceFromOffer({ ...offer!, plan: "workspace" }, "Ada Admin").priceMonthly, 174);
assert.equal(offerSearch({ ...offer!, card: { brand: "Visa", last4: "4242", exp: "12/28", name: "Ada Admin" } }).includes("4242"), false);

const merged = mergeWorkspace(
  {
    version: 1,
    data: {
      workspaceInstances: [{ id: "inst-acme", billing: "invited", name: "Acme Public Works" }],
      projects: [],
    },
  },
  {
    version: 1,
    data: {
      workspaceInstances: [{ id: "inst-acme", billing: "trial", name: "Acme Public Works", seats: 8 }],
      projects: [{ id: "p-civic", name: "Civic Center" }],
    },
  },
);
const instances = merged.data.workspaceInstances as { billing?: string; seats?: number }[];
const projects = merged.data.projects as { name: string }[];
assert.equal(instances[0]?.billing, "trial");
assert.equal(instances[0]?.seats, 8);
assert.equal(projects[0]?.name, "Civic Center");

assert.equal(DEFAULT_INSTANCES[0]?.name, "Dillon Morgan Consulting Inc.");
assert.equal(DEFAULT_INSTANCES[0]?.owner, "Aishwarya Phalak");
assert.equal(DEFAULT_INSTANCES[0]?.adminEmail, "aishwarya.phalak@dillonmorgan.com");
assert.equal(
  instanceAdminLabel(DEFAULT_INSTANCES[0]),
  "Aishwarya Phalak (aishwarya.phalak@dillonmorgan.com)",
);
const repaired = withDmcInstanceIdentity([
  { id: "inst-dmc", name: "Dillon Morgan", status: "Active", packs: [], owner: "Dillon Morgan" },
  { id: "inst-acme", name: "Acme", status: "Trial", packs: [], owner: "owner@acme.example", adminEmail: "owner@acme.example" },
]);
assert.equal(repaired[0]?.name, "Dillon Morgan Consulting Inc.");
assert.equal(repaired[0]?.adminEmail, "aishwarya.phalak@dillonmorgan.com");
assert.equal(repaired[1]?.name, "Acme");
assert.equal(instanceAdminLabel(repaired[1]), "owner@acme.example");
assert.equal(withDmcInstanceIdentity(repaired), repaired);
const patched = workspacePatch({
  version: 1,
  data: {
    workspaceInstances: [{ id: "inst-dmc", name: "Dillon Morgan", status: "Active", packs: [], owner: "Dillon Morgan" }],
  },
});
const patchedRows = patched.workspaceInstances as { name: string; owner: string; adminEmail: string }[];
assert.equal(patchedRows[0]?.name, "Dillon Morgan Consulting Inc.");
assert.equal(patchedRows[0]?.owner, "Aishwarya Phalak");
assert.equal(patchedRows[0]?.adminEmail, "aishwarya.phalak@dillonmorgan.com");

console.log("workspace instances ok");
