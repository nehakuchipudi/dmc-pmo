export type PackId = "project_management" | "project_delivery" | "service_operations";

export type NavGroupId =
  | "project_management"
  | "employee_portal"
  | "resource_management"
  | "service_operations"
  | "business_management"
  | "intelligence"
  | "administration"
  | "settings";

export const PACKS: { id: PackId; label: string; summary: string }[] = [
  {
    id: "project_management",
    label: "Project management",
    summary: "Ideas, reports, and the office book of work.",
  },
  {
    id: "project_delivery",
    label: "Project delivery",
    summary: "Projects, tasks, tickets, time, resources, retainers, and billing.",
  },
  {
    id: "service_operations",
    label: "Service operations",
    summary: "Field work: journeys, work orders, recurring service, schedule, and crew.",
  },
];

export const NAV_GROUPS: { id: NavGroupId; label: string; shortLabel: string; summary: string }[] = [
  { id: "project_management", label: "Project Management", shortLabel: "Projects", summary: "Plan, execute, and track projects." },
  { id: "employee_portal", label: "Employee Portal", shortLabel: "Employee Portal", summary: "Assignments, hours, requests, and the weekly timesheet." },
  { id: "resource_management", label: "Resource Management", shortLabel: "Resources", summary: "Manage people, capacity, and teams." },
  { id: "service_operations", label: "Service Operations", shortLabel: "Services", summary: "End-to-end service and field operations." },
  { id: "business_management", label: "Business Management", shortLabel: "Business", summary: "Contracts, billing, and client relationships." },
  { id: "intelligence", label: "Intelligence & Analytics", shortLabel: "Analytics", summary: "Track performance and drive insights." },
  { id: "administration", label: "Administration", shortLabel: "Admin", summary: "Configure, control, and manage your organization." },
  { id: "settings", label: "Settings", shortLabel: "Settings", summary: "Workspace setup and automations." },
];

export const DEFAULT_PACKS: PackId[] = ["project_management", "project_delivery", "service_operations"];

export type NavModule = {
  href: string;
  label: string;
  pack?: PackId;
  group: NavGroupId;
  exact?: boolean;
  firmOnly?: boolean;
  hidden?: boolean;
};

export const NAV_MODULES: NavModule[] = [
  { href: "/app/ideas", label: "Ideas", pack: "project_management", group: "project_management" },
  { href: "/app/projects", label: "Projects", pack: "project_delivery", group: "project_management" },
  { href: "/app/work", label: "Work", pack: "project_delivery", group: "project_management" },
  { href: "/app/tickets", label: "Tickets", pack: "project_delivery", group: "project_management" },
  { href: "/app/timesheets", label: "Timesheets", pack: "project_delivery", group: "project_management" },
  { href: "/app/resources", label: "Resources", pack: "project_delivery", group: "resource_management", hidden: true },
  { href: "/app/employee", label: "Employee Portal", pack: "service_operations", group: "employee_portal" },
  { href: "/app/work-journey", label: "Work Journey", pack: "service_operations", group: "service_operations" },
  { href: "/app/work-orders", label: "Work Orders", pack: "service_operations", group: "service_operations" },
  { href: "/app/approvals", label: "Approval Center", pack: "service_operations", group: "service_operations" },
  { href: "/app/recurring-services", label: "Recurring Services", pack: "service_operations", group: "service_operations" },
  { href: "/app/documents", label: "Documents", pack: "service_operations", group: "service_operations" },
  { href: "/app/work-schedule", label: "Work Schedule", pack: "service_operations", group: "service_operations" },
  { href: "/app/scheduling", label: "Scheduling", pack: "service_operations", group: "service_operations" },
  { href: "/app/team", label: "Team Management", pack: "service_operations", group: "service_operations" },
  { href: "/app/roles", label: "Role Management", pack: "service_operations", group: "service_operations", hidden: true },
  { href: "/app/companies", label: "Companies", pack: "project_management", group: "business_management" },
  { href: "/app/contacts", label: "Contacts", pack: "project_management", group: "business_management" },
  { href: "/app/retainers", label: "Retainers", pack: "project_delivery", group: "business_management" },
  { href: "/app/billing", label: "Billing", pack: "project_delivery", group: "business_management" },
  { href: "/app/quotes", label: "Quotes", pack: "project_delivery", group: "business_management" },
  { href: "/app/reports", label: "Reports & Analytics", pack: "project_management", group: "intelligence" },
  { href: "/app/instances", label: "Instances", pack: "service_operations", group: "administration" },
  { href: "/app/promotional-trial", label: "Promotional Trial", pack: "service_operations", group: "administration" },
  { href: "/app/audit", label: "Audit Trail", pack: "project_management", group: "administration" },
  { href: "/app/settings", label: "Settings", group: "settings" },
  { href: "/app/automations", label: "Automations", pack: "project_management", group: "settings", firmOnly: true },
];

export const NAV_GROUP_ORDER: NavGroupId[] = [
  "project_management",
  "employee_portal",
  "resource_management",
  "service_operations",
  "business_management",
  "intelligence",
  "administration",
];

export function packForHref(pathname: string): PackId | null {
  const match = NAV_MODULES.filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
  return match?.pack ?? null;
}

export function packsOf(list: PackId[] | undefined | null): PackId[] {
  if (!list) return DEFAULT_PACKS;
  return list.filter((id): id is PackId => PACKS.some((pack) => pack.id === id));
}

export function hasPack(list: PackId[] | undefined | null, pack: PackId) {
  return packsOf(list).includes(pack);
}

export function customerModuleVisible(href: string, dmc: boolean) {
  if (dmc) return true;
  const path = href.split("?")[0].replace(/\/$/, "");
  const item = NAV_MODULES.find((row) => path === row.href || path.startsWith(`${row.href}/`));
  return !item?.firmOnly;
}

export function isModuleEnabled(
  href: string,
  packs: PackId[] | undefined | null,
  disabled: string[] | undefined | null,
) {
  const item = NAV_MODULES.find((row) => row.href === href);
  if (item?.pack && !hasPack(packs, item.pack)) return false;
  return !(disabled ?? []).includes(href);
}

export type HomeSection =
  | "projects"
  | "work_orders"
  | "utilization"
  | "billing"
  | "progress"
  | "journey"
  | "capacity"
  | "financials"
  | "activity"
  | "milestones"
  | "tickets"
  | "ideas"
  | "overdue"
  | "approvals"
  | "risks";

export const HOME_SECTION_PACK: Record<HomeSection, PackId | null> = {
  projects: "project_delivery",
  work_orders: "service_operations",
  utilization: "project_delivery",
  billing: "project_delivery",
  progress: "project_delivery",
  journey: "service_operations",
  capacity: "project_delivery",
  financials: "project_delivery",
  activity: null,
  milestones: "project_delivery",
  tickets: "project_delivery",
  ideas: "project_management",
  overdue: "project_delivery",
  approvals: "service_operations",
  risks: "project_delivery",
};

const HOME_SECTION_MODULE: Partial<Record<HomeSection, string>> = {
  projects: "/app/projects",
  work_orders: "/app/work-orders",
  utilization: "/app/resources",
  billing: "/app/billing",
  progress: "/app/projects",
  journey: "/app/work-journey",
  capacity: "/app/resources",
  financials: "/app/billing",
  milestones: "/app/projects",
  tickets: "/app/tickets",
  ideas: "/app/ideas",
  overdue: "/app/billing",
  approvals: "/app/approvals",
  risks: "/app/projects",
};

export function homeSectionOn(
  section: HomeSection,
  packs: PackId[] | undefined | null,
  disabled?: string[] | null,
) {
  const pack = HOME_SECTION_PACK[section];
  if (pack && !hasPack(packs, pack)) return false;
  const href = HOME_SECTION_MODULE[section];
  return !href || isModuleEnabled(href, packs, disabled);
}
