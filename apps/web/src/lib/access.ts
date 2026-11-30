import type { Role, TeamMember, User } from "./types";

export const SUPER_ADMIN_EMAIL = "aishwarya.phalak@dillonmorgan.com";
export const ACCESS_LOCK_GENERATION = "invite-only-v1";

const FORMER_DEMO_ADMIN = "dillon@dillonmorgan.com";

export class InviteOnlyError extends Error {
  constructor() {
    super("This workspace is invite only. Ask Aishwarya Phalak for an invitation.");
    this.name = "InviteOnlyError";
  }
}

export function isSuperAdminEmail(email?: string | null) {
  return (email ?? "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

function invitedMember(email: string, team: TeamMember[]) {
  const needle = email.trim().toLowerCase();
  return team.find((member) => member.email.toLowerCase() === needle && member.active !== false && Boolean(member.invitedAt));
}

export function roleForNewSession(email: string, team: TeamMember[]): Role {
  if (isSuperAdminEmail(email)) return "admin";
  const member = invitedMember(email, team);
  if (!member) throw new InviteOnlyError();
  return member.role;
}

export function canEnterWorkspace(user: User | null | undefined, team: TeamMember[]): boolean {
  if (!user?.email) return false;
  if (isSuperAdminEmail(user.email)) return true;
  const member = team.find((row) => row.email.toLowerCase() === user.email.toLowerCase());
  if (member?.active === false) return false;
  if (member?.invitedAt) return true;
  return Boolean(user.signInAllowed && !member);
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
