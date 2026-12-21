import type { PackId } from "./modules";
import { DEFAULT_PACKS, hasPack, packsOf } from "./modules";
import type { Role } from "./types";

export type WorkOrderStatus = "Scheduled" | "In progress" | "Pending approval" | "Completed" | "Sent back" | "Cancelled";
export type WorkOrderPriority = "Low" | "Medium" | "High" | "Critical";
export type WorkOrderActivity = "Low" | "Medium" | "High";
export type RecurringFrequency = "Daily" | "Weekly" | "Bi-Weekly" | "Monthly" | "Quarterly" | "Annually";
export type InstanceStatus = "Active" | "Trial" | "Past Due" | "Cancelled";
export type DocumentKind = "PDF" | "Image" | "Other";

export interface WorkOrderLine {
  id: string;
  kind: "Labor" | "Material" | "Equipment";
  description: string;
  amount: number;
}

export interface WorkOrder {
  id: string;
  number?: string;
  title: string;
  companyId: string;
  companyName: string;
  assignee: string;
  assigneeNames?: string[];
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  scheduled: string;
  scheduledTime?: string;
  notes: string;
  projectId?: string;
  location?: string;
  estimatedHours?: number;
  activity?: WorkOrderActivity;
  approver?: string;
  completionNotes?: string;
  invoiceId?: string;
  recurringServiceId?: string;
  lines?: WorkOrderLine[];
}

export interface RecurringService {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  frequency: RecurringFrequency;
  nextOn: string;
  assignee: string;
  paused: boolean;
}

export interface ServiceDocument {
  id: string;
  name: string;
  companyId: string;
  companyName: string;
  kind: DocumentKind;
  added: string;
}

export interface FieldClock {
  id: string;
  memberName: string;
  startedAt: string;
  stoppedAt?: string;
  hours?: number;
}

export interface WorkspaceInstance {
  id: string;
  name: string;
  status: InstanceStatus;
  packs: PackId[];
  owner: string;
  adminEmail?: string;
  plan?: "trial" | "workspace";
  seats?: number;
  priceMonthly?: number;
  billing?: "invited" | "trial" | "paid";
  trialEnds?: string;
  inviteToken?: string;
  createdOn?: string;
  cardBrand?: string;
  cardLast4?: string;
  cardExp?: string;
  cardName?: string;
  cancelAtPeriodEnd?: boolean;
}

export interface PromotionalTrial {
  days: number;
  slots: number;
  used: number;
  active: boolean;
  startedOn?: string;
}

export type RolePacks = Partial<Record<Role, PackId[]>>;

export const DEFAULT_ROLE_PACKS: RolePacks = {
  admin: DEFAULT_PACKS,
  leadership: DEFAULT_PACKS,
  pm: DEFAULT_PACKS,
  finance: ["project_management", "project_delivery"],
  staff: ["project_delivery", "service_operations"],
  client: [],
};

export const DMC_INSTANCE_NAME = "Dillon Morgan Consulting Inc.";
export const DMC_INSTANCE_ADMIN = "Aishwarya Phalak";
export const DMC_INSTANCE_ADMIN_EMAIL = "aishwarya.phalak@dillonmorgan.com";

export const DEFAULT_INSTANCES: WorkspaceInstance[] = [
  {
    id: "inst-dmc",
    name: DMC_INSTANCE_NAME,
    status: "Active",
    packs: DEFAULT_PACKS,
    owner: DMC_INSTANCE_ADMIN,
    adminEmail: DMC_INSTANCE_ADMIN_EMAIL,
  },
];

export function withDmcInstanceIdentity(rows: WorkspaceInstance[]): WorkspaceInstance[] {
  let changed = false;
  const next = rows.map((row) => {
    if (row.id !== "inst-dmc") return row;
    if (
      row.name === DMC_INSTANCE_NAME &&
      row.owner === DMC_INSTANCE_ADMIN &&
      row.adminEmail === DMC_INSTANCE_ADMIN_EMAIL
    ) {
      return row;
    }
    changed = true;
    return {
      ...row,
      name: DMC_INSTANCE_NAME,
      owner: DMC_INSTANCE_ADMIN,
      adminEmail: DMC_INSTANCE_ADMIN_EMAIL,
    };
  });
  return changed ? next : rows;
}

export function instanceAdminLabel(row: Pick<WorkspaceInstance, "owner" | "adminEmail">) {
  const email = row.adminEmail?.trim() ?? "";
  const owner = row.owner?.trim() ?? "";
  if (owner && email && owner.toLowerCase() !== email.toLowerCase()) return `${owner} (${email})`;
  return email || owner;
}

export const DEFAULT_TRIAL: PromotionalTrial = {
  days: 30,
  slots: 3,
  used: 0,
  active: false,
};

export const WORK_ORDER_STATUSES: WorkOrderStatus[] = [
  "Scheduled",
  "In progress",
  "Pending approval",
  "Completed",
  "Sent back",
  "Cancelled",
];
export const WORK_ORDER_PRIORITIES: WorkOrderPriority[] = ["Low", "Medium", "High", "Critical"];
export const WORK_ORDER_ACTIVITIES: WorkOrderActivity[] = ["Low", "Medium", "High"];

export function workOrderStatusLabel(status: WorkOrderStatus) {
  if (status === "Pending approval") return "Pending Approval";
  if (status === "In progress") return "In Progress";
  return status;
}

export function workOrderCrew(order: Pick<WorkOrder, "assignee" | "assigneeNames">) {
  const names = (order.assigneeNames ?? []).map((name) => name.trim()).filter(Boolean);
  if (names.length) return names;
  return order.assignee?.trim() ? [order.assignee.trim()] : [];
}

export function workOrderNumber(order: Pick<WorkOrder, "id" | "number">, index = 0) {
  if (order.number?.trim()) return order.number.trim();
  const digits = order.id.replace(/\D/g, "").slice(-4);
  return `WO-${digits || String(5100 + index)}`;
}

export function ensureWorkOrderNumbers(orders: WorkOrder[]) {
  const used = new Set(orders.map((order) => order.number?.trim()).filter(Boolean) as string[]);
  let next = 5101;
  let changed = false;
  const numbered = orders.map((order) => {
    if (order.number?.trim()) return order;
    while (used.has(`WO-${next}`)) next += 1;
    const number = `WO-${next}`;
    used.add(number);
    next += 1;
    changed = true;
    return { ...order, number };
  });
  return changed ? numbered : orders;
}

export function nextWorkOrderNumber(orders: Pick<WorkOrder, "id" | "number">[]) {
  const highest = orders.reduce((max, order, index) => {
    const value = Number(workOrderNumber(order, index).replace(/\D/g, ""));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 5100);
  return `WO-${highest + 1}`;
}

export function formatVisitWhen(date: string, time?: string) {
  if (!date) return "Unscheduled";
  const stamp = new Date(`${date}T${time && /^\d{2}:\d{2}/.test(time) ? time : "12:00"}:00`);
  if (Number.isNaN(stamp.getTime())) return date;
  const day = stamp.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  if (!time) return day;
  const clock = stamp.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} ${clock}`;
}
export const RECURRING_FREQUENCIES: RecurringFrequency[] = [
  "Daily",
  "Weekly",
  "Bi-Weekly",
  "Monthly",
  "Quarterly",
  "Annually",
];
export const INSTANCE_STATUSES: InstanceStatus[] = ["Active", "Trial", "Past Due", "Cancelled"];
export const DOCUMENT_KINDS: DocumentKind[] = ["PDF", "Image", "Other"];

export function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nextFromFrequency(iso: string, frequency: RecurringFrequency) {
  const step =
    frequency === "Daily"
      ? 1
      : frequency === "Weekly"
        ? 7
        : frequency === "Bi-Weekly"
          ? 14
          : frequency === "Monthly"
            ? 30
            : frequency === "Quarterly"
              ? 90
              : 365;
  return addDaysIso(iso, step);
}

export function clockHours(startedAt: string, stoppedAt = Date.now()) {
  const start = Date.parse(startedAt);
  if (!Number.isFinite(start)) return 0;
  return Math.max(0.1, Math.round(((stoppedAt - start) / 36e5) * 10) / 10);
}

export function packsForRole(role: Role | undefined | null, rolePacks?: RolePacks | null): PackId[] {
  if (!role) return [];
  if (role === "client") return packsOf(rolePacks?.client ?? []);
  return packsOf(rolePacks?.[role] ?? DEFAULT_ROLE_PACKS[role]);
}

export function canUsePack(
  pack: PackId | null,
  enabledPacks: PackId[] | undefined | null,
  role: Role | undefined | null,
  rolePacks?: RolePacks | null,
) {
  if (!pack) return true;
  return hasPack(enabledPacks, pack) && packsForRole(role, rolePacks).includes(pack);
}

export function workOrderActions(status: WorkOrderStatus): { label: string; next: WorkOrderStatus; manage?: boolean }[] {
  if (status === "Scheduled" || status === "Sent back") return [{ label: "Start work", next: "In progress" }];
  if (status === "In progress") {
    return [
      { label: "Submit for approval", next: "Pending approval" },
      { label: "Mark complete", next: "Completed" },
    ];
  }
  if (status === "Pending approval") {
    return [
      { label: "Approve", next: "Completed", manage: true },
      { label: "Send back", next: "Sent back", manage: true },
    ];
  }
  return [];
}

export function isOpenWorkOrder(status: WorkOrderStatus) {
  return status !== "Completed" && status !== "Cancelled";
}
