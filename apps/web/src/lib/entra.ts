import type { AccountInfo, AuthenticationResult, RedirectRequest } from "@azure/msal-browser";
import { SUPER_ADMIN_EMAIL, isSuperAdminEmail } from "./access";
import { azureRuntimeConfig } from "./azure-config";

export const ENTRA_SCOPES = ["openid", "profile", "email", "User.Read"];
export const MAIL_SCOPES = ["Mail.Send"];
// Sign-in stays on identity scopes. Mail.Send is requested later, only when sending mail.
export const SIGNIN_SCOPES = [...ENTRA_SCOPES];
export const AFTER_AUTH_KEY = "dmc-pmo-after-auth";

export type OutlookMailState = "unconfigured" | "needs-sign-in" | "needs-consent" | "ready";

export type OutlookMailStatus = {
  state: OutlookMailState;
  account?: string;
};

export function entraClientId() {
  return (
    azureRuntimeConfig().entraClientId ||
    (process.env.NEXT_PUBLIC_ENTRA_CLIENT_ID ?? "")
  ).trim();
}

export function entraConfigured() {
  return Boolean(entraClientId());
}

export function entraAuthority() {
  const runtime = azureRuntimeConfig();
  const explicit = (runtime.entraAuthority || process.env.NEXT_PUBLIC_ENTRA_AUTHORITY || "").trim();
  if (explicit) return explicit;
  const tenant =
    (runtime.entraTenantId || process.env.NEXT_PUBLIC_ENTRA_TENANT_ID || "common").trim() || "common";
  return `https://login.microsoftonline.com/${tenant}`;
}

export function entraRedirectUri() {
  const fromEnv = (process.env.NEXT_PUBLIC_ENTRA_REDIRECT_URI ?? "").trim();
  if (fromEnv) return fromEnv;
  if (typeof window === "undefined") return "/auth/callback/";
  return `${window.location.origin}/auth/callback/`;
}

type TokenRequest = { scopes: string[]; account?: AccountInfo; prompt?: string };
type MsalInstance = {
  initialize: () => Promise<void>;
  handleRedirectPromise: (options?: { navigateToLoginRequestUrl?: boolean }) => Promise<AuthenticationResult | null>;
  loginRedirect: (request: RedirectRequest) => Promise<void>;
  logoutRedirect: (request?: { postLogoutRedirectUri?: string }) => Promise<void>;
  getAllAccounts: () => AccountInfo[];
  getActiveAccount: () => AccountInfo | null;
  setActiveAccount: (account: AccountInfo | null) => void;
  acquireTokenSilent: (request: TokenRequest) => Promise<AuthenticationResult>;
  acquireTokenPopup: (request: TokenRequest) => Promise<AuthenticationResult>;
};

let ready: Promise<MsalInstance | null> | null = null;
let redirectAccount: AccountInfo | null = null;
let redirectError: unknown = null;
let signInFlight: Promise<void> | null = null;

const REDIRECT_TIMEOUT_MS = 12000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(message));
      },
    );
  });
}

function clearStuckInteraction() {
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key?.includes("interaction.status")) keys.push(key);
    }
    for (const key of keys) window.sessionStorage.removeItem(key);
  } catch {
    // A blocked storage API still leaves the sign-in error visible.
  }
}

export function pathAfterSignIn(role?: string, returnTo?: string) {
  const next = (returnTo ?? "").trim();
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/auth/callback");
  if (!safe) return role === "client" ? "/portal/" : "/app/home/";
  const queryIndex = next.indexOf("?");
  const path = queryIndex === -1 ? next : next.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : next.slice(queryIndex);
  const withSlash = path.endsWith("/") ? path : `${path}/`;
  return `${withSlash}${query}`;
}

function authHashPresent() {
  const hash = window.location.hash || "";
  return hash.includes("code=") || hash.includes("error=") || hash.includes("id_token=");
}

function msalErrorCode(error: unknown) {
  if (!error || typeof error !== "object" || !("errorCode" in error)) return "";
  return String((error as { errorCode?: string }).errorCode || "");
}

async function createMsal(): Promise<MsalInstance> {
  const { PublicClientApplication } = await import("@azure/msal-browser");
  const app = new PublicClientApplication({
    auth: {
      clientId: entraClientId(),
      authority: entraAuthority(),
      redirectUri: entraRedirectUri(),
      postLogoutRedirectUri: `${window.location.origin}/login/`,
    },
    cache: {
      cacheLocation: "sessionStorage",
    },
  });
  await app.initialize();
  if (!authHashPresent()) clearStuckInteraction();
  try {
    const result = await withTimeout(
      app.handleRedirectPromise({ navigateToLoginRequestUrl: false }),
      REDIRECT_TIMEOUT_MS,
      "Microsoft sign-in did not finish. Try again.",
    );
    redirectAccount = result?.account ?? app.getActiveAccount() ?? app.getAllAccounts()[0] ?? null;
    if (redirectAccount) app.setActiveAccount(redirectAccount);
    redirectError = null;
  } catch (error) {
    clearStuckInteraction();
    redirectError = msalErrorCode(error) ? error : null;
  }
  return app;
}

export function getMsal(): Promise<MsalInstance | null> {
  if (!entraConfigured() || typeof window === "undefined") return Promise.resolve(null);
  if (!ready) {
    ready = createMsal().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

function claimStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap((item) => (typeof item === "string" ? [item] : []));
  return [];
}

export function accountEmail(account: AccountInfo) {
  const claims = (account.idTokenClaims ?? {}) as Record<string, unknown>;
  const candidates = [
    ...claimStrings(claims.email),
    ...claimStrings(claims.preferred_username),
    ...claimStrings(claims.upn),
    ...claimStrings(claims.unique_name),
    account.username ?? "",
  ]
    .map((value) => value.trim())
    .filter((value) => value.includes("@"));
  if (candidates.some((value) => isSuperAdminEmail(value))) return SUPER_ADMIN_EMAIL;
  const mailbox = candidates.find((value) => !value.toLowerCase().endsWith(".onmicrosoft.com"));
  return (mailbox ?? candidates[0] ?? "").toLowerCase();
}

export function claimsFromAccount(account: AccountInfo) {
  const claims = account.idTokenClaims ?? {};
  const email = accountEmail(account);
  const given = String(claims.given_name ?? "").trim();
  const family = String(claims.family_name ?? "").trim();
  const name = String(claims.name ?? [given, family].filter(Boolean).join(" ") ?? email).trim();
  return {
    email,
    name,
    firstName: given,
    lastName: family,
    oid: String(claims.oid ?? account.localAccountId ?? ""),
  };
}

function rememberReturnTo(path?: string) {
  if (typeof window === "undefined") return;
  const next = (path ?? "").trim();
  if (next.startsWith("/") && !next.startsWith("//")) window.sessionStorage.setItem(AFTER_AUTH_KEY, next);
  else window.sessionStorage.removeItem(AFTER_AUTH_KEY);
}

export function takeAfterAuthPath() {
  if (typeof window === "undefined") return "";
  const next = window.sessionStorage.getItem(AFTER_AUTH_KEY) ?? "";
  window.sessionStorage.removeItem(AFTER_AUTH_KEY);
  return next.startsWith("/") && !next.startsWith("//") ? next : "";
}

export async function startEntraSignIn(opts?: { email?: string; create?: boolean; returnTo?: string }) {
  if (signInFlight) return signInFlight;
  signInFlight = (async () => {
    const msal = await getMsal();
    if (!msal) throw new Error("Microsoft Entra ID is not configured.");
    clearStuckInteraction();
    redirectError = null;
    rememberReturnTo(opts?.returnTo);
    await msal.loginRedirect({
      scopes: SIGNIN_SCOPES,
      loginHint: opts?.email,
      prompt: opts?.create ? "create" : "select_account",
    });
  })().catch((error) => {
    signInFlight = null;
    throw error;
  });
  return signInFlight;
}

export async function completeEntraRedirect() {
  const msal = await getMsal();
  if (!msal) return null;
  if (redirectError) {
    const error = redirectError;
    redirectError = null;
    throw error;
  }
  const account = redirectAccount ?? msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  if (account) msal.setActiveAccount(account);
  return account;
}

export async function startEntraSignOut() {
  const msal = await getMsal();
  if (!msal) return;
  await msal.logoutRedirect({ postLogoutRedirectUri: `${window.location.origin}/login/` });
}

const WORKSPACE_SCOPES = ["openid", "profile", "email"];

export function tokenAudiences(token?: string) {
  if (!token) return [];
  try {
    const part = token.split(".")[1] ?? "";
    const padded = part.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? padded : `${padded}${"=".repeat(4 - (padded.length % 4))}`;
    const json = typeof atob === "function" ? atob(pad) : "";
    if (!json) return [];
    const payload = JSON.parse(json) as { aud?: string | string[] };
    const aud = payload.aud;
    return (Array.isArray(aud) ? aud : aud ? [aud] : []).map((item) => String(item).trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export function workspaceAuthTokens(idToken?: string, accessToken?: string, clientId?: string) {
  const client = (clientId ?? "").trim();
  const tokens: string[] = [];
  const id = idToken?.trim();
  const access = accessToken?.trim();
  if (id && (!client || tokenAudiences(id).includes(client))) tokens.push(id);
  if (access && client && tokenAudiences(access).includes(client) && access !== id) tokens.push(access);
  if (!tokens.length && id) tokens.push(id);
  return tokens;
}

async function silentWorkspaceResult(msal: MsalInstance, account: AccountInfo, scopes: string[]) {
  try {
    return await msal.acquireTokenSilent({ account, scopes });
  } catch {
    return null;
  }
}

export async function acquireWorkspaceTokens() {
  const msal = await getMsal();
  if (!msal) return [];
  const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  if (!account) return [];
  msal.setActiveAccount(account);
  const client = entraClientId();
  const collected: string[] = [];
  const add = (result: AuthenticationResult | null) => {
    if (!result) return;
    for (const token of workspaceAuthTokens(result.idToken, result.accessToken, client)) {
      if (!collected.includes(token)) collected.push(token);
    }
  };
  add(await silentWorkspaceResult(msal, account, ENTRA_SCOPES));
  if (!collected.length) add(await silentWorkspaceResult(msal, account, WORKSPACE_SCOPES));
  return collected;
}

export async function acquireWorkspaceToken() {
  const tokens = await acquireWorkspaceTokens();
  return tokens[0];
}

function entraAccountOf(msal: MsalInstance) {
  const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  if (account) msal.setActiveAccount(account);
  return account;
}

export async function peekOutlookMail(): Promise<OutlookMailStatus> {
  if (!entraConfigured()) return { state: "unconfigured" };
  const msal = await getMsal();
  if (!msal) return { state: "unconfigured" };
  const account = entraAccountOf(msal);
  if (!account) return { state: "needs-sign-in" };
  try {
    await msal.acquireTokenSilent({ account, scopes: MAIL_SCOPES });
    return { state: "ready", account: account.username };
  } catch {
    return { state: "needs-consent", account: account.username };
  }
}

export async function connectOutlookMail(opts?: { returnTo?: string }) {
  const status = await peekOutlookMail();
  if (status.state === "unconfigured") {
    return { ok: false, error: "Microsoft Entra ID is not configured." };
  }
  if (status.state === "needs-sign-in") {
    await startEntraSignIn({ returnTo: opts?.returnTo ?? "/app/settings/?section=email" });
    return { ok: false, error: "Redirecting to Microsoft sign-in." };
  }
  const token = await acquireMailToken();
  if (!token) {
    return {
      ok: false,
      error: "Microsoft needs the Mail.Send permission on the Entra app before Outlook can send.",
    };
  }
  return { ok: true };
}

export async function acquireMailToken() {
  const msal = await getMsal();
  if (!msal) return undefined;
  const account = entraAccountOf(msal);
  if (!account) return undefined;
  try {
    const silent = await msal.acquireTokenSilent({ account, scopes: MAIL_SCOPES });
    return silent.accessToken;
  } catch {
    try {
      const popup = await msal.acquireTokenPopup({ account, scopes: MAIL_SCOPES });
      return popup.accessToken;
    } catch {
      return undefined;
    }
  }
}
