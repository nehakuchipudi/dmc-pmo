import type { Role, TeamMember, User } from "./types";

export const SUPER_ADMIN_EMAIL = "aishwarya.phalak@dillonmorgan.com";
export const ACCESS_LOCK_GENERATION = "invite-only-v1";

const FORMER_DEMO_ADMIN = "dillon@dillonmorgan.com";

const SELF_SERVE_ROLES: Role[] = ["pm", "staff", "finance", "leadership", "client"];

export function isSuperAdminEmail(email?: string | null) {
  return (email ?? "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

function invitedMember(email: string, team: TeamMember[]) {
  const needle = email.trim().toLowerCase();
  return team.find((member) => member.email.toLowerCase() === needle && member.active !== false && Boolean(member.invitedAt));
}

export function roleForNewSession(email: string, team: TeamMember[], requested?: Role): Role {
  if (isSuperAdminEmail(email)) return "admin";
  const member = invitedMember(email, team);
  if (member) return member.role;
  if (requested && requested !== "admin" && SELF_SERVE_ROLES.includes(requested)) return requested;
  return "staff";
}

export function canEnterWorkspace(user: User | null | undefined, team: TeamMember[]): boolean {
  if (!user?.email) return false;
  if (isSuperAdminEmail(user.email)) return true;
  const member = team.find((row) => row.email.toLowerCase() === user.email.toLowerCase());
  if (member?.active === false) return false;
  if (user.instanceId && user.instanceId !== "inst-dmc") return user.signInAllowed !== false;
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
