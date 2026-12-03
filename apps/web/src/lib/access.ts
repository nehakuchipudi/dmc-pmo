import type { Role, TeamMember, User } from "./types";

export const SUPER_ADMIN_EMAIL = "aishwarya.phalak@dillonmorgan.com";
export const ACCESS_LOCK_GENERATION = "invite-only-v1";

const FORMER_DEMO_ADMIN = "dillon@dillonmorgan.com";

const SELF_SERVE_ROLES: Role[] = ["pm", "staff", "finance", "leadership", "client"];

export function isSuperAdminEmail(email?: string | null) {
  return (email ?? "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

function rosterKey(email: string) {
  const onmicrosoft = email.match(/^([^@]+)@([^.]+)\.onmicrosoft\.com$/);
  if (onmicrosoft) return `${onmicrosoft[1]}@${onmicrosoft[2]}`;
  const org = email.match(/^([^@]+)@([^.]+)\./);
  return org ? `${org[1]}@${org[2]}` : email;
}

export function sameRosterEmail(left?: string | null, right?: string | null) {
  const a = (left ?? "").trim().toLowerCase();
  const b = (right ?? "").trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  return rosterKey(a) === rosterKey(b);
}

function rosterAuthority(member: TeamMember) {
  return member.role !== "staff" || Boolean(member.roleUpdatedAt);
}

function byRosterAuthority(a: TeamMember, b: TeamMember) {
  const stamp = (b.roleUpdatedAt ?? "").localeCompare(a.roleUpdatedAt ?? "");
  if (stamp) return stamp;
  const aAssigned = rosterAuthority(a);
  const bAssigned = rosterAuthority(b);
  if (aAssigned !== bAssigned) return aAssigned ? -1 : 1;
  return 0;
}

export function rosterMatches(email: string, team: TeamMember[]) {
  return team.filter((member) => sameRosterEmail(member.email, email));
}

export function activeRosterMember(email: string, team: TeamMember[]) {
  return rosterMatches(email, team).filter((member) => member.active !== false).sort(byRosterAuthority)[0];
}

export function mergedRosterMember(remote: TeamMember, local: TeamMember): TeamMember {
  const winner = [remote, local].sort(byRosterAuthority)[0];
  return {
    ...remote,
    ...local,
    ...winner,
    id: local.id || remote.id,
    role: winner.role,
    roleUpdatedAt: winner.roleUpdatedAt,
    invitedAt: remote.invitedAt || local.invitedAt,
    active: winner.active !== false,
    name: winner.name || local.name || remote.name,
    email: winner.email || local.email || remote.email,
  };
}

export function mergeRoster(remote: TeamMember[], local: TeamMember[]): TeamMember[] {
  const rows = new Map<string, TeamMember>();
  for (const member of remote) {
    if (!member?.email) continue;
    const key = rosterKey(member.email.trim().toLowerCase());
    const prev = rows.get(key);
    rows.set(key, prev ? mergedRosterMember(member, prev) : member);
  }
  for (const member of local) {
    if (!member?.email) continue;
    const key = rosterKey(member.email.trim().toLowerCase());
    const prev = rows.get(key);
    rows.set(key, prev ? mergedRosterMember(prev, member) : member);
  }
  return [...rows.values()];
}

export function roleForNewSession(email: string, team: TeamMember[], requested?: Role): Role {
  if (isSuperAdminEmail(email)) return "admin";
  const member = activeRosterMember(email, team);
  if (member) return member.role;
  if (requested && requested !== "admin" && SELF_SERVE_ROLES.includes(requested)) return requested;
  return "staff";
}

export function canEnterWorkspace(user: User | null | undefined, team: TeamMember[]): boolean {
  if (!user?.email) return false;
  if (isSuperAdminEmail(user.email)) return true;
  const matches = rosterMatches(user.email, team);
  if (matches.length && matches.every((member) => member.active === false)) return false;
  if (user.instanceId && user.instanceId !== "inst-dmc") return user.signInAllowed !== false;
  const member = activeRosterMember(user.email, team);
  if (user.signInAllowed && member) return true;
  return Boolean(member?.invitedAt);
}

export function lockWorkspaceRoster(team: TeamMember[], locked: boolean, seed: TeamMember[]): { team: TeamMember[] } | null {
  let changed = false;
  let next = team.map((member) => {
    if (isSuperAdminEmail(member.email)) {
      const title = member.title === "Project Owner" ? "Super Admin" : member.title;
      if (member.role !== "admin" || title !== member.title) {
        changed = true;
        return { ...member, role: "admin" as const, title };
      }
      return member;
    }
    if (!locked && member.email.toLowerCase() === FORMER_DEMO_ADMIN && member.role === "admin") {
      changed = true;
      return { ...member, role: "leadership" as const };
    }
    return member;
  });
  if (!next.some((member) => isSuperAdminEmail(member.email))) {
    const seedAdmin = seed.find((member) => isSuperAdminEmail(member.email));
    if (seedAdmin) {
      next = [{ ...seedAdmin, role: "admin", title: "Super Admin" }, ...next];
      changed = true;
    }
  }
  if (!changed && locked) return null;
  return { team: next };
}
