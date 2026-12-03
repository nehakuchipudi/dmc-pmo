"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { findAccount, upsertDirectoryUser } from "./directory";
import { entraConfigured, startEntraSignOut } from "./entra";
import { refreshWorkspaceFromAzure } from "./workspace-sync";
import { users } from "./data";
import { canEnterWorkspace } from "./access";
import { applyTeamRole, can as roleCan, canSeeFinancials as roleSeesMoney, type Capability } from "./rbac";
import { useAppStore } from "./store";
import type { Role, User } from "./types";

const STORAGE_KEY = "dmc-pmo-user";

type AuthContextValue = {
  user: User | null;
  setUserId: (id: string) => void;
  setSessionUser: (next: User) => void;
  logout: () => void;
  isInternal: boolean;
  isClient: boolean;
  can: (cap: Capability) => boolean;
  canSeeFinancials: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function lookupUser(id: string | null) {
  if (!id) return null;
  return findAccount(id) ?? users.find((u) => u.id === id) ?? null;
}

function hydrateAzureWorkspace() {
  refreshWorkspaceFromAzure();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const team = useAppStore((s) => s.team);
  const roleGrants = useAppStore((s) => s.roleGrants);
  const userGrants = useAppStore((s) => s.userGrants);
  const resolved = useMemo(() => {
    const next = applyTeamRole(user, team);
    return next && canEnterWorkspace(next, team) ? next : null;
  }, [user, team]);

  useEffect(() => {
    const saved = lookupUser(window.localStorage.getItem(STORAGE_KEY));
    if (saved && canEnterWorkspace(saved, useAppStore.getState().team)) setUser(saved);
    else window.localStorage.removeItem(STORAGE_KEY);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!user) return;
    if (canEnterWorkspace(user, useAppStore.getState().team)) return;
    setUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, [user, team]);

  useEffect(() => {
    if (!user?.email || !resolved || resolved.role === user.role) return;
    const next = upsertDirectoryUser({
      name: resolved.name,
      email: resolved.email,
      role: resolved.role,
      signInAllowed: true,
      entraOid: resolved.entraOid,
      notifyEmail: resolved.notifyEmail,
      instanceId: resolved.instanceId,
    });
    setUser(next);
  }, [resolved, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: resolved,
      setUserId: (id: string) => {
        const next = lookupUser(id);
        if (!next || !canEnterWorkspace(next, useAppStore.getState().team)) {
          setUser(null);
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        setUser(next);
        window.localStorage.setItem(STORAGE_KEY, next.id);
        hydrateAzureWorkspace();
      },
      setSessionUser: (next: User) => {
        if (!canEnterWorkspace(next, useAppStore.getState().team)) {
          setUser(null);
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        setUser(next);
        window.localStorage.setItem(STORAGE_KEY, next.id);
        hydrateAzureWorkspace();
      },
      logout: () => {
        const usedEntra = Boolean(resolved?.entraOid);
        setUser(null);
        window.localStorage.removeItem(STORAGE_KEY);
        if (usedEntra && entraConfigured()) {
          void startEntraSignOut();
        }
      },
      isInternal: !!resolved && resolved.role !== "client",
      isClient: !!resolved && resolved.role === "client",
      can: (cap: Capability) => roleCan(resolved?.role, cap, resolved?.id),
      canSeeFinancials: roleSeesMoney(resolved, team),
    }),
    [resolved, team, roleGrants, userGrants],
  );

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] text-[var(--color-muted)]">
        Loading Uhuru...
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function roleLabel(role: Role) {
  switch (role) {
    case "admin":
      return "Admin";
    case "pm":
      return "Project Manager";
    case "staff":
      return "Staff";
    case "finance":
      return "Finance";
    case "leadership":
      return "Leadership";
    case "client":
      return "Client Contact";
  }
}
