import assert from "node:assert/strict";
import { NAV_MODULES } from "./modules";
import { PRODUCT_TOPICS, answerProductKnowledge, askAiCapabilityText, fallbackProductAnswer } from "./product-knowledge";

assert.ok(PRODUCT_TOPICS.length >= 18);
assert.ok(PRODUCT_TOPICS.every((topic) => topic.summary && topic.howTo.length && topic.canDo.length));
assert.doesNotMatch(PRODUCT_TOPICS.map((topic) => `${topic.summary} ${topic.howTo.join(" ")}`).join("\n"), /[\u2013\u2014]/);

const chain = answerProductKnowledge("How do Strategy, Ideas, Portfolios, and Projects connect?", { role: "admin" });
assert.equal(chain?.topicId, "ideas-projects");
assert.match(chain?.text ?? "", /not modules in Uhuru/);
assert.match(chain?.text ?? "", /Convert/);

const canDo = answerProductKnowledge("What can you do?", { role: "pm" });
assert.equal(canDo?.topicId, "ask-ai");

const staffStrategy = answerProductKnowledge("Explain Strategy", { role: "staff" });
assert.match(staffStrategy?.text ?? "", /not modules in Uhuru/i);
assert.doesNotMatch(askAiCapabilityText("admin"), /Portfolios|Strategy,/);
for (const item of NAV_MODULES) assert.match(askAiCapabilityText(), new RegExp(item.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
const documents = answerProductKnowledge("How do I use Documents?", { role: "admin" });
assert.match(documents?.text ?? "", /Documents/);

const fallback = fallbackProductAnswer("admin");
assert.match(fallback.text, /Uhuru/);
assert.doesNotMatch(fallback.text, /[\u2013\u2014]/);
assert.match(askAiCapabilityText("admin"), /Admin/);
assert.match(fallback.text, /Current modules/);

console.log("product-knowledge.verify ok", PRODUCT_TOPICS.length, "topics");
