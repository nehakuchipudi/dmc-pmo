import { isSuperAdminEmail } from "./access";
import { emptyWorkspaceData, type WorkspaceSnapshot } from "./workspace-snapshot";
import type { WorkspaceInstance } from "./service-ops";
import { cardOnFile, type CardOnFile } from "./workspace-billing";

export const DMC_INSTANCE_ID = "inst-dmc";
export const ACTIVE_INSTANCE_KEY = "dmc-pmo-active-instance";
export const ACTIVE_INSTANCE_RECORD_KEY = "dmc-pmo-active-instance-record";
export const INSTANCE_OFFER_KEY = "dmc-pmo-instance-offer";
export const WORKSPACE_OWNER_KEY = "dmc-pmo-workspace-owner";
export const TRIAL_DAYS = 14;
export const INCLUDED_SEATS = 5;
export const WORKSPACE_PRICE = 149;
export const SEAT_PRICE = 25;

export type InstancePlan = "trial" | "workspace";
export type InstanceBilling = "invited" | "trial" | "paid";

export type InstanceOffer = {
  token: string;
  firm: string;
  email: string;
  seats: number;
  plan: InstancePlan;
  instanceId?: string;
  card?: CardOnFile;
};

export function isDmcInstance(id?: string | null) {
  return !id || id === DMC_INSTANCE_ID || id === "default";
}

export function monthlyPrice(seats: number) {
  const count = Math.max(INCLUDED_SEATS, Math.round(seats || INCLUDED_SEATS));
  return WORKSPACE_PRICE + (count - INCLUDED_SEATS) * SEAT_PRICE;
}

export function normalizeSeats(seats: number) {
  return Math.max(INCLUDED_SEATS, Math.min(100, Math.round(seats || INCLUDED_SEATS)));
}

export function inviteToken() {
  return Math.random().toString(36).slice(2, 10);
}

export function trialEndDate(from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() + TRIAL_DAYS);
  return date.toISOString().slice(0, 10);
}

export function activeInstanceId() {
  if (typeof window === "undefined") return DMC_INSTANCE_ID;
  return window.localStorage.getItem(ACTIVE_INSTANCE_KEY) || DMC_INSTANCE_ID;
}

export function workspaceOwner() {
  if (typeof window === "undefined") return DMC_INSTANCE_ID;
  return window.sessionStorage.getItem(WORKSPACE_OWNER_KEY) || activeInstanceId();
}

export function bindWorkspaceOwner(instanceId?: string | null) {
  if (typeof window === "undefined") return;
  const id = instanceId || activeInstanceId();
  window.sessionStorage.setItem(WORKSPACE_OWNER_KEY, isDmcInstance(id) ? DMC_INSTANCE_ID : id);
}

export function remoteWorkspaceId(instanceId?: string | null) {
  const id = instanceId || workspaceOwner();
  return isDmcInstance(id) ? "default" : id;
}

export function rememberActiveInstance(instance: WorkspaceInstance | null) {
  if (typeof window === "undefined") return;
  if (!instance || isDmcInstance(instance.id)) {
    window.localStorage.setItem(ACTIVE_INSTANCE_KEY, DMC_INSTANCE_ID);
    window.localStorage.removeItem(ACTIVE_INSTANCE_RECORD_KEY);
    return;
  }
  window.localStorage.setItem(ACTIVE_INSTANCE_KEY, instance.id);
  window.localStorage.setItem(ACTIVE_INSTANCE_RECORD_KEY, JSON.stringify(instance));
}

export function readActiveInstance(): WorkspaceInstance | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_INSTANCE_RECORD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceInstance;
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

export function customerWorkspaceSnapshot(instance: WorkspaceInstance): WorkspaceSnapshot {
  const data = emptyWorkspaceData();
  data.companies = [];
  data.contacts = [];
  data.projects = [];
  data.invoices = [];
  data.tasks = [];
  data.tickets = [];
  data.team = [];
  data.workspaceInstances = [instance];
  return { version: 1, data };
}

export function storeCustomerWorkspace(instance: WorkspaceInstance) {
  if (typeof window === "undefined") return;
  rememberActiveInstance(instance);
  window.localStorage.setItem(
    `dmc-pmo-workspace:${instance.id}`,
    JSON.stringify(customerWorkspaceSnapshot(instance)),
  );
}

export function saveInstanceOffer(offer: InstanceOffer) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(INSTANCE_OFFER_KEY, JSON.stringify(offer));
}

export function readInstanceOffer(): InstanceOffer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(INSTANCE_OFFER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InstanceOffer;
    if (!parsed?.firm || !parsed.token) return null;
    return {
      ...parsed,
      seats: normalizeSeats(parsed.seats),
      plan: parsed.plan === "workspace" ? "workspace" : "trial",
      email: (parsed.email || "").trim().toLowerCase(),
      card: cardOnFile(parsed.card),
    };
  } catch {
    return null;
  }
}

export function clearInstanceOffer() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(INSTANCE_OFFER_KEY);
}

export function workspaceOfferAction(
  email: string,
  offer: InstanceOffer | null,
  alreadyInInstance: boolean,
): "ignore" | "accept" | "mismatch" {
  if (!offer || isSuperAdminEmail(email) || alreadyInInstance) return "ignore";
  const invited = offer.email.trim().toLowerCase();
  if (!invited || invited === email.trim().toLowerCase()) return "accept";
  return "mismatch";
}

export function offerSearch(offer: InstanceOffer) {
  const params = new URLSearchParams({
    token: offer.token,
    firm: offer.firm,
    email: offer.email,
    seats: String(offer.seats),
    plan: offer.plan,
  });
  if (offer.instanceId) params.set("instance", offer.instanceId);
  return `/start/?${params.toString()}`;
}

export function offerFromSearch(params: URLSearchParams): InstanceOffer | null {
  const firm = params.get("firm")?.trim() ?? "";
  const token = params.get("token")?.trim() ?? "";
  if (!firm || !token) return null;
  return {
    token,
    firm,
    email: (params.get("email") ?? "").trim().toLowerCase(),
    seats: normalizeSeats(Number(params.get("seats") || INCLUDED_SEATS)),
    plan: params.get("plan") === "workspace" ? "workspace" : "trial",
    instanceId: params.get("instance")?.trim() || undefined,
  };
}

export function instanceFromOffer(offer: InstanceOffer, adminName: string): WorkspaceInstance {
  const seats = normalizeSeats(offer.seats);
  const paid = offer.plan === "workspace";
  const card = cardOnFile(offer.card);
  return {
    id: offer.instanceId || `inst-${offer.token}`,
    name: offer.firm,
    owner: adminName || offer.email,
    adminEmail: offer.email,
    packs: ["project_management", "project_delivery"],
    status: paid ? "Active" : "Trial",
    plan: offer.plan,
    seats,
    priceMonthly: monthlyPrice(seats),
    billing: paid ? "paid" : "trial",
    trialEnds: paid ? undefined : trialEndDate(),
    inviteToken: offer.token,
    createdOn: new Date().toISOString().slice(0, 10),
    cardBrand: card?.brand,
    cardLast4: card?.last4,
    cardExp: card?.exp,
    cardName: card?.name,
  };
}
