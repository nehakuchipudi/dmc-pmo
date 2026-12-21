import { ACCESS_LOCK_GENERATION, activeRosterMember, isSuperAdminEmail, lockWorkspaceRoster } from "./access";
import { findAccount, readAccountExtras, upsertDirectoryUser, writeAccountExtras } from "./directory";
import { DMC_CONSULTING_NAME, DMC_INTERNAL_PROJECT_ID } from "./dmc-internal-project";
import { bindWorkspaceOwner, customerWorkspaceSnapshot, isDmcInstance, readActiveInstance, remoteWorkspaceId } from "./instances";
import { SAN_ANGELO_PROJECT_NAME } from "./san-angelo";
import { repairPlaceholderCompanies } from "./accelo";
import { customerPricingLists } from "./invoice-pricing";
import { azureApiUrl, azureDatabaseEnabled, azureRuntimeConfig } from "./azure-config";
import { withDemoWorkspace } from "./demo-workspace";
import { seedTeam } from "./seed";
import { acquireWorkspaceTokens, entraClientId } from "./entra";
import { ensureWorkOrderNumbers } from "./service-ops";
import { useAppStore } from "./store";
import {
  extractWorkspace,
  mergeWorkspace,
  readLocalWorkspace,
  restoreImportedRows,
  workspacePatch,
  workspaceRecordCount,
  workspaceSyncNotice,
  workspaceTokenFits,
  writeLocalWorkspace,
  type WorkspaceSnapshot,
} from "./workspace-snapshot";

export {
  extractWorkspace,
  mergeWorkspace,
  workspacePatch,
  WORKSPACE_KEYS,
  type WorkspaceSnapshot,
} from "./workspace-snapshot";

function workspaceEndpoint() {
  return `${azureApiUrl()}/api/workspace?id=${encodeURIComponent(remoteWorkspaceId())}`;
}

let acceptedWorkspaceToken: string | undefined;

function rememberAppliedRoster() {
  if (typeof window === "undefined") return;
  const team = useAppStore.getState().team;
  if (!team.length) return;
  const extras = readAccountExtras();
  writeAccountExtras({ ...extras, team });
  const account = findAccount(window.localStorage.getItem("dmc-pmo-user"));
  if (!account?.email) return;
  const member = activeRosterMember(account.email, team);
  if (!member || member.role === account.role) return;
  upsertDirectoryUser({
    name: member.name || account.name,
    email: account.email,
    role: member.role,
    signInAllowed: true,
    entraOid: account.entraOid,
    notifyEmail: account.notifyEmail,
    instanceId: account.instanceId,
  });
}

async function fetchWorkspace(init: RequestInit) {
  const clientConfigured = Boolean(entraClientId() || azureRuntimeConfig().entraClientId);
  if (!clientConfigured) {
    const headers = new Headers(init.headers);
    headers.set("Content-Type", "application/json");
    return fetch(workspaceEndpoint(), { ...init, headers, cache: "no-store" });
  }
  const fresh = await acquireWorkspaceTokens();
  const tokens = [...new Set([acceptedWorkspaceToken, ...fresh].filter((token): token is string => Boolean(token)))].filter(
    workspaceTokenFits,
  );
  if (!tokens.length) return null;
  let last: Response | null = null;
  for (const token of tokens) {
    const headers = new Headers(init.headers);
    headers.set("Content-Type", "application/json");
    headers.set("Authorization", `Bearer ${token}`);
    const res = await fetch(workspaceEndpoint(), { ...init, headers, cache: "no-store" });
    if (res.status === 401) {
      last = res;
      if (acceptedWorkspaceToken === token) acceptedWorkspaceToken = undefined;
      continue;
    }
    acceptedWorkspaceToken = token;
    return res;
  }
  return last;
}

type PullResult =
  | { status: "disabled" | "unauthenticated" | "empty"; snapshot: null }
  | { status: "unavailable"; snapshot: null; httpStatus: number }
  | { status: "loaded"; snapshot: WorkspaceSnapshot };

export async function pullAzureWorkspace() {
  const result = await pullAzureWorkspaceStatus();
  if (result.status === "loaded") return result.snapshot;
  return null;
}

export async function pullAzureWorkspaceStatus(): Promise<PullResult> {
  if (!azureDatabaseEnabled() && !azureApiUrl()) return { status: "disabled", snapshot: null };
  let res: Response | null;
  try {
    res = await fetchWorkspace({ method: "GET" });
  } catch {
    return { status: "unavailable", snapshot: null, httpStatus: 0 };
  }
  if (!res || res.status === 401 || res.status === 431) return { status: "unauthenticated", snapshot: null };
  if (!res.ok) return { status: "unavailable", snapshot: null, httpStatus: res.status };
  try {
    const body = (await res.json()) as { snapshot?: WorkspaceSnapshot | null };
    if (!body.snapshot?.data) return { status: "empty", snapshot: null };
    return { status: "loaded", snapshot: body.snapshot };
  } catch {
    return { status: "unavailable", snapshot: null, httpStatus: res.status };
  }
}

export async function pushAzureWorkspace(snapshot: WorkspaceSnapshot) {
  if (!azureDatabaseEnabled() && !azureApiUrl()) return;
  const res = await fetchWorkspace({
    method: "PUT",
    body: JSON.stringify({ snapshot }),
  });
  if (!res || res.status === 401 || res.status === 431) return;
  if (!res.ok) throw new Error(await res.text());
}

let applyingRemote = false;

export function ensureDemoWorkspace() {
  const state = useAppStore.getState();
  const next = withDemoWorkspace({
    demoWorkspaceGeneration: state.demoWorkspaceGeneration,
    companies: state.companies,
    companyAssets: state.companyAssets,
    contacts: state.contacts,
    projects: state.projects,
    milestones: state.milestones,
    tickets: state.tickets,
    ticketMessages: state.ticketMessages,
    tasks: state.tasks,
    team: state.team,
    invoices: state.invoices,
    timeEntries: state.timeEntries,
    notifications: state.notifications,
    activities: state.activities,
    retainers: state.retainers,
    retainerPeriods: state.retainerPeriods,
    automations: state.automations,
    emailOutbox: state.emailOutbox,
    expenses: state.expenses,
    purchases: state.purchases,
    billMaterials: state.billMaterials,
    opportunities: state.opportunities,
    objectives: state.objectives,
    ideas: state.ideas,
    portfolios: state.portfolios,
    risks: state.risks,
    issues: state.issues,
    dependencies: state.dependencies,
    benefits: state.benefits,
    gates: state.gates,
    allocations: state.allocations,
    workOrders: state.workOrders,
    recurringServices: state.recurringServices,
    serviceDocuments: state.serviceDocuments,
    fieldClocks: state.fieldClocks,
    workspaceInstances: state.workspaceInstances,
    promotionalTrial: state.promotionalTrial,
    recentlyViewed: state.recentlyViewed,
    focusCompanyId: state.focusCompanyId,
  });
  if (next) useAppStore.setState(next);
  enforceAccessLock();
}

function enforceAccessLock() {
  const state = useAppStore.getState();
  const locked = state.accessLockGeneration === ACCESS_LOCK_GENERATION;
  const result = lockWorkspaceRoster(state.team, locked, seedTeam);
  if (!result && locked) return;
  useAppStore.setState({
    team: result?.team ?? state.team,
    accessLockGeneration: ACCESS_LOCK_GENERATION,
  });
}

export function ensureDmcInternalExample() {
  ensureDemoWorkspace();
  const state = useAppStore.getState();
  const healed = repairPlaceholderCompanies({
    companies: state.companies,
    contacts: state.contacts,
    projects: state.projects,
    invoices: state.invoices,
    tickets: state.tickets,
  });
  if (healed) useAppStore.setState(healed);
}

export function applyWorkspaceSnapshot(snapshot: WorkspaceSnapshot) {
  const patch = workspacePatch(snapshot);
  if (!isDmcInstance(remoteWorkspaceId())) {
    const pricing = customerPricingLists(patch.billingRates, patch.taxCodes);
    patch.billingRates = pricing.billingRates;
    patch.taxCodes = pricing.taxCodes;
  }
  if (!Object.keys(patch).length) return;
  if (Array.isArray(patch.workOrders)) patch.workOrders = ensureWorkOrderNumbers(patch.workOrders);
  applyingRemote = true;
  useAppStore.setState(patch);
  applyingRemote = false;
  if (isDmcInstance(remoteWorkspaceId())) ensureDmcInternalExample();
  rememberAppliedRoster();
  if (patch.focusCompanyId === null && typeof window !== "undefined") {
    window.localStorage.removeItem("dmc-pmo-focus-company");
  }
}

function currentSnapshot() {
  return extractWorkspace(useAppStore.getState() as unknown as Record<string, unknown>);
}

function restoreLocalCache() {
  const cached = readLocalWorkspace();
  if (cached?.data && (workspaceRecordCount(cached.data) > 0 || !isDmcInstance(remoteWorkspaceId()))) {
    applyWorkspaceSnapshot(cached);
    return;
  }
  if (isDmcInstance(remoteWorkspaceId())) return;
  const record = readActiveInstance();
  if (record) applyWorkspaceSnapshot(customerWorkspaceSnapshot(record));
}

function customerSnapshotLeaks(snapshot: WorkspaceSnapshot) {
  if (isDmcInstance(remoteWorkspaceId())) return false;
  const marker = JSON.stringify({
    companies: snapshot.data.companies,
    projects: snapshot.data.projects,
    contacts: snapshot.data.contacts,
  });
  return marker.includes(DMC_INTERNAL_PROJECT_ID) || marker.includes(DMC_CONSULTING_NAME) || marker.includes(SAN_ANGELO_PROJECT_NAME);
}

function persistSnapshot(snapshot: WorkspaceSnapshot, onStatus?: (message: string) => void) {
  if (customerSnapshotLeaks(snapshot)) {
    onStatus?.("This workspace stays separate from Dillon Morgan.");
    return;
  }
  const restored = restoreImportedRows(snapshot, readLocalWorkspace());
  if (restored !== snapshot) {
    applyingRemote = true;
    useAppStore.setState(workspacePatch(restored));
    applyingRemote = false;
    snapshot = currentSnapshot();
  }
  writeLocalWorkspace(snapshot);
  void pushAzureWorkspace(snapshot).catch((error) => {
    console.warn("Azure workspace save failed", error);
    onStatus?.("Azure Database save failed. Your latest change is still on this device.");
  });
}

export function refreshWorkspaceFromAzure(onStatus?: (message: string) => void) {
  if (!isDmcInstance(remoteWorkspaceId())) restoreLocalCache();
  void (async () => {
    try {
      const result = await pullAzureWorkspaceStatus();
      if (result.status !== "loaded" || !result.snapshot) return;
      const merged = mergeWorkspace(currentSnapshot(), result.snapshot);
      applyWorkspaceSnapshot(merged);
      writeLocalWorkspace(currentSnapshot());
    } catch (error) {
      console.warn("Azure workspace load failed", error);
      onStatus?.("The shared roster did not sync. This browser is still using its saved copy.");
    }
  })();
}

export function startWorkspaceSync(onStatus?: (message: string) => void) {
  if (typeof window === "undefined") return () => {};
  const path = window.location.pathname;
  const signedIn = Boolean(window.localStorage.getItem("dmc-pmo-user"));
  if (!signedIn || path.startsWith("/auth/callback") || path.startsWith("/login") || path.startsWith("/signup") || path.startsWith("/start")) {
    return () => {};
  }

  let timer: number | undefined;
  let stopped = false;
  let ready = false;
  let allowPush = false;

  bindWorkspaceOwner();
  restoreLocalCache();

  const persist = (immediate = false) => {
    if (!ready || !allowPush || applyingRemote || stopped) return;
    const snapshot = currentSnapshot();
    const cached = readLocalWorkspace();
    if (workspaceRecordCount(snapshot.data) === 0 && cached && workspaceRecordCount(cached.data) > 0) {
      applyWorkspaceSnapshot(cached);
      return;
    }
    const run = () => persistSnapshot(currentSnapshot(), onStatus);
    if (immediate) {
      window.clearTimeout(timer);
      run();
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(run, 400);
  };

  void (async () => {
    try {
      const result = await pullAzureWorkspaceStatus();
      if (stopped) return;
      if (result.status === "loaded" && result.snapshot) {
        const merged = mergeWorkspace(currentSnapshot(), result.snapshot);
        applyWorkspaceSnapshot(merged);
        writeLocalWorkspace(currentSnapshot());
        allowPush = true;
        onStatus?.("Workspace loaded from Azure Database.");
      } else if (isDmcInstance(remoteWorkspaceId())) {
        const signedIn = findAccount(window.localStorage.getItem("dmc-pmo-user"));
        allowPush = isSuperAdminEmail(signedIn?.email);
        const notice = result.status === "unavailable" ? workspaceSyncNotice(result.httpStatus) : "";
        if (notice) onStatus?.(notice);
      } else {
        writeLocalWorkspace(currentSnapshot());
        allowPush = true;
        const notice = result.status === "unavailable" ? workspaceSyncNotice(result.httpStatus) : "";
        if (notice) onStatus?.(notice);
      }
    } catch (error) {
      console.warn("Azure workspace load failed", error);
      onStatus?.("The shared roster did not sync. This browser is still using its saved copy.");
    } finally {
      if (!stopped && isDmcInstance(remoteWorkspaceId())) {
        try {
          ensureDmcInternalExample();
          writeLocalWorkspace(currentSnapshot());
        } catch (error) {
          console.warn("Local workspace repair failed", error);
        }
      }
      if (!stopped) {
        ready = true;
        persist(true);
      }
    }
  })();

  const unsubscribe = useAppStore.subscribe(() => persist());
  const flush = () => persist(true);
  const onHidden = () => {
    if (document.visibilityState === "hidden") flush();
  };
  window.addEventListener("beforeunload", flush);
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", onHidden);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    unsubscribe();
    window.removeEventListener("beforeunload", flush);
    window.removeEventListener("pagehide", flush);
    document.removeEventListener("visibilitychange", onHidden);
  };
}
