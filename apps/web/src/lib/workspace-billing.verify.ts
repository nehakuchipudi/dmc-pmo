import assert from "node:assert/strict";
import { readPaymentCard, settleWorkspacePlan } from "./workspace-billing";
import type { WorkspaceInstance } from "./service-ops";

const today = new Date(2026, 11, 2);
const card = readPaymentCard(
  { name: "Jordan Lee", number: "4242 4242 4242 4242", exp: "12/28", cvc: "123" },
  today,
);
assert.equal(card.ok, true);
if (card.ok) {
  assert.equal(card.card.brand, "Visa");
  assert.equal(card.card.last4, "4242");
  assert.equal(card.card.exp, "12/28");
  assert.equal(JSON.stringify(card.card).includes("4242424242424242"), false);
}
assert.equal(readPaymentCard({ name: "Jordan Lee", number: "4242424242424241", exp: "12/28", cvc: "123" }, today).ok, false);
assert.equal(readPaymentCard({ name: "", number: "4242424242424242", exp: "12/28", cvc: "123" }, today).ok, false);
assert.equal(readPaymentCard({ name: "Jordan Lee", number: "4242424242424242", exp: "11/26", cvc: "123" }, today).ok, false);
assert.equal(readPaymentCard({ name: "Jordan Lee", number: "378282246310005", exp: "12/28", cvc: "1234" }, today).ok, true);

const trial: WorkspaceInstance = {
  id: "inst-acme",
  name: "Acme",
  owner: "Ada",
  packs: ["project_management", "project_delivery"],
  status: "Trial",
  billing: "trial",
  plan: "trial",
  seats: 5,
  priceMonthly: 149,
  trialEnds: "2026-12-01",
  cardBrand: "Visa",
  cardLast4: "4242",
  cardExp: "12/28",
  cardName: "Ada Admin",
};
const billed = settleWorkspacePlan(trial, "2026-12-02");
assert.equal(billed.billing, "paid");
assert.equal(billed.status, "Active");
assert.equal(billed.plan, "workspace");
assert.equal(settleWorkspacePlan(trial, "2026-11-30"), trial);
const cancelled = settleWorkspacePlan({ ...trial, cancelAtPeriodEnd: true }, "2026-12-02");
assert.equal(cancelled.status, "Cancelled");
assert.equal(cancelled.billing, "trial");
const missing = settleWorkspacePlan({ ...trial, cardLast4: undefined }, "2026-12-02");
assert.equal(missing.status, "Cancelled");
assert.equal(missing.billing, "trial");

console.log("workspace-billing.verify ok");
