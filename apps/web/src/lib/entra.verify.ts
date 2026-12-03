import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AccountInfo } from "@azure/msal-browser";
import { ENTRA_SCOPES, MAIL_SCOPES, SIGNIN_SCOPES, claimsFromAccount, pathAfterSignIn, takeAfterAuthPath, workspaceAuthTokens } from "./entra";

assert.ok(ENTRA_SCOPES.includes("User.Read"));
assert.ok(MAIL_SCOPES.includes("Mail.Send"));
assert.ok(!SIGNIN_SCOPES.includes("Mail.Send"));
assert.ok(SIGNIN_SCOPES.includes("openid"));
assert.ok(SIGNIN_SCOPES.includes("User.Read"));
assert.equal(takeAfterAuthPath(), "");

const admin = claimsFromAccount({
  username: "aishwarya.phalak@dillonmorgan.onmicrosoft.com",
  idTokenClaims: {
    preferred_username: "aishwarya.phalak@dillonmorgan.onmicrosoft.com",
    email: "aishwarya.phalak@dillonmorgan.com",
  },
} as unknown as AccountInfo);
assert.equal(admin.email, "aishwarya.phalak@dillonmorgan.com");

const mailbox = claimsFromAccount({
  username: "person@dillonmorgan.onmicrosoft.com",
  idTokenClaims: {
    preferred_username: "person@dillonmorgan.onmicrosoft.com",
    email: "person@dillonmorgan.com",
  },
} as unknown as AccountInfo);
assert.equal(mailbox.email, "person@dillonmorgan.com");
assert.equal(pathAfterSignIn("admin", ""), "/app/home/");
assert.equal(pathAfterSignIn("client", ""), "/portal/");
assert.equal(pathAfterSignIn("admin", "/auth/callback/"), "/app/home/");
assert.equal(pathAfterSignIn("pm", "/app/settings/?section=email"), "/app/settings/?section=email");

const root = dirname(fileURLToPath(import.meta.url));
const entraSource = readFileSync(join(root, "entra.ts"), "utf8");
const callbackSource = readFileSync(join(root, "../app/auth/callback/page.tsx"), "utf8");
assert.match(entraSource, /handleRedirectPromise\(\{ navigateToLoginRequestUrl: false \}\)/);
assert.match(entraSource, /workspaceAuthTokens/);
assert.match(entraSource, /cacheLocation: "sessionStorage"/);
assert.match(entraSource, /await app\.initialize\(\)/);
assert.match(entraSource, /if \(!ready\)/);

function token(aud: string) {
  const payload = Buffer.from(JSON.stringify({ aud })).toString("base64url");
  return `eyJhbGciOiJub25lIn0.${payload}.sig`;
}
const clientId = "ef5b80ab-c49f-4db2-925c-d688ebca48b8";
const graph = "00000003-0000-0000-c000-000000000000";
const idToken = token(clientId);
const graphToken = token(graph);
assert.deepEqual(workspaceAuthTokens(idToken, graphToken, clientId), [idToken]);
assert.deepEqual(workspaceAuthTokens(undefined, token(clientId), clientId), [token(clientId)]);
assert.deepEqual(workspaceAuthTokens(undefined, graphToken, clientId), []);
const syncSource = readFileSync(join(root, "workspace-sync.ts"), "utf8");
assert.match(syncSource, /entraClientId\(\)/);
assert.doesNotMatch(syncSource, /azureRuntimeConfig\(\)\.entraClientId\) \{\n\s*const token = await acquireWorkspaceToken/);
assert.doesNotMatch(entraSource, /redirectStartPage/);
assert.match(callbackSource, /window\.location\.replace/);
assert.doesNotMatch(callbackSource, /router\.replace/);
assert.doesNotMatch(callbackSource, /close this tab/);

console.log("entra.verify ok");
