import assert from "node:assert/strict";
import { canEnterWorkspace, isSuperAdminEmail, lockWorkspaceRoster, mergeRoster, roleForNewSession } from "./access";
import { applyTeamRole } from "./rbac";
import type { TeamMember, User } from "./types";

const aishwarya: User = {
  id: "u-ap",
  name: "Aishwarya Phalak",
  initials: "AP",
  role: "pm",
  email: "aishwarya.phalak@dillonmorgan.com",
};

const dillon: User = {
  id: "u-admin",
  name: "Dillon Morgan",
  initials: "DM",
  role: "admin",
  email: "dillon@dillonmorgan.com",
};

const roster: TeamMember[] = [
  { id: "tm-dm", name: "Dillon Morgan", email: "dillon@dillonmorgan.com", initials: "DM", role: "admin", active: true, billRate: 0, costRate: 0 },
  { id: "tm-ap", name: "Aishwarya Phalak", email: "aishwarya.phalak@dillonmorgan.com", initials: "AP", role: "pm", title: "Project Owner", active: true, billRate: 0, costRate: 0 },
  { id: "tm-jk", name: "J. Kim", email: "jkim@dillonmorgan.com", initials: "JK", role: "staff", active: true, billRate: 0, costRate: 0 },
];

assert.equal(isSuperAdminEmail(" Aishwarya.Phalak@dillonmorgan.com "), true);
assert.equal(canEnterWorkspace(aishwarya, roster), true);
assert.equal(canEnterWorkspace(dillon, roster), false);
assert.equal(applyTeamRole(aishwarya, roster)?.role, "admin");
assert.equal(roleForNewSession(aishwarya.email, roster), "admin");
assert.equal(roleForNewSession("new.person@dillonmorgan.com", roster, "admin"), "staff");
assert.equal(roleForNewSession("new.person@dillonmorgan.com", roster, "pm"), "pm");
assert.equal(
  canEnterWorkspace(
    { id: "u-new", name: "New Person", initials: "NP", role: "staff", email: "new.person@dillonmorgan.com", signInAllowed: true },
    roster,
  ),
  false,
);
assert.equal(
  canEnterWorkspace(
    {
      id: "u-acme",
      name: "Acme Admin",
      initials: "AA",
      role: "admin",
      email: "owner@acme.example",
      signInAllowed: true,
      instanceId: "inst-acme",
    },
    roster,
  ),
  true,
);

const invited = roster.map((member) => (member.id === "tm-jk" ? { ...member, invitedAt: "Nov 30, 2026" } : member));
assert.equal(roleForNewSession("jkim@dillonmorgan.com", invited), "staff");
const neha: TeamMember = {
  id: "tm-neha",
  name: "Sri Neha Kuchipudi",
  email: "neha.kuchipudi@dillonmorgan.com",
  initials: "SN",
  role: "admin",
  active: true,
  billRate: 0,
  costRate: 0,
  invitedAt: "Dec 3, 9:14 PM",
};
assert.equal(roleForNewSession(neha.email, [neha], "staff"), "admin");
assert.equal(roleForNewSession("neha.kuchipudi@dillonmorgan.onmicrosoft.com", [neha]), "admin");
assert.equal(
  applyTeamRole(
    { id: "u-neha", name: "Neha", initials: "SN", role: "staff", email: neha.email, signInAllowed: true },
    [neha],
  )?.role,
  "admin",
);
const kept = mergeRoster(
  [neha],
  [{ ...neha, id: "tm-local", role: "staff", roleUpdatedAt: undefined }],
);
assert.equal(kept.length, 1);
assert.equal(kept[0]?.role, "admin");
assert.equal(kept[0]?.id, "tm-local");
const demoted = mergeRoster(
  [{ ...neha, role: "staff", roleUpdatedAt: "2026-12-04T00:00:00.000Z" }],
  [{ ...neha, role: "admin", roleUpdatedAt: "2026-12-03T00:00:00.000Z" }],
);
assert.equal(demoted[0]?.role, "staff");
assert.equal(canEnterWorkspace({ ...dillon, id: "u-staff", email: "jkim@dillonmorgan.com", role: "staff", name: "J. Kim", initials: "JK" }, invited), true);

const locked = lockWorkspaceRoster(roster, false, roster);
assert.equal(locked?.team.find((member) => member.id === "tm-ap")?.role, "admin");
assert.equal(locked?.team.find((member) => member.id === "tm-ap")?.title, "Super Admin");
assert.equal(locked?.team.find((member) => member.id === "tm-dm")?.role, "leadership");
assert.equal(lockWorkspaceRoster(locked?.team ?? [], true, roster), null);

console.log("access lock ok");
