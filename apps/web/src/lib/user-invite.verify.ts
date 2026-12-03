import assert from "node:assert/strict";
import {
  inviteLandingHref,
  inviteLoginHref,
  inviteSignupHref,
  shouldAcceptInvite,
  userInviteBody,
  userInviteSubject,
} from "./user-invite";

assert.equal(userInviteSubject(), "You are invited to Uhuru");

const signup = inviteSignupHref({
  email: "jordan.lee@dillonmorgan.com",
  firstName: "Jordan",
  lastName: "Lee",
  origin: "https://dmc-pmo.vercel.app",
});
assert.ok(signup.includes("/signup/?"));
assert.ok(signup.includes("email=jordan.lee%40dillonmorgan.com"));
assert.ok(signup.includes("invite=1"));
assert.ok(signup.includes("first=Jordan"));
assert.equal(signup.includes("instance="), false);

const customerSignup = inviteSignupHref({
  email: "ada@gmail.com",
  instanceId: "inst-acme",
  firm: "Acme",
  origin: "https://uhuruppm.com",
});
assert.ok(customerSignup.includes("instance=inst-acme"));
assert.ok(customerSignup.includes("firm=Acme"));

const login = inviteLoginHref("jordan.lee@dillonmorgan.com", "https://dmc-pmo.vercel.app");
assert.equal(login, "https://dmc-pmo.vercel.app/login/?email=jordan.lee%40dillonmorgan.com");

const landing = inviteLandingHref({
  email: "jordan.lee@dillonmorgan.com",
  firstName: "Jordan",
  lastName: "Lee",
  role: "staff",
  origin: "https://dmc-pmo.vercel.app",
});
assert.ok(landing.includes("/login/?"));
assert.ok(landing.includes("email=jordan.lee%40dillonmorgan.com"));
assert.ok(landing.includes("invite=1"));
assert.ok(landing.includes("role=staff"));
assert.equal(landing.includes("/invite/"), false);
assert.equal(landing.includes("instance="), false);
assert.equal(shouldAcceptInvite("Jordan.Lee@dillonmorgan.com", "jordan.lee@dillonmorgan.com"), true);
assert.equal(shouldAcceptInvite("", "jordan.lee@dillonmorgan.com"), false);
assert.equal(shouldAcceptInvite("jordan.lee@dillonmorgan.com", "other@dillonmorgan.com"), false);

const body = userInviteBody({
  name: "Jordan Lee",
  email: "jordan.lee@dillonmorgan.com",
  role: "staff",
  inviterName: "A. Chen",
  loginHref: landing,
  workspaceName: "Dillon Morgan Consulting Inc.",
});
assert.match(body, /A\. Chen invited you to Dillon Morgan Consulting Inc\. as Staff/);
assert.match(body, /Sign in with jordan\.lee@dillonmorgan\.com/);
assert.match(body, /Sign in: https:\/\/dmc-pmo\.vercel\.app\/login\//);
assert.match(body, /invite=1/);
assert.match(body, /Work accounts sign in with Microsoft/);
assert.doesNotMatch(body, /create your account/i);
assert.doesNotMatch(body, /start a workspace/i);
assert.doesNotMatch(body, /sign up/i);
assert.doesNotMatch(body, /[\u2013\u2014]/);

console.log("user-invite.verify ok");
