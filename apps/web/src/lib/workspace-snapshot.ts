import { blankInvoiceTemplate } from "./invoice";
import { withDmcInstanceIdentity, type WorkspaceInstance } from "./service-ops";
import {
  PRICING_SEED_GENERATION,
  seedBillingRates,
  seedCatalogItems,
  seedInvoiceLedgers,
  seedPaymentMethods,
  seedTaxCodes,
} from "./invoice-pricing";
import { seedInvoiceTemplates } from "./seed";
import { mergeRoster } from "./access";
import type { InvoiceTemplate, TeamMember } from "./types";

export const WORKSPACE_KEYS = [
  "seedGeneration",
  "templatesBlankGeneration",
  "demoWorkspaceGeneration",
  "accessLockGeneration",
  "companies",
  "companyAssets",
  "contacts",
  "projects",
  "milestones",
  "tickets",
  "ticketMessages",
  "tasks",
  "invoices",
  "invoiceTemplates",
  "billingRates",
  "taxCodes",
  "paymentMethods",
  "invoiceLedgers",
  "catalogItems",
  "quickbooksPrefs",
  "pricingSeedGeneration",
  "timeEntries",
  "notifications",
  "activities",
  "retainers",
  "retainerPeriods",
  "automations",
  "emailOutbox",
  "emailDomains",
  "expenses",
  "purchases",
  "billMaterials",
  "opportunities",
  "objectives",
  "ideas",
  "portfolios",
  "risks",
  "issues",
  "dependencies",
  "benefits",
  "gates",
  "allocations",
  "team",
  "recentlyViewed",
  "focusCompanyId",
  "projectWorkflow",
  "enabledPacks",
  "disabledModules",
  "rolePacks",
  "roleGrants",
  "userGrants",
  "workOrders",
  "recurringServices",
  "serviceDocuments",
  "fieldClocks",
  "workspaceInstances",
  "promotionalTrial",
  "savedReports",
  "reportRuns",
  "personalTodos",
] as const;

export const EMPTY_WORKSPACE_GENERATION = "empty-v1";
export const TEMPLATES_BLANK_GENERATION = "blank-v1";
export { PRICING_SEED_GENERATION } from "./invoice-pricing";
export const DEMO_WORKSPACE_GENERATION = "dmc-only-v1";
export const LOCAL_WORKSPACE_KEY = "dmc-pmo-workspace";

const RECORD_KEYS = [
  "companies",
  "companyAssets",
  "contacts",
  "projects",
  "milestones",
  "tickets",
  "ticketMessages",
  "tasks",
  "invoices",
  "timeEntries",
  "notifications",
  "activities",
  "retainers",
  "retainerPeriods",
  "automations",
  "emailOutbox",
  "expenses",
  "purchases",
  "billMaterials",
  "opportunities",
  "objectives",
  "ideas",
  "portfolios",
  "risks",
  "issues",
  "dependencies",
  "benefits",
  "gates",
  "allocations",
  "recentlyViewed",
  "workOrders",
  "recurringServices",
  "serviceDocuments",
  "fieldClocks",
  "team",
  "invoiceTemplates",
  "emailDomains",
  "workspaceInstances",
  "savedReports",
  "reportRuns",
  "personalTodos",
] as const;

export type WorkspaceSnapshot = {
  version: 1;
  data: Record<string, unknown>;
};

export function emptyWorkspaceData(): Record<string, unknown> {
  const data: Record<string, unknown> = {
    seedGeneration: EMPTY_WORKSPACE_GENERATION,
    templatesBlankGeneration: TEMPLATES_BLANK_GENERATION,
    pricingSeedGeneration: PRICING_SEED_GENERATION,
    focusCompanyId: null,
    billingRates: [],
    taxCodes: [],
    paymentMethods: seedPaymentMethods.map((row) => ({ ...row })),
    invoiceLedgers: seedInvoiceLedgers.map((row) => ({ ...row })),
    catalogItems: seedCatalogItems.map((row) => ({ ...row })),
  };
  for (const key of RECORD_KEYS) data[key] = [];
  return data;
}

function sanitizeInvoiceTemplates(rows: unknown[], resetSeed: boolean): InvoiceTemplate[] {
  const seedIds = new Set(seedInvoiceTemplates.map((row) => row.id));
  const extras: InvoiceTemplate[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || !("id" in row)) continue;
    const template = blankInvoiceTemplate(row as InvoiceTemplate);
    if (resetSeed && seedIds.has(template.id)) continue;
    extras.push({ ...template, summary: "" });
  }
  if (resetSeed) return [...seedInvoiceTemplates.map((row) => ({ ...row })), ...extras];
  return extras;
}

export function extractWorkspace(state: Record<string, unknown>): WorkspaceSnapshot {
  const data: Record<string, unknown> = {};
  for (const key of WORKSPACE_KEYS) {
    if (state[key] !== undefined) data[key] = state[key];
  }
  data.seedGeneration = EMPTY_WORKSPACE_GENERATION;
  data.templatesBlankGeneration = TEMPLATES_BLANK_GENERATION;
  data.pricingSeedGeneration = PRICING_SEED_GENERATION;
  return { version: 1, data };
}

export function workspacePatch(snapshot: WorkspaceSnapshot | null | undefined) {
  if (!snapshot?.data || typeof snapshot.data !== "object") return {};
  const source: Record<string, unknown> = {
    ...snapshot.data,
    seedGeneration: EMPTY_WORKSPACE_GENERATION,
  };
  const resetSeedTemplates = source.templatesBlankGeneration !== TEMPLATES_BLANK_GENERATION;
  const patch: Record<string, unknown> = {};
  for (const key of WORKSPACE_KEYS) {
    if (source[key] !== undefined) patch[key] = source[key];
  }
  if (Array.isArray(patch.invoiceTemplates) || resetSeedTemplates) {
    const rows = Array.isArray(patch.invoiceTemplates) ? patch.invoiceTemplates : [];
    patch.invoiceTemplates = sanitizeInvoiceTemplates(rows, resetSeedTemplates);
  }
  if (Array.isArray(patch.workspaceInstances)) {
    patch.workspaceInstances = withDmcInstanceIdentity(patch.workspaceInstances as WorkspaceInstance[]);
  }
  patch.templatesBlankGeneration = TEMPLATES_BLANK_GENERATION;
  if (source.pricingSeedGeneration !== PRICING_SEED_GENERATION) {
    if (!Array.isArray(patch.billingRates) || !(patch.billingRates as unknown[]).length) {
      patch.billingRates = seedBillingRates.map((row) => ({ ...row }));
    }
    if (!Array.isArray(patch.taxCodes) || !(patch.taxCodes as unknown[]).length) {
      patch.taxCodes = seedTaxCodes.map((row) => ({ ...row }));
    }
    if (!Array.isArray(patch.paymentMethods) || !(patch.paymentMethods as unknown[]).length) {
      patch.paymentMethods = seedPaymentMethods.map((row) => ({ ...row }));
    }
    if (!Array.isArray(patch.invoiceLedgers) || !(patch.invoiceLedgers as unknown[]).length) {
      patch.invoiceLedgers = seedInvoiceLedgers.map((row) => ({ ...row }));
    }
    if (!Array.isArray(patch.catalogItems) || !(patch.catalogItems as unknown[]).length) {
      patch.catalogItems = seedCatalogItems.map((row) => ({ ...row }));
    }
  }
  patch.pricingSeedGeneration = PRICING_SEED_GENERATION;
  return patch;
}

function isRecordArray(value: unknown): value is { id: string }[] {
  return Array.isArray(value) && value.every((row) => row && typeof row === "object" && "id" in row);
}

export function mergeById<T extends { id: string }>(remote: T[], local: T[]) {
  const map = new Map<string, T>();
  for (const row of remote) {
    if (row?.id) map.set(row.id, row);
  }
  for (const row of local) {
    if (row?.id) map.set(row.id, row);
  }
  return [...map.values()];
}

const WORKSPACE_TOKEN_LIMIT = 14000;

export function workspaceTokenFits(token: string) {
  return token.length > 0 && token.length <= WORKSPACE_TOKEN_LIMIT;
}

export function workspaceSyncNotice(httpStatus: number) {
  if (httpStatus === 401 || httpStatus === 431) return "";
  if (httpStatus === 503 || httpStatus === 0) {
    return "Could not reach Azure Database. Working from this browser until it reconnects.";
  }
  if (httpStatus >= 400) return "The shared roster did not sync. This browser is still using its saved copy.";
  return "";
}

export function workspaceRecordCount(data: Record<string, unknown>) {
  let count = 0;
  for (const key of RECORD_KEYS) {
    const value = data[key];
    if (Array.isArray(value)) count += value.length;
  }
  return count;
}

export function mergeWorkspace(local: WorkspaceSnapshot, remote: WorkspaceSnapshot): WorkspaceSnapshot {
  const data: Record<string, unknown> = { ...remote.data, ...local.data };
  for (const key of WORKSPACE_KEYS) {
    const left = local.data[key];
    const right = remote.data[key];
    if (key === "team") {
      const remoteRows = Array.isArray(right) ? (right as TeamMember[]) : [];
      const localRows = Array.isArray(left) ? (left as TeamMember[]) : [];
      data[key] = mergeRoster(remoteRows, localRows);
      continue;
    }
    if (isRecordArray(left) || isRecordArray(right)) {
      const remoteRows = isRecordArray(right) ? right : [];
      const localRows = isRecordArray(left) ? left : [];
      const localIsInvite = key === "workspaceInstances" && localRows.every((row) => {
        const billing = "billing" in row ? row.billing : undefined;
        return billing === "invited" || billing == null;
      });
      data[key] = mergeById(localIsInvite ? localRows : remoteRows, localIsInvite ? remoteRows : localRows);
      continue;
    }
    if (Array.isArray(left) && Array.isArray(right)) {
      data[key] = left.length >= right.length ? left : right;
      continue;
    }
    if (left !== undefined) data[key] = left;
    else if (right !== undefined) data[key] = right;
  }
  data.seedGeneration = EMPTY_WORKSPACE_GENERATION;
  return { version: 1, data };
}

export function restoreImportedRows(snapshot: WorkspaceSnapshot, cached: WorkspaceSnapshot | null | undefined): WorkspaceSnapshot {
  if (!cached?.data) return snapshot;
  const data: Record<string, unknown> = { ...snapshot.data };
  let restored = false;
  for (const key of RECORD_KEYS) {
    const previous = cached.data[key];
    if (!Array.isArray(previous)) continue;
    const nextRows = Array.isArray(data[key]) ? (data[key] as unknown[]) : [];
    const nextIds = new Set(
      nextRows.flatMap((row) => (row && typeof row === "object" && "id" in row ? [String((row as { id: unknown }).id)] : [])),
    );
    const missing = previous.filter((row) => {
      if (!row || typeof row !== "object" || !("id" in row)) return false;
      const id = String((row as { id: unknown }).id);
      return id.startsWith("accelo-") && !nextIds.has(id);
    });
    if (!missing.length) continue;
    data[key] = [...nextRows, ...missing];
    restored = true;
  }
  return restored ? { version: 1, data } : snapshot;
}

export function readLocalWorkspace(): WorkspaceSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const owner = window.sessionStorage.getItem("dmc-pmo-workspace-owner") || window.localStorage.getItem("dmc-pmo-active-instance") || "";
    const key = owner && owner !== "inst-dmc" ? `${LOCAL_WORKSPACE_KEY}:${owner}` : LOCAL_WORKSPACE_KEY;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceSnapshot;
    if (parsed?.version === 1 && parsed.data && typeof parsed.data === "object") return parsed;
  } catch {
    return null;
  }
  return null;
}

export function writeLocalWorkspace(snapshot: WorkspaceSnapshot) {
  if (typeof window === "undefined") return;
  try {
    const owner = window.sessionStorage.getItem("dmc-pmo-workspace-owner") || window.localStorage.getItem("dmc-pmo-active-instance") || "";
    const key = owner && owner !== "inst-dmc" ? `${LOCAL_WORKSPACE_KEY}:${owner}` : LOCAL_WORKSPACE_KEY;
    window.localStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Quota or private mode. Azure remains the remote copy.
  }
}
