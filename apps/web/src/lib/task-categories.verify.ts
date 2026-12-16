import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { taskCategories, taskCategoryValue } from "./task-categories";

const dmc = taskCategories(true);
const other = taskCategories(false);
assert.deepEqual(dmc, [
  "Project",
  "DMC Academy",
  "Internal Ops & Strategies",
  "Sales & Marketing",
  "VirtualX",
  "Program Office",
  "Technology",
  "Others",
]);
assert.equal(other.includes("DMC Academy"), false);
assert.equal(other.includes("VirtualX"), false);
assert.ok(other.includes("Program Office"));
assert.ok(other.includes("Technology"));
assert.ok(other.includes("Others"));
assert.equal(taskCategoryValue("Project", "ignored"), "Project");
assert.equal(taskCategoryValue("Others", "  Field ops "), "Field ops");
assert.equal(taskCategoryValue("Others", "   "), "Others");

const root = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(root, "../app/app/work/page.tsx"), "utf8");
const form = readFileSync(join(root, "../components/CreateForms.tsx"), "utf8");
assert.doesNotMatch(page, /Daily Timesheet/);
assert.match(page, /New Task/);
assert.match(form, /Task Name/);
assert.match(form, /Start Date/);
assert.match(form, /Due Date/);
assert.match(form, /Assigned To/);
assert.match(form, /Attachment/);
assert.match(form, /taskCategories/);

console.log("task-categories.verify ok");
