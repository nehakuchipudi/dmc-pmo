"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { roleLabel, useAuth } from "@/lib/auth";
import { allAccounts } from "@/lib/directory";
import { filterPermissionPeople, permissionRoster, PERMISSION_AREAS, roleHasGrant, type EditableRole } from "@/lib/rbac";
import { useAppStore } from "@/lib/store";

const ROLES: EditableRole[] = ["leadership", "pm", "finance", "staff"];

export function SettingsPermissions() {
  const { can } = useAuth();
  const canManage = can("manage_users");
  const roleGrants = useAppStore((s) => s.roleGrants);
  const userGrants = useAppStore((s) => s.userGrants);
  const team = useAppStore((s) => s.team);
  const setRoleCapability = useAppStore((s) => s.setRoleCapability);
  const resetRoleGrants = useAppStore((s) => s.resetRoleGrants);
  const setUserCapability = useAppStore((s) => s.setUserCapability);
  const clearUserGrants = useAppStore((s) => s.clearUserGrants);
  const [role, setRole] = useState<EditableRole>("pm");
  const [userId, setUserId] = useState("");
  const [areaId, setAreaId] = useState(PERMISSION_AREAS[0]?.id ?? "home");
  const [userQuery, setUserQuery] = useState("");
  const [userOpen, setUserOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const userBox = useRef<HTMLDivElement>(null);
  const userInput = useRef<HTMLInputElement>(null);
  const area = PERMISSION_AREAS.find((item) => item.id === areaId) ?? PERMISSION_AREAS[0];

  const people = useMemo(() => permissionRoster(team, allAccounts()), [team]);
  const matches = useMemo(() => filterPermissionPeople(people, userQuery), [people, userQuery]);
  const showEveryone = !userQuery.trim() || "everyone in the role".includes(userQuery.trim().toLowerCase());
  const options = useMemo(
    () => [
      ...(showEveryone ? [{ id: "", name: "Everyone in the role", meta: "Role switches" }] : []),
      ...matches.map((item) => ({
        id: item.id,
        name: item.name,
        meta: [roleLabel(item.role), item.email, item.active ? "" : "Inactive"].filter(Boolean).join(" · "),
      })),
    ],
    [matches, showEveryone],
  );

  useEffect(() => {
    setHighlight(0);
  }, [userQuery, showEveryone]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!userBox.current?.contains(event.target as Node)) setUserOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  useEffect(() => {
    if (!userOpen) return;
    document.getElementById(`perm-user-opt-${highlight}`)?.scrollIntoView({ block: "nearest" });
  }, [highlight, userOpen]);

  const person = people.find((item) => item.id === userId) ?? null;
  const personRole = person && person.role !== "admin" && person.role !== "client" ? person.role : null;
  const activeRole: EditableRole = personRole ?? role;
  const personal = Boolean(person && userGrants?.[person.id]);
  const lockedAdmin = person?.role === "admin";

  function isOn(cap: (typeof PERMISSION_AREAS)[number]["items"][number]["cap"]) {
    if (lockedAdmin) return true;
    if (person && userGrants?.[person.id]) return userGrants[person.id].includes(cap);
    return roleHasGrant(roleGrants, activeRole, cap);
  }

  const sheetNote = lockedAdmin
    ? "Admin always keeps every permission."
    : person
      ? personal
        ? `Switches for ${person.name} only. Everyone else in ${roleLabel(person.role)} is unchanged.`
        : `Showing ${roleLabel(person.role)} permissions. A change here applies only to ${person.name}.`
      : `Switches for ${roleLabel(activeRole)}.`;

  function beginSearch() {
    if (!userOpen) {
      setUserQuery("");
      if (userInput.current) userInput.current.value = "";
    }
    setUserOpen(true);
  }

  function chooseUser(id: string) {
    setUserId(id);
    setUserQuery("");
    setUserOpen(false);
    userInput.current?.blur();
  }

  function onUserKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setUserOpen(true);
      setHighlight((index) => Math.min(index + 1, Math.max(options.length - 1, 0)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setUserOpen(true);
      setHighlight((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const option = options[highlight] ?? options[0];
      if (option) chooseUser(option.id);
      return;
    }
    if (event.key === "Escape") {
      setUserOpen(false);
      setUserQuery("");
    }
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Permissions</h1>
          <p className="page-sub">
            Access follows a role, so one change applies to everyone in that role. Type a name to find anyone in Users & roles, then pick that person to set permissions for them only. Admin always keeps every permission, which keeps the workspace from being locked. Client contacts stay on the portal.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!canManage || lockedAdmin}
          onClick={() => {
            if (person && personRole) clearUserGrants(person.id);
            else resetRoleGrants(activeRole);
          }}
        >
          {person && personRole ? "Use role defaults" : lockedAdmin ? "Admin keeps every permission" : `Restore ${roleLabel(activeRole)}`}
        </button>
      </header>
      <div className="perm-user" ref={userBox}>
        <span id="perm-user-label">User</span>
        <div className="perm-user-field">
          <input
            role="combobox"
            aria-labelledby="perm-user-label"
            aria-expanded={userOpen}
            aria-controls="perm-user-list"
            aria-autocomplete="list"
            aria-activedescendant={userOpen ? `perm-user-opt-${highlight}` : undefined}
            ref={userInput}
            placeholder={userOpen ? "Search by name" : "Everyone in the role"}
            value={userOpen ? userQuery : person ? `${person.name}, ${roleLabel(person.role)}` : ""}
            onFocus={beginSearch}
            onClick={beginSearch}
            onChange={(event) => {
              setUserQuery(event.target.value);
              setUserOpen(true);
            }}
            onKeyDown={onUserKeyDown}
          />
          {userOpen ? (
            <div id="perm-user-list" role="listbox" className="perm-user-menu" aria-label="Users and roles">
              {options.map((option, index) => (
                <button
                  key={option.id || "everyone"}
                  id={`perm-user-opt-${index}`}
                  type="button"
                  role="option"
                  aria-selected={option.id === (person?.id ?? "")}
                  className={index === highlight ? "is-active" : undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => chooseUser(option.id)}
                >
                  <span>{option.name}</span>
                  <span className="perm-user-meta">{option.meta}</span>
                </button>
              ))}
              {!options.length ? <p className="perm-user-empty">No users match that search.</p> : null}
            </div>
          ) : null}
        </div>
      </div>
      {person ? null : (
        <div className="perm-roles">
          {ROLES.map((item) => (
            <button
              key={item}
              type="button"
              className={item === role ? "btn btn-primary" : "btn btn-ghost"}
              onClick={() => setRole(item)}
            >
              {roleLabel(item)}
            </button>
          ))}
        </div>
      )}
      <div className="perm-layout">
        <div className="perm-nav panel">
          {PERMISSION_AREAS.map((item) => (
            <button key={item.id} type="button" className={item.id === area?.id ? "is-active" : ""} onClick={() => setAreaId(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="panel perm-sheet">
          <h2 className="section-title">{area?.label}</h2>
          <p className="page-sub">{sheetNote}</p>
          {area?.items.map((item) => {
            const on = isOn(item.cap);
            return (
              <label key={item.cap} className="perm-item">
                <span>
                  <span className="perm-label">{item.label}</span>
                  <span className="perm-detail">{item.detail}</span>
                </span>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!canManage || lockedAdmin}
                  aria-label={`${item.label} for ${person?.name ?? roleLabel(activeRole)}`}
                  onChange={(event) => {
                    if (person && personRole) setUserCapability(person.id, personRole, item.cap, event.target.checked);
                    else setRoleCapability(activeRole, item.cap, event.target.checked);
                  }}
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
