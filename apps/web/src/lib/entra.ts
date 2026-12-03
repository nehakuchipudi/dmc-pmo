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

let instance: MsalInstance | null = null;
let redirectReady: Promise<void> | null = null;
let redirectAccount: AccountInfo | null = null;
let redirectError: unknown = null;

const REDIRECT_TIMEOUT_MS = 15000;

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

export async function getMsal(): Promise<MsalInstance | null> {
  if (!entraConfigured() || typeof window === "undefined") return null;
  if (!instance) {
    const { PublicClientApplication } = await import("@azure/msal-browser");
    instance = new PublicClientApplication({
      auth: {
        clientId: entraClientId(),
        authority: entraAuthority(),
        redirectUri: entraRedirectUri(),
        postLogoutRedirectUri: `${window.location.origin}/login/`,
      },
      cache: {
        cacheLocation: "localStorage",
      },
    });
  }
  if (!redirectReady) {
    const app = instance;
    redirectReady = (async () => {
      try {
        await app.initialize();
        const result = await withTimeout(
          app.handleRedirectPromise({ navigateToLoginRequestUrl: false }),
          REDIRECT_TIMEOUT_MS,
          "Microsoft sign-in did not finish. Try again.",
        );
        redirectAccount = result?.account ?? app.getActiveAccount() ?? app.getAllAccounts()[0] ?? null;
        if (redirectAccount) app.setActiveAccount(redirectAccount);
      } catch (error) {
        clearStuckInteraction();
        redirectError = error;
      }
    })();
  }
  await redirectReady;
  return instance;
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
  const msal = await getMsal();
  if (!msal) throw new Error("Microsoft Entra ID is not configured.");
  rememberReturnTo(opts?.returnTo);
  await msal.loginRedirect({
    scopes: SIGNIN_SCOPES,
    loginHint: opts?.email,
    prompt: opts?.create ? "create" : "select_account",
  });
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

export async function acquireWorkspaceToken() {
  const msal = await getMsal();
  if (!msal) return undefined;
  const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null;
  if (!account) return undefined;
  msal.setActiveAccount(account);
  try {
    const silent = await msal.acquireTokenSilent({ account, scopes: ENTRA_SCOPES });
    return silent.idToken || undefined;
  } catch {
    return undefined;
  }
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
