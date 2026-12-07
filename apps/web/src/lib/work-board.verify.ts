import assert from "node:assert/strict";
import { deadlineColumnKey } from "./work-board";

const today = "2026-12-07";

assert.equal(deadlineColumnKey("2025-06-03", true, today), "Later");
assert.equal(deadlineColumnKey("2026-08-12", false, today), "Overdue");
assert.equal(deadlineColumnKey("2026-12-06", false, today), "Overdue");
assert.equal(deadlineColumnKey("2026-12-06", true, today), "Later");
assert.equal(deadlineColumnKey("2026-12-07", false, today), "This week");
assert.equal(deadlineColumnKey("2026-12-13", true, today), "This week");
assert.equal(deadlineColumnKey("2026-12-14", false, today), "Next week");
assert.equal(deadlineColumnKey("2026-12-20", false, today), "Next week");
assert.equal(deadlineColumnKey("2026-12-21", false, today), "Later");
assert.equal(deadlineColumnKey("", false, today), "Later");

console.log("work-board.verify ok");
