"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Database, Globe, Layers, MoreVertical, Receipt, Settings as SettingsIcon, Shield, Users, Workflow, Zap } from "lucide-react";
import { clsx } from "clsx";
import { RowMenu } from "@/components/RowMenu";
import { Avatar, Modal, StatusPill } from "@/components/ui";
import { IfCan } from "@/components/auth/IfCan";
import { EmailDomainRecords } from "@/components/settings/EmailDomainRecords";
import { OutlookMailCard } from "@/components/settings/OutlookMailCard";
import { SettingsAccelo } from "@/components/settings/SettingsAccelo";
import { SettingsPermissions } from "@/components/settings/SettingsPermissions";
import { SettingsInvoicePricing } from "@/components/settings/SettingsInvoicePricing";
import { readTeamMemberForm, TeamMemberForm, USER_ROLES } from "@/components/settings/TeamMemberForm";
import { roleLabel, useAuth } from "@/lib/auth";
import { isPricingPanel, PRICING_PANELS, type PricingPanel } from "@/lib/invoice-pricing";
import { PROJECT_LIFECYCLE_STATUSES } from "@/lib/project-lifecycle";
import { customerModuleVisible, isModuleEnabled, NAV_MODULES, PACKS, type PackId } from "@/lib/modules";
import { isDmcInstance, activeInstanceId } from "@/lib/instances";
import { ROLE_SUMMARIES } from "@/lib/rbac";
import { useAppStore } from "@/lib/store";
import { inviteLandingHref } from "@/lib/user-invite";

type SettingsSection = "capabilities" | "users" | "permissions" | "lifecycle" | "email" | "billing" | "accelo" | "prefs";

const SECTIONS: SettingsSection[] = ["capabilities", "users", "permissions", "lifecycle", "email", "billing", "accelo", "prefs"];

function isSettingsSection(value: string | null): value is SettingsSection {
  return !!value && SECTIONS.includes(value as SettingsSection);
}

const RAIL: { id: SettingsSection; label: string; icon: typeof Users; needUsers?: boolean; needBilling?: boolean; dmcOnly?: boolean }[] = [
  { id: "capabilities", label: "Capabilities", icon: Layers },
  { id: "users", label: "Users & roles", icon: Users, needUsers: true },
  { id: "permissions", label: "Permissions", icon: Shield, needUsers: true },
  { id: "lifecycle", label: "Lifecycle", icon: Workflow, needUsers: true },
  { id: "email", label: "Email domain", icon: Globe, needUsers: true, dmcOnly: true },
  { id: "billing", label: "Invoice & Pricing", icon: Receipt, needBilling: true },
  { id: "accelo", label: "Accelo import", icon: Database, needBilling: true, dmcOnly: true },
  { id: "prefs", label: "Preferences", icon: SettingsIcon },
];

function PackCapabilityCard({
  packId,
  label,
  summary,
  enabledPacks,
  disabledModules,
  canManage,
  onPack,
  onModule,
}: {
  packId: PackId;
  label: string;
  summary: string;
  enabledPacks: PackId[];
  disabledModules: string[];
  canManage: boolean;
  onPack: (pack: PackId, enabled: boolean) => void;
  onModule: (href: string, enabled: boolean) => void;
}) {
  const box = useRef<HTMLInputElement>(null);
  const modules = NAV_MODULES.filter((item) => item.pack === packId && item.href !== "/app/roles" && customerModuleVisible(item.href, isDmcInstance(activeInstanceId())));
  const packOn = enabledPacks.includes(packId);
  const enabledCount = modules.filter((item) => isModuleEnabled(item.href, enabledPacks, disabledModules)).length;
  const allOn = packOn && enabledCount === modules.length;
  const mixed = packOn && enabledCount > 0 && enabledCount < modules.length;
  useEffect(() => {
    if (box.current) box.current.indeterminate = mixed;
  }, [mixed]);

  return (
    <div className="panel p-4">
      <label className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-[var(--color-navy)]">{label}</div>
          <p className="mt-1 text-sm text-[var(--color-muted)]">{summary}</p>
        </div>
        <input
          ref={box}
          type="checkbox"
          aria-label={`Enable ${label}`}
          checked={allOn}
          disabled={!canManage}
          onChange={(event) => onPack(packId, event.target.checked)}
        />
      </label>
      <ul className="mt-3 space-y-1.5">
        {modules.map((item) => {
          const on = isModuleEnabled(item.href, enabledPacks, disabledModules);
          return (
            <li key={item.href}>
              <label className="flex items-center justify-between gap-3 text-sm text-[var(--color-ink)]">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  aria-label={`Enable ${item.label}`}
                  checked={on}
                  disabled={!canManage}
                  onChange={(event) => onModule(item.href, event.target.checked)}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SettingsWorkspace() {
  const { can } = useAuth();
  const canViewUsers = can("view_users");
  const canManageUsers = can("manage_users");
  const canManagePacks = can("manage_users") || can("manage_service_ops");
  const canConfigure = can("configure_lifecycle");
  const enabledPacks = useAppStore((s) => s.enabledPacks);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const setPackEnabled = useAppStore((s) => s.setPackEnabled);
  const setModuleEnabled = useAppStore((s) => s.setModuleEnabled);
  const team = useAppStore((s) => s.team);
  const addTeamMember = useAppStore((s) => s.addTeamMember);
  const inviteTeamMember = useAppStore((s) => s.inviteTeamMember);
  const updateTeamMember = useAppStore((s) => s.updateTeamMember);
  const setTeamMemberActive = useAppStore((s) => s.setTeamMemberActive);
  const pushToast = useAppStore((s) => s.pushToast);
  const projectWorkflow = useAppStore((s) => s.projectWorkflow);
  const setProjectWorkflowTransition = useAppStore((s) => s.setProjectWorkflowTransition);
  const setProjectWorkflowRoles = useAppStore((s) => s.setProjectWorkflowRoles);
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("section");
  const requestedPanel = searchParams.get("panel");
  const [section, setSection] = useState<SettingsSection>(isSettingsSection(requested) ? requested : "capabilities");
  const panel: PricingPanel = isPricingPanel(requestedPanel) ? requestedPanel : "settings";
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const [query, setQuery] = useState("");
  const editing = team.find((m) => m.id === editId);
  const dmcWorkspace = isDmcInstance(activeInstanceId());

  useEffect(() => {
    if (!dmcWorkspace && (requested === "email" || requested === "accelo")) {
      setSection("capabilities");
      router.replace("/app/settings/", { scroll: false });
      return;
    }
    if (isSettingsSection(requested)) setSection(requested);
  }, [dmcWorkspace, requested, router]);

  function writeSettingsUrl(next: SettingsSection, nextPanel?: PricingPanel) {
    setSection(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "capabilities") params.delete("section");
    else params.set("section", next);
    if (next === "billing") params.set("panel", nextPanel ?? (isPricingPanel(params.get("panel")) ? (params.get("panel") as PricingPanel) : "settings"));
    else params.delete("panel");
    const qs = params.toString();
    router.replace(qs ? `/app/settings/?${qs}` : "/app/settings/", { scroll: false });
  }

  function openSection(next: SettingsSection) {
    writeSettingsUrl(next, next === "billing" && section === "billing" ? panel : "settings");
  }

  function openPricingPanel(next: PricingPanel) {
    writeSettingsUrl("billing", next);
  }

  const items = RAIL.filter(
    (item) => (!item.dmcOnly || dmcWorkspace) && (!item.needUsers || canViewUsers) && (!item.needBilling || can("view_billing")),
  );
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return team.filter((m) => {
      if (!showInactive && !m.active) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.title ?? "").toLowerCase().includes(q) ||
        roleLabel(m.role).toLowerCase().includes(q)
      );
    });
  }, [team, showInactive, query]);

  return (
    <div className="settings-shell fade-in">
      <aside className="settings-rail" aria-label="Settings">
        {items.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <div key={item.id} className="settings-rail-group">
              <button
                type="button"
                className={clsx("settings-rail-item", active && "is-active")}
                onClick={() => openSection(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
              {item.id === "billing" && active
                ? PRICING_PANELS.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      className={clsx("settings-rail-child", panel === child.id && "is-active")}
                      onClick={() => openPricingPanel(child.id)}
                    >
                      {child.label}
                    </button>
                  ))
                : null}
            </div>
          );
        })}
        {dmcWorkspace && can("view_automations") ? (
          <Link href="/app/automations" className="settings-rail-item">
            <Zap size={16} />
            <span>Automations</span>
          </Link>
        ) : null}
      </aside>

      <div className="settings-main">
        {section === "capabilities" ? (
          <>
            <header className="page-header">
              <div>
                <h1 className="page-title">Capabilities</h1>
                <p className="page-sub">
                  Uhuru is one modular platform. Turn a section on or off, and turn each module inside it on or off.
                  Home and the left nav update as soon as you change one.
                </p>
              </div>
            </header>
            <div className="grid gap-3 lg:grid-cols-3">
              {PACKS.map((pack) => (
                <PackCapabilityCard
                  key={pack.id}
                  packId={pack.id}
                  label={pack.label}
                  summary={pack.summary}
                  enabledPacks={enabledPacks}
                  disabledModules={disabledModules}
                  canManage={canManagePacks}
                  onPack={setPackEnabled}
                  onModule={setModuleEnabled}
                />
              ))}
            </div>
          </>
        ) : null}

        {section === "users" ? (
          <div className="settings-users">
            <header className="page-header">
              <div>
                <h1 className="page-title">Users & roles</h1>
                <p className="page-sub">
                  {canManageUsers
                    ? "Add people, send an invite, assign roles, set rates, and decide who can see hours versus budgets."
                    : "Review who is on the workspace and what each role can do. Only an admin can change access."}
                </p>
              </div>
              <div className="page-header-actions">
                <label className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
                  <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
                  Show inactive
                </label>
                <IfCan cap="manage_users">
                  <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
                    Add user
                  </button>
                </IfCan>
              </div>
            </header>

            {canManageUsers ? <OutlookMailCard returnTo="/app/settings/?section=users" /> : null}

            <label className="settings-search">
              <input
                type="search"
                placeholder="Search users"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <div className="panel">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Title</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Finance</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <Avatar initials={m.initials} name={m.name} size={32} />
                            <div>
                              <div className="font-medium">{m.name}</div>
                              {m.department ? <div className="text-xs text-[var(--color-muted)]">{m.department}</div> : null}
                            </div>
                          </div>
                        </td>
                        <td className="text-[var(--color-muted)]">{m.title || "None"}</td>
                        <td className="text-[var(--color-muted)]" title={m.email}>{m.email}</td>
                        <td>{roleLabel(m.role)}</td>
                        <td className="text-[var(--color-muted)]">
                          {m.financialVisibility === "rates_and_budgets" ? "Rates and budgets" : "Hours only"}
                        </td>
                        <td>
                          <div className="flex flex-col items-start gap-1">
                            <StatusPill tone={m.active ? "success" : "neutral"}>{m.active ? "Active" : "Inactive"}</StatusPill>
                            {m.invitedAt ? (
                              <div className="text-xs text-[var(--color-muted)] whitespace-nowrap">Invited {m.invitedAt}</div>
                            ) : null}
                          </div>
                        </td>
                        <td className="row-actions text-right">
                          {canManageUsers ? (
                            <>
                              <button
                                type="button"
                                className="icon-btn"
                                aria-label={`Actions for ${m.name}`}
                                aria-haspopup="menu"
                                aria-expanded={menu?.id === m.id}
                                onClick={(e) => {
                                  const el = e.currentTarget;
                                  setMenu((cur) => (cur?.id === m.id ? null : { id: m.id, el }));
                                }}
                              >
                                <MoreVertical size={16} />
                              </button>
                              <RowMenu
                                open={menu?.id === m.id}
                                anchor={menu?.id === m.id ? menu.el : null}
                                onClose={() => setMenu(null)}
                              >
                                <button type="button" role="menuitem" onClick={() => { setEditId(m.id); setMenu(null); }}>
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    inviteTeamMember(m.id);
                                    setMenu(null);
                                  }}
                                >
                                  {m.invitedAt ? "Resend invite" : "Send invite"}
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    const href = inviteLandingHref({
                                      email: m.email,
                                      firstName: m.firstName,
                                      lastName: m.lastName,
                                      role: m.role,
                                    });
                                    void navigator.clipboard.writeText(href);
                                    pushToast("Invite link copied");
                                    setMenu(null);
                                  }}
                                >
                                  Copy invite link
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setTeamMemberActive(m.id, !m.active);
                                    setMenu(null);
                                  }}
                                >
                                  {m.active ? "Deactivate" : "Reactivate"}
                                </button>
                              </RowMenu>
                            </>
                          ) : (
                            <span className="text-xs text-[var(--color-muted)]">View only</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!rows.length ? (
                      <tr>
                        <td colSpan={7} className="empty-row">
                          No users match that search.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ROLE_SUMMARIES.filter((item) => item.role !== "client").map((item) => (
                <RoleCard key={item.role} title={item.title} body={item.body} />
              ))}
            </div>
          </div>
        ) : null}

        {section === "permissions" ? <SettingsPermissions /> : null}

        {section === "lifecycle" ? (
          <div className="space-y-4">
            <header className="page-header">
              <div>
                <h1 className="page-title">Lifecycle</h1>
                <p className="page-sub">Manage who can change project status and which moves are allowed.</p>
              </div>
            </header>
            <div className="panel p-4">
              <h2 className="section-title">Who can change status</h2>
              <p className="mb-3 text-sm text-[var(--color-muted)]">
                Authorized roles can move a project from the header. Invalid transitions stay blocked.
              </p>
              <div className="flex flex-wrap gap-3">
                {USER_ROLES.filter((role) => role !== "client").map((role) => {
                  const checked = projectWorkflow.changerRoles.includes(role);
                  return (
                    <label key={role} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={role === "admin" ? true : checked}
                        disabled={!canConfigure || role === "admin"}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...projectWorkflow.changerRoles, role]
                            : projectWorkflow.changerRoles.filter((item) => item !== role);
                          setProjectWorkflowRoles(next);
                        }}
                      />
                      {roleLabel(role)}
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="panel overflow-x-auto p-4">
              <h2 className="section-title">Allowed transitions</h2>
              <p className="mb-3 text-sm text-[var(--color-muted)]">
                Check a cell to allow moving from the row status to the column status.
              </p>
              <table className="lifecycle-matrix">
                <thead>
                  <tr>
                    <th>From</th>
                    {PROJECT_LIFECYCLE_STATUSES.map((status) => (
                      <th key={status}>{status}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PROJECT_LIFECYCLE_STATUSES.map((from) => (
                    <tr key={from}>
                      <td className="font-medium">{from}</td>
                      {PROJECT_LIFECYCLE_STATUSES.map((to) => {
                        const allowed = (projectWorkflow.transitions[from] ?? []).includes(to);
                        return (
                          <td key={`${from}-${to}`}>
                            {from === to ? (
                              <span className="text-[var(--color-muted)]">Current</span>
                            ) : (
                              <input
                                type="checkbox"
                                aria-label={`Allow ${from} to ${to}`}
                                checked={allowed}
                                disabled={!canConfigure}
                                onChange={(e) => setProjectWorkflowTransition(from, to, e.target.checked)}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {section === "billing" ? <SettingsInvoicePricing panel={panel} /> : null}
        {section === "accelo" ? <SettingsAccelo /> : null}

        {section === "email" ? (
          <>
            <header className="page-header">
              <div>
                <h1 className="page-title">Email domain / DNS records</h1>
                <p className="page-sub">
                  Prove Uhuru may send invoices and reminders as your company, so inboxes do not treat them as spam.
                </p>
              </div>
            </header>
            <EmailDomainRecords />
          </>
        ) : null}

        {section === "prefs" ? (
          <>
            <header className="page-header">
              <div>
                <h1 className="page-title">Preferences</h1>
                <p className="page-sub">Workspace alerts for your sign-in. These stay on this device.</p>
              </div>
            </header>
            <div className="panel space-y-4 p-4 text-sm">
              <label className="flex items-center justify-between gap-3">
                <span>Email me overdue invoice alerts</span>
                <input type="checkbox" defaultChecked />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span>Friday timesheet reminder</span>
                <input type="checkbox" defaultChecked />
              </label>
            </div>
          </>
        ) : null}
      </div>

      <Modal open={open} title="Add user" onClose={() => setOpen(false)} xl>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const { sendInvite, ...value } = readTeamMemberForm(e.currentTarget);
            addTeamMember({ ...value, sendInvite });
            setOpen(false);
          }}
        >
          <TeamMemberForm team={team} submitLabel="Create user" />
        </form>
      </Modal>

      <Modal open={!!editing} title="Edit user" onClose={() => setEditId(null)} xl>
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const { sendInvite: _invite, ...value } = readTeamMemberForm(e.currentTarget);
              updateTeamMember(editing.id, value);
              setEditId(null);
            }}
          >
            <TeamMemberForm member={editing} team={team} submitLabel="Save user" />
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

function RoleCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel p-4">
      <div className="font-semibold text-[var(--color-navy)]">{title}</div>
      <p className="mt-1 text-sm text-[var(--color-muted)]">{body}</p>
    </div>
  );
}
