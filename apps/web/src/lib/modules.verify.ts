import assert from "node:assert/strict";
import { DEFAULT_PACKS, NAV_GROUPS, NAV_MODULES, PACKS, customerModuleVisible, hasPack, homeSectionOn, isModuleEnabled, packForHref, packsOf } from "./modules";
import { canUsePack, DEFAULT_ROLE_PACKS, packsForRole } from "./service-ops";

assert.equal(PACKS.length, 3);
assert.equal(NAV_GROUPS.length, 8);
assert.ok(NAV_MODULES.every((item) => !item.pack || PACKS.some((pack) => pack.id === item.pack)));
assert.ok(NAV_MODULES.every((item) => NAV_GROUPS.some((group) => group.id === item.group)));
assert.equal(packForHref("/app/work-orders"), "service_operations");
assert.equal(packForHref("/app/projects"), "project_delivery");
assert.equal(packForHref("/app/companies"), "project_management");
assert.equal(packForHref("/app/quotes"), "project_delivery");
assert.equal(packForHref("/app/automations"), "project_management");
assert.equal(packForHref("/app/home"), null);
assert.equal(packForHref("/app/settings"), null);
assert.deepEqual(packsOf(undefined), DEFAULT_PACKS);
assert.deepEqual(packsOf([]), []);
assert.equal(hasPack(["service_operations"], "service_operations"), true);
assert.equal(canUsePack("service_operations", DEFAULT_PACKS, "admin", DEFAULT_ROLE_PACKS), true);
assert.equal(canUsePack("service_operations", DEFAULT_PACKS, "finance", DEFAULT_ROLE_PACKS), false);
assert.equal(isModuleEnabled("/app/ideas", DEFAULT_PACKS, []), true);
assert.equal(isModuleEnabled("/app/ideas", DEFAULT_PACKS, ["/app/ideas"]), false);
assert.equal(isModuleEnabled("/app/ideas", ["project_delivery"], []), false);
assert.equal(homeSectionOn("ideas", DEFAULT_PACKS, ["/app/ideas"]), false);
assert.equal(homeSectionOn("ideas", DEFAULT_PACKS), true);
assert.deepEqual(packsForRole("staff", DEFAULT_ROLE_PACKS), ["project_delivery", "service_operations"]);
assert.equal(NAV_MODULES.filter((item) => item.group === "service_operations" && !item.hidden).length, 8);
assert.equal(NAV_MODULES.find((item) => item.href === "/app/roles")?.hidden, true);
assert.equal(NAV_MODULES.some((item) => item.group === "service_operations" && item.label === "Role Management" && !item.hidden), false);
assert.equal(NAV_MODULES.filter((item) => item.group === "employee_portal" && !item.hidden).length, 1);
assert.equal(NAV_MODULES.find((item) => item.href === "/app/resources")?.hidden, true);
assert.equal(NAV_MODULES.filter((item) => item.group === "business_management").length, 5);
assert.ok(NAV_MODULES.some((item) => item.href === "/app/contacts"));
assert.ok(NAV_MODULES.some((item) => item.href === "/app/quotes"));
assert.ok(NAV_MODULES.some((item) => item.href === "/app/reports" && item.label === "Reports & Analytics"));
assert.equal(NAV_MODULES.filter((item) => item.group === "intelligence").length, 1);
assert.equal(NAV_MODULES.some((item) => item.href === "/app/analytics"), false);
assert.ok(NAV_MODULES.some((item) => item.href === "/app/audit"));
assert.equal(NAV_MODULES.find((item) => item.group === "project_management")?.href, "/app/ideas");
assert.ok(NAV_MODULES.some((item) => item.href === "/app/automations" && item.group === "settings" && item.firmOnly));
assert.equal(customerModuleVisible("/app/automations", true), true);
assert.equal(customerModuleVisible("/app/automations/", false), false);
assert.equal(customerModuleVisible("/app/projects", false), true);
assert.deepEqual(
  NAV_GROUPS.map((group) => group.id),
  [
    "project_management",
    "employee_portal",
    "resource_management",
    "service_operations",
    "business_management",
    "intelligence",
    "administration",
    "settings",
  ],
);
assert.deepEqual(
  NAV_GROUPS.map((group) => group.label),
  [
    "Project Management",
    "Employee Portal",
    "Resource Management",
    "Service Operations",
    "Business Management",
    "Intelligence & Analytics",
    "Administration",
    "Settings",
  ],
);
assert.deepEqual(
  NAV_GROUPS.map((group) => group.shortLabel),
  ["Projects", "Employee Portal", "Resources", "Services", "Business", "Analytics", "Admin", "Settings"],
);

assert.equal(homeSectionOn("work_orders", ["project_delivery"]), false);
assert.equal(homeSectionOn("work_orders", ["service_operations"]), true);
assert.equal(homeSectionOn("activity", []), true);
assert.equal(homeSectionOn("projects", ["project_delivery"]), true);
assert.equal(homeSectionOn("financials", ["service_operations"]), false);
assert.equal(homeSectionOn("ideas", ["project_management"]), true);
assert.equal(homeSectionOn("tickets", ["service_operations"]), false);
assert.equal(homeSectionOn("progress", ["project_delivery"]), true);

console.log("modules.verify ok");
