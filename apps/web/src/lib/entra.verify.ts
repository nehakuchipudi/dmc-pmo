import assert from "node:assert/strict";
import type { AccountInfo } from "@azure/msal-browser";
import { ENTRA_SCOPES, MAIL_SCOPES, SIGNIN_SCOPES, claimsFromAccount, takeAfterAuthPath } from "./entra";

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

console.log("entra.verify ok");
