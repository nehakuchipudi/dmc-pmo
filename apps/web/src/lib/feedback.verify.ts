import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUPER_ADMIN_EMAIL } from "./access";
import { feedbackMail } from "./feedback";

const mail = feedbackMail("The invoice search missed a paid row.", {
  name: "Jordan Lee",
  email: "jordan@example.com",
  role: "Project Manager",
  firm: "Northwind",
  page: "/app/billing",
});

assert.ok(mail);
assert.equal(mail.to, SUPER_ADMIN_EMAIL);
assert.equal(mail.to, "aishwarya.phalak@dillonmorgan.com");
assert.match(mail.subject, /Uhuru feedback from Jordan Lee/);
assert.match(mail.body, /The invoice search missed a paid row/);
assert.match(mail.body, /jordan@example.com/);
assert.match(mail.body, /Northwind/);
assert.match(mail.body, /\/app\/billing/);
assert.equal(feedbackMail("   ", { name: "", email: "", role: "", firm: "", page: "" }), null);

const root = dirname(fileURLToPath(import.meta.url));
const shell = readFileSync(join(root, "../components/shell/AppShell.tsx"), "utf8");
const dialog = readFileSync(join(root, "../components/shell/FeedbackDialog.tsx"), "utf8");
assert.match(shell, /FeedbackDialog/);
assert.doesNotMatch(shell, /Feedback noted/);
assert.match(dialog, /Send feedback/);
assert.match(dialog, /sendFeedback/);
assert.doesNotMatch(dialog, /aishwarya\.phalak@dillonmorgan\.com/);
assert.doesNotMatch(`${mail.subject}\n${mail.body}`, /[\u2013\u2014]/);

console.log("feedback.verify ok");
