"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Contact,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  Gift,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Plus,
  Receipt,
  Repeat,
  ScrollText,
  Search,
  Settings,
  Shield,
  Sparkles,
  Ticket,
  Timer,
  UserRound,
  Users,
  UsersRound,
  Workflow,
  Wrench,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { clsx } from "clsx";
import { formatRecordStamp } from "@/lib/activity";
import { isSuperAdminEmail } from "@/lib/access";
import { roleLabel, useAuth } from "@/lib/auth";
import { activeInstanceId, isDmcInstance, monthlyPrice, readActiveInstance, rememberActiveInstance } from "@/lib/instances";
import { billingDateLabel, cardSummary, settleWorkspacePlan, workspacePrice } from "@/lib/workspace-billing";
import { Avatar, ConfirmModal, Drawer, Field, Modal, TextSelect, TextTextarea } from "@/components/ui";
import { CreateForms, type CreateKind } from "@/components/CreateForms";
import { AccessDenied } from "@/components/shell/AccessDenied";
import { canAccessHref, canCreateKind } from "@/lib/rbac";
import { NAV_GROUP_ORDER, NAV_GROUPS, NAV_MODULES, PACKS, customerModuleVisible, hasPack, isModuleEnabled, packForHref } from "@/lib/modules";
import { canUsePack, DMC_INSTANCE_NAME } from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";
import { formatDisplayDate } from "@/lib/seed";
import { CommandSearch } from "@/components/shell/CommandSearch";
import { invoiceViewHref, projectTabHref } from "@/lib/project-tabs";
import { UhuruLogo } from "@/components/brand/UhuruLogo";
import { HelpSupport, HelpTrigger } from "@/components/help/HelpSupport";
import { FeedbackDialog } from "@/components/shell/FeedbackDialog";
import { timerClock } from "@/lib/timesheet-work";

const NAV_ICONS: Record<string, typeof Building2> = {
  "/app/home": LayoutDashboard,
  "/app/projects": Briefcase,
  "/app/work": Workflow,
  "/app/tickets": Ticket,
  "/app/timesheets": Clock3,
  "/app/ideas": Lightbulb,
  "/app/automations": Zap,
  "/app/resources": Users,
  "/app/team": UsersRound,
  "/app/employee": UserRound,
  "/app/roles": Shield,
  "/app/work-journey": Map,
  "/app/work-orders": ClipboardCheck,
  "/app/recurring-services": Repeat,
  "/app/documents": FolderOpen,
  "/app/work-schedule": CalendarRange,
  "/app/scheduling": CalendarClock,
  "/app/approvals": BadgeCheck,
  "/app/companies": Building2,
  "/app/contacts": Contact,
  "/app/retainers": ClipboardList,
  "/app/billing": Receipt,
  "/app/quotes": FileSpreadsheet,
  "/app/reports": BarChart3,
  "/app/analytics": BarChart3,
  "/app/instances": Layers,
  "/app/promotional-trial": Gift,
  "/app/audit": ScrollText,
  "/app/settings": Settings,
};

const SECTION_WORDS: Record<string, string> = {
  "/app/projects": "project jobs schedule plan milestones tasks",
  "/app/work": "tasks work",
  "/app/tickets": "tickets issues support",
  "/app/timesheets": "time timesheet hours",
  "/app/resources": "resources people staff",
  "/app/team": "team staff people members",
  "/app/companies": "companies clients accounts assets",
  "/app/contacts": "contacts people",
  "/app/retainers": "retainers contracts",
  "/app/billing": "billing invoices invoice payments",
  "/app/quotes": "quotes sales",
  "/app/work-orders": "work orders",
  "/app/work-schedule": "schedule calendar",
  "/app/scheduling": "schedule calendar",
  "/app/settings": "settings users roles",
  "/app/reports": "reports analytics portfolio budget utilization milestones risks",
};

const GROUP_ICONS: Record<string, typeof Building2> = {
  project_management: Briefcase,
  resource_management: Users,
  service_operations: Wrench,
  business_management: Building2,
  intelligence: BarChart3,
  administration: Shield,
  settings: Settings,
};

function deniedModuleName(pathname: string) {
  if (pathname.startsWith("/app/settings")) return "Settings";
  if (pathname.startsWith("/app/strategy")) return "Strategy";
  if (pathname.startsWith("/app/portfolios")) return "Portfolios";
  const pack = packForHref(pathname);
  const match = NAV_MODULES.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return match?.label ?? (pack ? PACKS.find((item) => item.id === pack)?.label : undefined);
}

type MenuId = "create" | "profile" | "time" | "tasks" | "help" | null;

function hoverMenuProps(
  id: Exclude<MenuId, null>,
  setMenu: (value: MenuId | ((current: MenuId) => MenuId)) => void,
  timer: { current: number },
) {
  return {
    onMouseEnter: () => {
      window.clearTimeout(timer.current);
      setMenu(id);
    },
    onMouseLeave: () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setMenu((current) => (current === id ? null : current));
      }, 180);
    },
  };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isInternal, logout, can } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [flyout, setFlyout] = useState<{ id: string; top: number; left: number } | null>(null);
  const [menu, setMenu] = useState<MenuId>(null);
  const hoverTimer = useRef(0);
  const flyoutTimer = useRef(0);
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [createDefaults, setCreateDefaults] = useState<{
    companyId?: string;
    projectId?: string;
    milestoneId?: string;
    taskId?: string;
    workKind?: "project" | "phase" | "task" | "subtask";
    hours?: number;
  }>({});
  const [tasksOpen, setTasksOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<"guide" | "chat">("guide");

  function openHelp(tab: "guide" | "chat" = "guide") {
    setHelpTab(tab);
    setHelpOpen(true);
  }
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(Date.now());
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [noteCompanyId, setNoteCompanyId] = useState("");
  const [signOutOpen, setSignOutOpen] = useState(false);

  const tasks = useAppStore((s) => s.tasks);
  const projects = useAppStore((s) => s.projects);
  const companies = useAppStore((s) => s.companies);
  const tickets = useAppStore((s) => s.tickets);
  const contacts = useAppStore((s) => s.contacts);
  const portfolios = useAppStore((s) => s.portfolios);
  const ideas = useAppStore((s) => s.ideas);
  const objectives = useAppStore((s) => s.objectives);
  const invoices = useAppStore((s) => s.invoices);
  const retainers = useAppStore((s) => s.retainers);
  const milestones = useAppStore((s) => s.milestones);
  const expenses = useAppStore((s) => s.expenses);
  const team = useAppStore((s) => s.team);
  const companyAssets = useAppStore((s) => s.companyAssets);
  const notifications = useAppStore((s) => s.notifications);
  const recentlyViewed = useAppStore((s) => s.recentlyViewed);
  const focusCompanyId = useAppStore((s) => s.focusCompanyId);
  const setFocusCompanyId = useAppStore((s) => s.setFocusCompanyId);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAll = useAppStore((s) => s.markAllNotificationsRead);
  const timeTimers = useAppStore((s) => s.timeTimers);
  const showTimeTimers = useAppStore((s) => s.showTimeTimers);
  const startTimeTimer = useAppStore((s) => s.startTimeTimer);
  const stopTimeTimer = useAppStore((s) => s.stopTimeTimer);
  const setShowTimeTimers = useAppStore((s) => s.setShowTimeTimers);
  const workOrders = useAppStore((s) => s.workOrders);
  const enabledPacks = useAppStore((s) => s.enabledPacks);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const rolePacks = useAppStore((s) => s.rolePacks);

  const recordId = searchParams.get("id");
  const focusCompany = companies.find((c) => c.id === focusCompanyId) ?? null;
  const focusProject = projects.find((p) => p.companyId === focusCompanyId);

  useEffect(() => {
    if (!user) router.replace("/login");
    else if (!isInternal) router.replace("/portal");
  }, [user, isInternal, router]);

  useEffect(() => {
    if (window.localStorage.getItem("dmc-pmo-nav-collapsed") === "1") setCollapsed(true);
  }, []);

  useEffect(() => {
    if (!timeTimers.length) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timeTimers.length]);

  useEffect(() => {
    setNavOpen(false);
    setMenu(null);
    setFlyout(null);
  }, [pathname]);

  useEffect(() => {
    if (!isDmcInstance(activeInstanceId()) && !customerModuleVisible(pathname, false)) {
      router.replace("/app/home/");
    }
  }, [pathname, router]);

  useEffect(() => {
    const path = pathname.replace(/\/$/, "");
    if (path === "/app/home") {
      if (useAppStore.getState().focusCompanyId) setFocusCompanyId(null);
      return;
    }
    if (path.includes("/companies/view") && recordId) setFocusCompanyId(recordId);
    if (path.includes("/contacts/view") && recordId) {
      const contact = contacts.find((c) => c.id === recordId);
      if (contact) setFocusCompanyId(contact.companyId);
    }
    if (path.includes("/projects/view") && recordId) {
      const project = projects.find((p) => p.id === recordId);
      if (project) setFocusCompanyId(project.companyId);
    }
  }, [pathname, recordId, contacts, projects, setFocusCompanyId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if ((e.key === "?" || (e.shiftKey && e.key === "/")) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement;
        if (target.closest("input, textarea, select, [contenteditable='true']")) return;
        e.preventDefault();
        openHelp("guide");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menu) return;
    function onClick(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest("[data-shell-menu]")) setMenu(null);
    }
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [menu]);

  const myTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.assignee.includes(user?.name.split(" ").slice(-1)[0] ?? "Kim") || t.assignee === "J. Kim" || t.assignee === user?.name)
        .filter((t) => t.status !== "Done")
        .slice(0, 12),
    [tasks, user],
  );

  const sections = useMemo(() => {
    const home = canAccessHref(user?.role, "/app/home", user?.id)
      ? [{ href: "/app/home", label: "Home", type: "Section", words: "home dashboard" }]
      : [];
    const modules = NAV_MODULES.filter(
      (item) =>
        (item.href !== "/app/instances" || isSuperAdminEmail(user?.email)) &&
        canAccessHref(user?.role, item.href, user?.id) &&
        canUsePack(item.pack ?? null, enabledPacks, user?.role, rolePacks) &&
        isModuleEnabled(item.href, enabledPacks, disabledModules) &&
        customerModuleVisible(item.href, isDmcInstance(activeInstanceId())),
    ).map((item) => ({ href: item.href, label: item.label, type: "Section", words: SECTION_WORDS[item.href] ?? "" }));
    return [...home, ...modules];
  }, [disabledModules, enabledPacks, rolePacks, user]);

  const searchHits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const visible = (href: string) =>
      canAccessHref(user?.role, href, user?.id) &&
      canUsePack(packForHref(href), enabledPacks, user?.role, rolePacks) &&
      isModuleEnabled(href, enabledPacks, disabledModules) &&
      customerModuleVisible(href, isDmcInstance(activeInstanceId()));
    const text = (...parts: Array<string | number | undefined | null>) => parts.some((part) => String(part ?? "").toLowerCase().includes(q));
    const records = [
      ...sections.filter((item) => text(item.label, item.words)).map(({ href, label, type }) => ({ href, label, type })),
      ...projects.filter((row) => text(row.name, row.number, row.companyName, row.manager)).map((row) => ({ href: `/app/projects/view/?id=${row.id}`, label: row.name, type: "Project" })),
      ...companies.filter((row) => text(row.name, row.accountManager, row.phone)).map((row) => ({ href: `/app/companies/view/?id=${row.id}`, label: row.name, type: "Company" })),
      ...contacts.filter((row) => text(row.name, row.email, row.companyName, row.title)).map((row) => ({ href: `/app/contacts/view/?id=${row.id}`, label: row.name, type: "Contact" })),
      ...invoices.filter((row) => text(row.number, row.title, row.companyName, row.billToName)).map((row) => ({ href: invoiceViewHref(row.id), label: `${row.number} ${row.title || row.companyName}`, type: "Invoice" })),
      ...retainers.filter((row) => text(row.name, row.companyName)).map((row) => ({ href: `/app/retainers/view/?id=${row.id}`, label: row.name, type: "Retainer" })),
      ...tickets.filter((row) => text(row.subject, row.number, row.companyName)).map((row) => ({ href: `/app/tickets/view/?id=${row.id}`, label: `#${row.number} ${row.subject}`, type: "Ticket" })),
      ...tasks.filter((row) => text(row.name, row.projectName, row.assignee)).map((row) => ({ href: projectTabHref(row.projectId, "Schedule"), label: row.name, type: "Task" })),
      ...milestones.filter((row) => text(row.name, row.assignee)).map((row) => ({ href: projectTabHref(row.projectId, "Schedule"), label: row.name, type: "Milestone" })),
      ...expenses.filter((row) => text(row.title, row.vendor, row.projectName, row.companyName)).map((row) => ({ href: projectTabHref(row.projectId, "Expenses"), label: row.title || row.vendor, type: "Expense" })),
      ...companyAssets.filter((row) => text(row.name, row.note, row.owner)).map((row) => ({ href: `/app/companies/view/?id=${row.companyId}`, label: row.name, type: "Asset" })),
      ...team.filter((row) => text(row.name, row.email, row.title)).map((row) => ({ href: "/app/team", label: row.name, type: "Team" })),
      ...ideas.filter((row) => text(row.name)).map((row) => ({ href: `/app/ideas/view/?id=${row.id}`, label: row.name, type: "Idea" })),
      ...workOrders.filter((row) => text(row.title)).map((row) => ({ href: "/app/work-orders", label: row.title, type: "Work order" })),
    ].filter((hit) => visible(hit.href));
    const seen = new Set<string>();
    return records.filter((hit) => {
      const key = `${hit.type}:${hit.href}:${hit.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 40);
  }, [search, sections, companies, projects, invoices, retainers, tickets, tasks, milestones, expenses, companyAssets, team, contacts, ideas, workOrders, enabledPacks, disabledModules, rolePacks, user]);

  const recentHits = useMemo(
    () =>
      recentlyViewed.map((item) => ({
        href:
          item.type === "project"
            ? `/app/projects/view/?id=${item.id}`
            : item.type === "company"
              ? `/app/companies/view/?id=${item.id}`
              : item.type === "ticket"
                ? `/app/tickets/view/?id=${item.id}`
                : item.type === "portfolio"
                  ? `/app/portfolios/view/?id=${item.id}`
                  : item.type === "contact"
                      ? `/app/contacts/view/?id=${item.id}`
                      : item.type === "idea"
                        ? `/app/ideas/view/?id=${item.id}`
                        : item.type === "objective"
                          ? `/app/strategy/view/?id=${item.id}`
                          : "/app/home",
        label: item.label,
        type: item.type.charAt(0).toUpperCase() + item.type.slice(1),
      })),
    [recentlyViewed],
  );

  if (!user || !isInternal) return null;

  const dmcWorkspace = isDmcInstance(activeInstanceId());
  const showHome = canAccessHref(user.role, "/app/home", user.id);
  const navGroups = NAV_GROUP_ORDER.map((group) => {
    const meta = NAV_GROUPS.find((item) => item.id === group);
    return {
      id: group,
      label: meta?.label ?? group,
      shortLabel: meta?.shortLabel ?? meta?.label ?? group,
      items: NAV_MODULES.filter(
        (item) =>
          (item.href !== "/app/instances" || isSuperAdminEmail(user.email)) &&
          item.group === group &&
          customerModuleVisible(item.href, dmcWorkspace) &&
          canAccessHref(user.role, item.href, user.id) &&
          canUsePack(item.pack ?? null, enabledPacks, user.role, rolePacks) &&
          isModuleEnabled(item.href, enabledPacks, disabledModules),
      ),
    };
  }).filter((group) => group.items.length);
  const settingsMeta = NAV_GROUPS.find((item) => item.id === "settings");
  const settingsGroup = {
    id: "settings" as const,
    label: settingsMeta?.label ?? "Settings",
    shortLabel: settingsMeta?.shortLabel ?? "Settings",
    items: NAV_MODULES.filter(
      (item) =>
        item.group === "settings" &&
        customerModuleVisible(item.href, dmcWorkspace) &&
        canAccessHref(user.role, item.href, user.id) &&
        canUsePack(item.pack ?? null, enabledPacks, user.role, rolePacks) &&
        isModuleEnabled(item.href, enabledPacks, disabledModules),
    ),
  };
  const routePack = packForHref(pathname);
  const routeModule = NAV_MODULES.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const moduleOn = !routeModule || isModuleEnabled(routeModule.href, enabledPacks, disabledModules);
  const workspaceHasPack = (!routePack || hasPack(enabledPacks, routePack)) && moduleOn;
  const customerPlan = pathname.startsWith("/app/promotional-trial") && !isDmcInstance(activeInstanceId());
  const routeAllowed =
    customerPlan ||
    (customerModuleVisible(pathname, dmcWorkspace) &&
      canAccessHref(user.role, pathname, user.id) &&
      canUsePack(routePack, enabledPacks, user.role, rolePacks) &&
      moduleOn);
  const deniedReason = routeAllowed ? undefined : workspaceHasPack ? "role" : "pack";
  const createItems = (
    [
      ["company", "Company"],
      ["contact", "Contact"],
      ["project", "Project"],
      ["ticket", "Ticket"],
      ["milestone", "Milestone"],
      ["idea", "Idea"],
      ["expense", "Expense"],
    ] as const
  ).filter(([kind]) => {
    const href =
      kind === "company"
        ? "/app/companies"
        : kind === "contact"
          ? "/app/contacts"
          : kind === "project" || kind === "milestone"
            ? "/app/projects"
            : kind === "ticket"
              ? "/app/tickets"
              : kind === "idea"
                ? "/app/ideas"
                : "/app/billing";
    return canCreateKind(user.role, kind, user.id) && isModuleEnabled(href, enabledPacks, disabledModules);
  });
  const canCreateAnything = createItems.length > 0;

  const unread = notifications.filter((n) => !n.read).length;

  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v;
      window.localStorage.setItem("dmc-pmo-nav-collapsed", next ? "1" : "0");
      return next;
    });
  }

  function contextDefaults(extra: typeof createDefaults = {}) {
    return {
      companyId: extra.companyId ?? focusCompanyId ?? undefined,
      projectId: extra.projectId ?? focusProject?.id,
      milestoneId: extra.milestoneId,
      taskId: extra.taskId,
      workKind: extra.workKind,
      hours: extra.hours,
    };
  }

  function startShellTimer() {
    const project = focusProject ?? projects[0];
    if (!project) return;
    startTimeTimer({
      projectId: project.id,
      projectName: project.name,
      workKind: "project",
      label: project.name,
    });
    setMenu(null);
  }

  function stopShellTimer(id: string) {
    const timer = stopTimeTimer(id);
    if (!timer) return;
    openCreate("time", {
      projectId: timer.projectId,
      milestoneId: timer.milestoneId,
      taskId: timer.taskId,
      workKind: timer.workKind,
      hours: timerClock(timer.startedAt).hours,
    });
  }

  function openCreate(kind: CreateKind, defaults: typeof createDefaults = {}) {
    setMenu(null);
    setCreateDefaults(contextDefaults(defaults));
    setCreateKind(kind);
  }

  const allNavGroups = [...navGroups, settingsGroup];

  function openFlyout(id: string, el: HTMLElement) {
    window.clearTimeout(flyoutTimer.current);
    const rect = el.getBoundingClientRect();
    const height = 48 + (allNavGroups.find((group) => group.id === id)?.items.length ?? 0) * 38;
    const top = Math.max(12, Math.min(rect.top, window.innerHeight - height - 12));
    setFlyout({ id, top, left: Math.round(rect.right + 8) });
  }

  function closeFlyoutSoon() {
    window.clearTimeout(flyoutTimer.current);
    flyoutTimer.current = window.setTimeout(() => setFlyout(null), 160);
  }

  function renderModuleLink(item: (typeof allNavGroups)[number]["items"][number]) {
    const Icon = NAV_ICONS[item.href] ?? LayoutDashboard;
    const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        className={clsx("nav-link", active && "active")}
        title={item.label}
        onClick={() => setNavOpen(false)}
      >
        <Icon size={17} />
        {!collapsed ? <span>{item.label}</span> : null}
      </Link>
    );
  }

  function renderCategory(group: (typeof allNavGroups)[number]) {
    const Icon = GROUP_ICONS[group.id] ?? Briefcase;
    const hasActive = group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
    const open = flyout?.id === group.id;
    const flyoutProps = {
      onMouseEnter: (event: { currentTarget: HTMLElement }) => openFlyout(group.id, event.currentTarget),
      onMouseLeave: closeFlyoutSoon,
      onFocus: (event: { currentTarget: HTMLElement }) => openFlyout(group.id, event.currentTarget),
      onBlur: closeFlyoutSoon,
      onClick: (event: { currentTarget: HTMLElement }) => {
        if (open) setFlyout(null);
        else openFlyout(group.id, event.currentTarget);
      },
    };
    if (collapsed) {
      return (
        <button
          key={group.id}
          type="button"
          className={clsx("nav-category is-collapsed", hasActive && "is-active", open && "is-open")}
          aria-label={`${open ? "Hide" : "Show"} ${group.label} modules`}
          aria-expanded={open}
          title={group.label}
          {...flyoutProps}
        >
          <Icon size={17} />
        </button>
      );
    }
    return (
      <div
        key={group.id}
        className={clsx("nav-category", hasActive && "is-active", open && "is-open")}
        title={group.shortLabel === group.label ? undefined : group.label}
      >
        <Icon size={17} />
        <span className="nav-category-copy">{group.shortLabel}</span>
        <button
          type="button"
          className="nav-category-arrow"
          aria-label={`${open ? "Hide" : "Show"} ${group.label} modules`}
          aria-expanded={open}
          title={`Show ${group.label}`}
          {...flyoutProps}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    );
  }

  const flyoutGroup = flyout ? allNavGroups.find((group) => group.id === flyout.id) : null;

  return (
    <div className={clsx("app-shell", collapsed && "collapsed", navOpen && "nav-open")}>
      {navOpen ? <button type="button" className="shell-scrim" aria-label="Close navigation" onClick={() => setNavOpen(false)} /> : null}
      <aside className="sidebar">
        <div className="brand">
          <Link href="/app/home" className="brand-word" title="Uhuru PPM" onClick={() => setFocusCompanyId(null)}>
            <UhuruLogo mark />
            {!collapsed ? <span className="brand-name">Uhuru PPM</span> : null}
          </Link>
          <button
            type="button"
            className="brand-collapse"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
        <nav>
          {showHome ? (
            <Link
              href="/app/home"
              className={clsx("nav-link", pathname.replace(/\/$/, "") === "/app/home" && "active")}
              title="Home"
              onClick={() => setFocusCompanyId(null)}
            >
              <LayoutDashboard size={17} />
              {!collapsed ? <span>Home</span> : null}
            </Link>
          ) : null}
          {navGroups.map((group) =>
            group.id === "intelligence" && group.items.length === 1
              ? renderModuleLink(group.items[0])
              : renderCategory(group),
          )}
        </nav>
        <div className="nav-footer space-y-1">
          <HelpTrigger onClick={() => openHelp("guide")} collapsed={collapsed} />
          <button
            type="button"
            className="nav-link w-full"
            title="Feedback"
            aria-label="Feedback"
            onClick={() => setFeedbackOpen(true)}
          >
            <MessageSquare size={18} />
            {!collapsed ? <span>Feedback</span> : null}
          </button>
          {settingsGroup.items.length ? renderCategory(settingsGroup) : null}
          {!collapsed ? (
            <div className="sidebar-credit">
              <UhuruLogo mark />
              <div>
                <strong>Uhuru PPM</strong>
                <span>Powered by Dillon Morgan Consulting</span>
              </div>
            </div>
          ) : null}
        </div>
      </aside>
      {flyoutGroup && flyout ? (
        <div
          className="nav-flyout"
          style={{ top: flyout.top, left: flyout.left }}
          onMouseEnter={() => window.clearTimeout(flyoutTimer.current)}
          onMouseLeave={closeFlyoutSoon}
        >
          <div className="nav-flyout-title">{flyoutGroup.label}</div>
          {flyoutGroup.items.map((item) => {
            const Icon = NAV_ICONS[item.href] ?? LayoutDashboard;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx("nav-link", active && "active")}
                onClick={() => {
                  setFlyout(null);
                  setNavOpen(false);
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="main-col">
        <header className="topbar">
          <div className="topbar-lead">
            <button type="button" className="icon-btn topbar-menu" aria-label="Open navigation" onClick={() => setNavOpen(true)}>
              <Menu size={18} />
            </button>
            <button type="button" className="search text-left text-[var(--color-muted)]" onClick={() => setSearchOpen(true)}>
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search size={15} />
                <span className="truncate">Search projects, activities, invoices...</span>
              </span>
              <kbd className="search-kbd">Ctrl K</kbd>
            </button>
          </div>
          <div className="topbar-actions">
            {showTimeTimers
              ? timeTimers.map((timer) => (
                  <button
                    key={timer.id}
                    type="button"
                    className="btn btn-ghost text-sm topbar-timer"
                    onClick={() => stopShellTimer(timer.id)}
                  >
                    <Clock3 size={16} className="text-[var(--color-danger)]" />
                    {timer.label} {timerClock(timer.startedAt, now).label} Stop and log
                  </button>
                ))
              : null}
            {canCreateAnything ? (
            <div className="relative" data-shell-menu {...hoverMenuProps("create", setMenu, hoverTimer)}>
              <button type="button" className="icon-btn icon-btn-primary" title="Create" aria-label="Create" onClick={() => setMenu((v) => (v === "create" ? null : "create"))}>
                <Plus size={18} />
              </button>
              {menu === "create" ? (
                <div className="menu-popover create-popover fade-in">
                  <div className="text-sm">
                    {createItems.map(([k, label]) => (
                      <button key={k} type="button" className="menu-row" onClick={() => openCreate(k as CreateKind)}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {focusCompany ? <p className="create-hint">New records default to {focusCompany.name}.</p> : null}
                </div>
              ) : null}
            </div>
            ) : null}
            <div className="relative" data-shell-menu {...hoverMenuProps("tasks", setMenu, hoverTimer)}>
              <button
                type="button"
                className="icon-btn topbar-secondary"
                title="Tasks"
                aria-label="Tasks"
                aria-expanded={menu === "tasks"}
                onClick={() => setMenu((v) => (v === "tasks" ? null : "tasks"))}
              >
                <Briefcase size={18} />
              </button>
              {menu === "tasks" ? (
                <div className="menu-popover icon-popover fade-in">
                  <div className="menu-heading">My tasks</div>
                  {myTasks.map((t) => (
                    <div key={t.id} className="icon-popover-item">
                      <div>
                        <div className="font-medium">{t.name}</div>
                        <div className="text-xs text-[var(--color-muted)]">{t.projectName} · due {formatDisplayDate(t.due)}</div>
                      </div>
                      <button type="button" className="btn btn-ghost text-sm" onClick={() => useAppStore.getState().updateTaskStatus(t.id, "Done")}>
                        Done
                      </button>
                    </div>
                  ))}
                  {!myTasks.length ? <p className="menu-empty">No open tasks.</p> : null}
                  {can("create_task") ? (
                    <button type="button" className="menu-row" onClick={() => openCreate("task")}>
                      New task
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            {can("log_time") ? (
            <div className="relative" data-shell-menu {...hoverMenuProps("time", setMenu, hoverTimer)}>
              <button
                type="button"
                className={clsx("icon-btn topbar-secondary", timeTimers.length && "active-soft")}
                title="Time"
                aria-label="Time"
                aria-expanded={menu === "time"}
                onClick={() => setMenu((v) => (v === "time" ? null : "time"))}
              >
                <Clock3 size={18} />
              </button>
              {menu === "time" ? (
                <div className="menu-popover ts-time-popover fade-in">
                  <div className="menu-heading">Time</div>
                  <button type="button" className="menu-row" onClick={startShellTimer}>
                    <Timer size={15} /> Create timer
                  </button>
                  <button type="button" className="menu-row" onClick={() => { setShowTimeTimers(!showTimeTimers); setMenu(null); }}>
                    {showTimeTimers ? <EyeOff size={15} /> : <Eye size={15} />}
                    {showTimeTimers ? "Hide timers" : "Show timers"}
                  </button>
                  <button type="button" className="menu-row" onClick={() => openCreate("time")}>
                    <Plus size={15} /> Log time
                  </button>
                  <div className="menu-heading">Timesheets</div>
                  {(["Overview", "Daily", "Weekly"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className="menu-row"
                      onClick={() => {
                        setMenu(null);
                        router.push(`/app/timesheets/?view=${tab}`);
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            ) : null}
            <button
              type="button"
              className="icon-btn relative"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={notesOpen}
              onClick={() => {
                setMenu(null);
                setNotesOpen((open) => !open);
              }}
            >
              <Bell size={18} />
              {unread ? (
                <span className="notify-dot">
                  {unread}
                </span>
              ) : null}
            </button>
            <div className="relative" data-shell-menu {...hoverMenuProps("help", setMenu, hoverTimer)}>
              <button
                type="button"
                className="icon-btn topbar-secondary"
                title="Help and Support"
                aria-label="Help and Support"
                aria-expanded={menu === "help"}
                onClick={() => setMenu((v) => (v === "help" ? null : "help"))}
              >
                <CircleHelp size={18} />
              </button>
              {menu === "help" ? (
                <div className="menu-popover fade-in">
                  <div className="menu-heading">Help</div>
                  <button type="button" className="menu-row" onClick={() => { setMenu(null); openHelp("guide"); }}>
                    <CircleHelp size={15} /> Help & Support
                  </button>
                  <button type="button" className="menu-row" onClick={() => { setMenu(null); openHelp("chat"); }}>
                    <Sparkles size={15} /> Ask AI
                  </button>
                </div>
              ) : null}
            </div>
            <div className="relative" data-shell-menu {...hoverMenuProps("profile", setMenu, hoverTimer)}>
              <button
                type="button"
                className="profile-btn"
                title="Profile"
                aria-label="Profile"
                aria-expanded={menu === "profile"}
                onClick={() => setMenu((v) => (v === "profile" ? null : "profile"))}
              >
                <Avatar initials={user.initials} name={user.name} size={28} />
                <span className="profile-meta">
                  <span className="profile-name">{user.name.split(" ")[0]}</span>
                  <span className="profile-role">{roleLabel(user.role)}</span>
                </span>
                <ChevronDown size={14} className="profile-caret text-[var(--color-muted)]" />
              </button>
              {menu === "profile" ? (
                <div className="menu-popover profile-popover fade-in">
                  <div className="profile-card">
                    <Avatar initials={user.initials} name={user.name} size={40} />
                    <div>
                      <div className="font-semibold">{user.name}</div>
                      <div className="text-xs text-[var(--color-muted)]">{roleLabel(user.role)}</div>
                      <div className="text-xs text-[var(--color-muted)]">{user.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="menu-row"
                    onClick={() => {
                      setMenu(null);
                      openHelp("guide");
                    }}
                  >
                    <CircleHelp size={15} /> Help & Support
                  </button>
                  <button
                    type="button"
                    className="menu-row"
                    onClick={() => {
                      setMenu(null);
                      setTasksOpen(true);
                    }}
                  >
                    <Briefcase size={15} /> My tasks
                  </button>
                  <button
                    type="button"
                    className="menu-row"
                    onClick={() => {
                      setMenu(null);
                      setScheduleOpen(true);
                    }}
                  >
                    <CalendarDays size={15} /> My schedule
                  </button>
                  <Link href="/app/settings" className="menu-row" onClick={() => setMenu(null)}>
                    <Settings size={15} /> Settings
                  </Link>
                  {can("view_users") ? (
                  <Link href="/app/settings/?section=users" className="menu-row" onClick={() => setMenu(null)}>
                    <Users size={15} /> Users & roles
                  </Link>
                  ) : null}
                  <button
                    type="button"
                    className="menu-row menu-row-danger"
                    onClick={() => {
                      setMenu(null);
                      setSignOutOpen(true);
                    }}
                  >
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <main className="main-pane">
          <WorkspaceBody routeAllowed={routeAllowed} pathname={pathname} deniedReason={deniedReason}>
            {children}
          </WorkspaceBody>
        </main>
      </div>

      <CreateForms
        key={`${createKind}-${createDefaults.hours ?? ""}-${createDefaults.projectId ?? ""}-${createDefaults.milestoneId ?? ""}-${createDefaults.taskId ?? ""}-${createDefaults.companyId ?? ""}`}
        kind={createKind}
        defaults={createDefaults}
        onClose={() => {
          setCreateKind(null);
          setCreateDefaults({});
        }}
      />

      <CommandSearch
        open={searchOpen}
        query={search}
        hits={searchHits}
        sections={sections.map(({ href, label, type }) => ({ href, label, type }))}
        recent={recentHits}
        onQuery={setSearch}
        onClose={() => {
          setSearchOpen(false);
          setSearch("");
        }}
        onOpen={(href) => {
          router.push(href);
          setSearchOpen(false);
          setSearch("");
        }}
      />

      <Modal open={noteOpen} title="Activity note" onClose={() => setNoteOpen(false)}>
        <Field label="Company">
          <TextSelect value={noteCompanyId} onChange={(e) => setNoteCompanyId(e.target.value)}>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </TextSelect>
        </Field>
        <Field label="Note">
          <TextTextarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="What happened?" />
        </Field>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            if (!noteText.trim() || !noteCompanyId) return;
            useAppStore.getState().addActivityNote(noteCompanyId, `${user.name}: ${noteText.trim()}`);
            setNoteOpen(false);
            setNoteText("");
          }}
        >
          Save note
        </button>
      </Modal>

      <ConfirmModal
        open={signOutOpen}
        title="Sign out"
        body="Sign out of Uhuru on this device? Your workspace data stays in this browser."
        confirmLabel="Sign out"
        danger
        onClose={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          logout();
        }}
      />

      <Drawer open={tasksOpen} title="My open tasks" subtitle={`${myTasks.length} assigned to you`} onClose={() => setTasksOpen(false)}>
        <div className="space-y-2">
          {myTasks.map((t) => (
            <div key={t.id} className="panel panel-hover p-3">
              <div className="font-semibold">{t.name}</div>
              <div className="text-xs text-[var(--color-muted)]">{t.projectName} · due {formatDisplayDate(t.due)}</div>
              <button type="button" className="btn btn-ghost mt-2 text-sm" onClick={() => useAppStore.getState().updateTaskStatus(t.id, "Done")}>
                Mark done
              </button>
            </div>
          ))}
          {!myTasks.length ? <p className="text-sm text-[var(--color-muted)]">No open tasks.</p> : null}
          {can("create_task") ? (
          <button type="button" className="btn btn-primary w-full justify-center" onClick={() => { setTasksOpen(false); openCreate("task"); }}>
            New task
          </button>
          ) : null}
        </div>
      </Drawer>

      <Drawer open={scheduleOpen} title="My schedule" onClose={() => setScheduleOpen(false)}>
        <div className="space-y-3">
          {tasks
            .filter((t) => t.status !== "Done")
            .slice(0, 10)
            .map((t) => (
              <div key={t.id} className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
                <div>
                  <div className="font-medium">{t.name}</div>
                  <div className="text-xs text-[var(--color-muted)]">{t.projectName}</div>
                </div>
                <div className="text-xs text-[var(--color-navy)]">{formatDisplayDate(t.due)}</div>
              </div>
            ))}
          <Link href="/app/timesheets" className="btn btn-primary w-full justify-center" onClick={() => setScheduleOpen(false)}>
            Open timesheets
          </Link>
        </div>
      </Drawer>

      <Drawer open={notesOpen} title="Notifications" subtitle={unread ? `${unread} unread` : "You are caught up"} wide onClose={() => setNotesOpen(false)}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm text-[var(--color-muted)]">
            {notifications.length ? `${notifications.length} updates` : "No notifications yet"}
          </span>
          {unread ? (
            <button
              type="button"
              className="text-sm font-semibold text-[var(--color-navy)]"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                markAll();
              }}
            >
              Mark all read
            </button>
          ) : null}
        </div>
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              className={clsx("notify-item", !n.read && "is-unread")}
              onClick={() => {
                markRead(n.id);
                if (n.href) router.push(n.href);
                setNotesOpen(false);
              }}
            >
              <div className="font-semibold">{n.title}</div>
              <div className="text-sm text-[var(--color-muted)]">{n.body}</div>
              <div className="mt-1 text-xs text-[var(--color-muted)]">{formatRecordStamp(n.createdAt)}</div>
            </button>
          ))}
          {!notifications.length ? <p className="text-sm text-[var(--color-muted)]">No notifications yet.</p> : null}
        </div>
      </Drawer>

      <HelpSupport open={helpOpen} onClose={() => setHelpOpen(false)} audience="internal" startTab={helpTab} />
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} page={pathname} />
    </div>
  );
}

function WorkspaceBody({
  children,
  routeAllowed,
  pathname,
  deniedReason,
}: {
  children: ReactNode;
  routeAllowed: boolean;
  pathname: string;
  deniedReason?: "role" | "pack";
}) {
  const [activeId] = useState(() => activeInstanceId());
  const ready = useAppStore((s) => isDmcInstance(activeId) || s.workspaceInstances.some((row) => row.id === activeId));
  if (!ready) {
    return <p className="text-sm text-[var(--color-muted)]">Opening your workspace.</p>;
  }
  return (
    <>
      <InstanceBanner />
      <div className="content">
        {routeAllowed ? (
          children
        ) : customerModuleVisible(pathname, isDmcInstance(activeInstanceId())) ? (
          <AccessDenied moduleName={deniedModuleName(pathname)} reason={deniedReason} />
        ) : null}
      </div>
    </>
  );
}

function InstanceBanner() {
  const { user } = useAuth();
  const stored = useAppStore((s) => s.workspaceInstances.find((row) => row.id === (readActiveInstance()?.id ?? "")) ?? readActiveInstance());
  const updateInstance = useAppStore((s) => s.updateInstance);
  const instance = stored ? settleWorkspacePlan(stored) : null;
  useEffect(() => {
    if (!instance || !stored || instance === stored || isDmcInstance(instance.id)) return;
    updateInstance(instance.id, instance, true);
    rememberActiveInstance(instance);
  }, [instance, stored, updateInstance]);
  if (!instance || isDmcInstance(instance.id)) return null;
  const seats = instance.seats ?? 5;
  const amount = workspacePrice(instance);
  const ends = billingDateLabel(instance.trialEnds);
  const card = cardSummary(instance);
  const admin = user?.role === "admin" || isSuperAdminEmail(user?.email);
  const trialLine =
    instance.status === "Cancelled"
      ? `Trial ended ${ends}. This workspace was not billed`
      : instance.billing === "paid"
        ? `Paid workspace · $${amount}/mo · ${seats} seats${card ? ` · ${card}` : ""}`
        : instance.cancelAtPeriodEnd
          ? `Trial through ${ends} · cancels before billing`
          : instance.billing === "trial"
            ? `Trial through ${ends} · $${amount}/mo starts ${ends}${card ? ` · ${card}` : " · no card on file"}`
            : "Invitation pending";
  return (
    <div className="instance-banner">
      <div className="instance-banner-copy">
        <p className="instance-banner-name">{instance.name}</p>
        <p className="instance-banner-meta">
          {trialLine}
          {instance.billing === "paid" ? "" : ` · ${seats} seats`}
        </p>
      </div>
      <div className="instance-banner-actions">
        <Link href="/app/promotional-trial/" className="btn btn-ghost">
          View plan
        </Link>
        {admin ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              updateInstance(instance.id, {
                seats: seats + 1,
                priceMonthly: monthlyPrice(seats + 1),
                billing: instance.billing === "invited" ? "trial" : instance.billing,
              });
              rememberActiveInstance({
                ...instance,
                seats: seats + 1,
                priceMonthly: monthlyPrice(seats + 1),
              });
            }}
          >
            Add a seat
          </button>
        ) : null}
        {isSuperAdminEmail(user?.email) ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              rememberActiveInstance(null);
              window.sessionStorage.removeItem("dmc-pmo-workspace-owner");
              window.location.assign("/app/home/");
            }}
          >
            Return to {DMC_INSTANCE_NAME}
          </button>
        ) : null}
      </div>
    </div>
  );
}
