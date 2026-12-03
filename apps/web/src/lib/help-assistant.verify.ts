import assert from "node:assert/strict";
import { answerHelpQuestion, helpStarters } from "./help-assistant";
import { HELP_ARTICLES, articlesForAudience } from "./help-guide";
import { liveHelpHref } from "./help-live";

assert.ok(HELP_ARTICLES.length >= 28, "guide should cover every module");
assert.ok(articlesForAudience("internal").some((article) => article.id === "billing"));
assert.ok(articlesForAudience("portal").some((article) => article.id === "portal-tickets"));
assert.equal(
  articlesForAudience("internal").some((article) => article.id === "portal-tickets"),
  false,
);

const invoice = answerHelpQuestion("How do I create an invoice?", [], { role: "admin" });
assert.equal(invoice.articleId, "billing");
assert.match(invoice.text, /New Invoice/);
assert.match(invoice.text, /Preview PDF/);
assert.match(invoice.text, /deliverable/);
assert.match(invoice.text, /Save & Send PDF/);
assert.ok(invoice.hrefs.some((link) => link.href === "/app/billing"));

const staffBilling = answerHelpQuestion("How do I create an invoice?", [], { role: "staff" });
assert.match(staffBilling.text, /cannot open this module/i);

const role = answerHelpQuestion("What can Staff do?", [], { role: "admin" });
assert.match(role.text, /Staff works assigned tasks/);

const time = answerHelpQuestion("How do I log time?", [], { role: "staff" });
assert.equal(time.articleId, "timesheets");

const portal = answerHelpQuestion("How do I raise a ticket?", [], { role: "client", audience: "portal" });
assert.equal(portal.articleId, "portal-tickets");

const miss = answerHelpQuestion("what is the weather in paris", [], { role: "pm" });
assert.match(miss.text, /Uhuru/i);
assert.doesNotMatch(miss.text, /did not find/i);

const chain = answerHelpQuestion("How do Strategy, Ideas, Portfolios, and Projects connect?", [], { role: "admin" });
assert.match(chain.text, /not modules in Uhuru/i);
assert.match(chain.text, /Ideas capture demand/i);
assert.match(chain.text, /Convert an idea/i);
assert.doesNotMatch(chain.text, /Portfolios fund/i);
assert.equal(articlesForAudience("internal").some((article) => article.id === "strategy"), false);
assert.equal(articlesForAudience("internal").some((article) => article.id === "portfolios"), false);
assert.equal(liveHelpHref("/app/ideas"), true);
assert.equal(liveHelpHref("/app/strategy"), false);
const hello = answerHelpQuestion("hello", [], { role: "admin" });
assert.match(hello.text, /Timesheets/);
assert.doesNotMatch(hello.text, /Portfolios/);
assert.doesNotMatch(hello.text, /Strategy, Ideas/);

const canDo = answerHelpQuestion("What can you do?", [], { role: "admin" });
assert.match(canDo.text, /Ask AI/i);

assert.ok(helpStarters("finance").some((item) => /invoice/i.test(item)));
assert.ok(helpStarters("client").some((item) => /ticket/i.test(item)));

console.log("help-assistant.verify ok", HELP_ARTICLES.length, "articles");
