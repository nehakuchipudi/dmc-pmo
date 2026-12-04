"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  FileText,
  Flag,
  FolderKanban,
  Layers,
  Lightbulb,
  Ticket,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { TextSelect } from "@/components/ui";
import { ACTIVITY_TYPES, activityTime, homeActivityItems } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { buildHomeSnapshot, homePeriodIncludes, type HomePeriod } from "@/lib/home-snapshot";
import { homeSectionOn } from "@/lib/modules";
import { formatDisplayDate, money } from "@/lib/seed";
import { useAppStore } from "@/lib/store";
import { todayIso } from "@/lib/timesheet";
import type { ActivityItem, ActivityType, Invoice, ProjectStatus } from "@/lib/types";
import { isSampleRecord } from "@/lib/workspace-sample";

function firstName(name?: string) {
  return name?.trim().split(/\s+/)[0] || "there";
}

function dueIn(date: string, today: string) {
  const days = Math.round((new Date(`${date}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86400000);
  if (Number.isNaN(days) || days < 0) return "Overdue";
  if (days === 0) return "Due today";
  if (days === 1) return "In 1 day";
  if (days < 7) return `In ${days} days`;
  if (days < 14) return "In 1 week";
  return `In ${Math.round(days / 7)} weeks`;
}

function periodPhrase(period: HomePeriod) {
  if (period === "month") return "this month";
  if (period === "all") return "all time";
  return "this quarter";
}

type StatusCount = { status: ProjectStatus; count: number };

const STATUS_TONE: Record<ProjectStatus, string> = {
  Draft: "is-draft",
  Planning: "is-risk",
  Active: "is-track",
  "On Hold": "is-behind",
  "At Risk": "is-watch",
  Completed: "is-track",
  Cancelled: "is-draft",
};

const STATUS_COLOR: Record<ProjectStatus, string> = {
  Draft: "#94a3b8",
  Planning: "var(--color-warning)",
  Active: "var(--color-success)",
  "On Hold": "var(--color-danger)",
  "At Risk": "#c2410c",
  Completed: "var(--color-success)",
  Cancelled: "#94a3b8",
};

function statusLabel(status: ProjectStatus, sentence: boolean) {
  if (sentence && status === "Planning") return "in planning";
  if (sentence && status === "Draft") return "in draft";
  return status.toLowerCase();
}

function projectHint(rows: StatusCount[]) {
  if (!rows.length) return "None open";
  return rows.map((row) => `${row.count} ${statusLabel(row.status, false)}`).join(" · ");
}

function statusNote(rows: StatusCount[], progress: number, pastDue: number) {
  if (!rows.length) return "No open projects.";
  const parts = rows.map((row) => `${row.count} ${statusLabel(row.status, true)}`);
  const extra = [
    progress > 0 ? `Average progress ${progress}%.` : "",
    pastDue ? `${pastDue} past due.` : "",
  ].filter(Boolean);
  return `${parts.join(", ")}.${extra.length ? ` ${extra.join(" ")}` : ""}`;
}

function activityBadge(item: ActivityItem) {
  const blob = `${item.action ?? ""} ${item.text ?? ""}`.toLowerCase();
  if (blob.includes("sent")) return { label: "Sent", tone: "pill-success" };
  if (blob.includes("completed") || blob.includes("approved")) return { label: "Completed", tone: "pill-success" };
  if (blob.includes("updated") || blob.includes("changed")) return { label: "Updated", tone: "pill-info" };
  const known = ACTIVITY_TYPES.find((row) => row.id === item.type);
  return { label: known?.label ?? "Update", tone: "pill-neutral" };
}

function activityIcon(type?: ActivityType): { icon: LucideIcon; tone: string } {
  if (type === "milestone" || type === "approval") return { icon: CheckCircle2, tone: "is-success" };
  if (type === "budget") return { icon: Wallet, tone: "is-warning" };
  if (type === "project" || type === "task") return { icon: Users, tone: "" };
  return { icon: FileText, tone: "" };
}

function activityWhen(item: ActivityItem) {
  const raw = item.at || item.when;
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return formatDisplayDate(raw.slice(0, 10));
  return item.when;
}

function invoiceAmount(item: ActivityItem, invoices: Invoice[]) {
  if (!item.entityId) return 0;
  const blob = `${item.entityType ?? ""} ${item.text ?? ""}`.toLowerCase();
  if (!blob.includes("invoice")) return 0;
  return invoices.find((row) => row.id === item.entityId)?.amount ?? 0;
}

function invoiceTrend(invoices: Invoice[], period: HomePeriod, today: string) {
  const buckets = new Map<string, number>();
  for (const invoice of invoices) {
    if (isSampleRecord(invoice.id) || isSampleRecord(invoice.projectId)) continue;
    if (invoice.status === "Draft") continue;
    const date = invoice.raised || invoice.due;
    if (!date) continue;
    const ms = new Date(`${date.slice(0, 10)}T12:00:00`).getTime();
    if (!homePeriodIncludes(ms, period, today)) continue;
    const key = date.slice(0, 7);
    buckets.set(key, (buckets.get(key) ?? 0) + invoice.amount);
  }
  return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([, value]) => value);
}

function Donut({ parts }: { parts: { value: number; color: string }[] }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cursor = 0;
  return (
    <svg viewBox="0 0 100 100" className="home-donut" role="img" aria-label={`${total} open projects`}>
      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e7eef5" strokeWidth="12" />
      {parts.map((part) => {
        if (!total || !part.value) return null;
        const length = (part.value / total) * circumference;
        const node = (
          <circle
            key={part.color}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={part.color}
            strokeWidth="12"
            strokeDasharray={`${length} ${circumference - length}`}
            strokeDashoffset={-cursor}
            transform="rotate(-90 50 50)"
          />
        );
        cursor += length;
        return node;
      })}
      <text x="50" y="48" textAnchor="middle" className="home-donut-value">
        {total}
      </text>
      <text x="50" y="62" textAnchor="middle" className="home-donut-label">
        Projects
      </text>
    </svg>
  );
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const width = 220;
  const height = 78;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const coords = points.map((value, index) => {
    const x = (index / (points.length - 1)) * (width - 8) + 4;
    const y = height - 10 - ((value - min) / span) * (height - 18);
    return [x, y] as const;
  });
  const line = coords.map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(1)},${point[1].toFixed(1)}`).join(" ");
  const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${height} L${coords[0][0].toFixed(1)},${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="home-spark" role="img" aria-label="Invoice trend">
      <path d={area} fill="rgba(61, 143, 212, 0.18)" />
      <path d={line} fill="none" stroke="#3d8fd4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function HeroArt() {
  return (
    <svg className="home-hero-art" viewBox="0 0 320 150" aria-hidden="true">
      <path d="M0 92 C40 78, 70 108, 120 96 S190 70, 240 92 300 110, 320 88 V150 H0 Z" fill="#e7f2fb" />
      <path d="M0 112 C50 98, 90 124, 150 112 S230 96, 320 118 V150 H0 Z" fill="#d7e8f6" />
      <g fill="#d5e6f4" stroke="#c5d8ea" strokeWidth="1">
        <rect x="168" y="38" width="36" height="78" rx="3" />
        <rect x="210" y="18" width="48" height="98" rx="3" />
        <rect x="264" y="48" width="32" height="68" rx="3" />
      </g>
      <g fill="#f7fbfe">
        <rect x="176" y="48" width="8" height="6" />
        <rect x="188" y="48" width="8" height="6" />
        <rect x="176" y="60" width="8" height="6" />
        <rect x="188" y="60" width="8" height="6" />
        <rect x="176" y="72" width="8" height="6" />
        <rect x="188" y="72" width="8" height="6" />
        <rect x="220" y="30" width="8" height="6" />
        <rect x="232" y="30" width="8" height="6" />
        <rect x="244" y="30" width="8" height="6" />
        <rect x="220" y="42" width="8" height="6" />
        <rect x="232" y="42" width="8" height="6" />
        <rect x="244" y="42" width="8" height="6" />
        <rect x="220" y="54" width="8" height="6" />
        <rect x="232" y="54" width="8" height="6" />
        <rect x="244" y="54" width="8" height="6" />
        <rect x="220" y="66" width="8" height="6" />
        <rect x="232" y="66" width="8" height="6" />
        <rect x="244" y="66" width="8" height="6" />
        <rect x="272" y="58" width="7" height="5" />
        <rect x="282" y="58" width="7" height="5" />
        <rect x="272" y="68" width="7" height="5" />
        <rect x="282" y="68" width="7" height="5" />
        <rect x="272" y="78" width="7" height="5" />
        <rect x="282" y="78" width="7" height="5" />
      </g>
    </svg>
  );
}

export function HomeWorkspace() {
  return <WorkspaceHome />;
}

function WorkspaceHome() {
  const { user, canSeeFinancials } = useAuth();
  const [period, setPeriod] = useState<HomePeriod>("quarter");
  const enabledPacks = useAppStore((s) => s.enabledPacks);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const projects = useAppStore((s) => s.projects);
  const risks = useAppStore((s) => s.risks);
  const issues = useAppStore((s) => s.issues);
  const allocations = useAppStore((s) => s.allocations);
  const invoices = useAppStore((s) => s.invoices);
  const expenses = useAppStore((s) => s.expenses);
  const workOrders = useAppStore((s) => s.workOrders);
  const opportunities = useAppStore((s) => s.opportunities);
  const milestones = useAppStore((s) => s.milestones);
  const activities = useAppStore((s) => s.activities);
  const timeEntries = useAppStore((s) => s.timeEntries);
  const tickets = useAppStore((s) => s.tickets);
  const ideas = useAppStore((s) => s.ideas);
  const team = useAppStore((s) => s.team);
  const show = (section: Parameters<typeof homeSectionOn>[0]) => homeSectionOn(section, enabledPacks, disabledModules);

  const today = todayIso();
  const snapshot = useMemo(() => {
    const activity = homeActivityItems(activities)
      .filter((item) => homePeriodIncludes(activityTime(item), period, today))
      .slice(0, 5);
    return {
      ...buildHomeSnapshot({
        today,
        period,
        projects,
        milestones,
        allocations,
        invoices,
        expenses,
        timeEntries,
        team,
        workOrders,
        opportunities,
        risks,
        issues,
        tickets,
        ideas,
      }),
      activity,
    };
  }, [
    today,
    period,
    projects,
    allocations,
    invoices,
    expenses,
    workOrders,
    opportunities,
    milestones,
    activities,
    timeEntries,
    risks,
    issues,
    tickets,
    ideas,
    team,
  ]);
  const trend = useMemo(() => invoiceTrend(invoices, period, today), [invoices, period, today]);

  const stats = [
    show("projects")
      ? {
          href: "/app/projects",
          label: "Active projects",
          value: snapshot.activeProjects,
          hint: projectHint(snapshot.statuses),
          tone: "is-projects",
          icon: FolderKanban,
        }
      : null,
    show("tickets")
      ? {
          href: "/app/tickets",
          label: "Open tickets",
          value: snapshot.tickets,
          hint: snapshot.tickets ? "Still open" : "None open",
          tone: "is-tickets",
          icon: Ticket,
        }
      : null,
    show("ideas")
      ? {
          href: "/app/ideas",
          label: "Ideas",
          value: snapshot.ideas,
          hint: snapshot.ideas ? "Not yet a project" : "None waiting",
          tone: "is-ideas",
          icon: Lightbulb,
        }
      : null,
    show("overdue") && canSeeFinancials
      ? {
          href: "/app/billing",
          label: "Overdue invoices",
          value: snapshot.overdueCount,
          hint: snapshot.overdueCount ? money(snapshot.overdueAmount) : "None past due",
          tone: "is-overdue",
          icon: AlertTriangle,
        }
      : null,
  ].filter((row): row is { href: string; label: string; value: number; hint: string; tone: string; icon: LucideIcon } => Boolean(row));

  const totalOpen = snapshot.statuses.reduce((sum, row) => sum + row.count, 0);
  const spendLabel = snapshot.spendBasis === "earned" ? "Earned" : "Spent";
  const budgetShare = snapshot.budgeted ? Math.min(100, Math.round((snapshot.actual / snapshot.budgeted) * 100)) : 0;

  return (
    <div className="fade-in">
      <section className="home-hero">
        <HeroArt />
        <div className="home-hero-top">
          <div>
            <p className="home-kicker">Dashboard</p>
            <h1>Welcome back, {firstName(user?.name)}</h1>
            <p>
              Open projects, tickets, and overdue invoices stay current. Activity and new invoices follow {periodPhrase(period)}.
            </p>
          </div>
          <label className="home-period-btn">
            <Calendar size={16} />
            <TextSelect value={period} onChange={(event) => setPeriod(event.target.value as HomePeriod)} aria-label="Home period">
              <option value="quarter">This quarter</option>
              <option value="month">This month</option>
              <option value="all">All time</option>
            </TextSelect>
          </label>
        </div>
      </section>

      {stats.length ? (
        <div className="home-stats">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href} className={`home-stat ${stat.tone}`}>
                <span className="home-stat-icon">
                  <Icon size={18} />
                </span>
                <span className="home-stat-label">{stat.label}</span>
                <span className="home-stat-value">{stat.value}</span>
                <span className="home-stat-hint">{stat.hint}</span>
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="home-grid">
        {show("progress") ? (
          <section className="panel home-panel">
            <div className="home-panel-head">
              <h2 className="home-panel-title">
                <Layers size={16} />
                Project status
              </h2>
              <Link href="/app/projects">
                View projects <ChevronRight size={14} />
              </Link>
            </div>
            <div className="home-status-card">
              <Donut
                parts={snapshot.statuses.map((row) => ({ value: row.count, color: STATUS_COLOR[row.status] }))}
              />
              <ul className="home-status">
                {snapshot.statuses.map((row) => {
                  const width = totalOpen ? Math.round((row.count / totalOpen) * 100) : 0;
                  const tone = STATUS_TONE[row.status];
                  return (
                    <li key={row.status}>
                      <span className={`home-legend ${tone}`} />
                      <span>{row.status}</span>
                      <span className="home-status-track" aria-hidden="true">
                        <i className={tone} style={{ width: row.count ? `max(${width}%, 8px)` : "0%" }} />
                      </span>
                      <span>{row.count}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <p className="home-status-note">{statusNote(snapshot.statuses, snapshot.progress, snapshot.pastDue)}</p>
          </section>
        ) : null}

        {show("activity") ? (
          <section className="panel home-panel">
            <div className="home-panel-head">
              <h2 className="home-panel-title">
                <Activity size={16} />
                Recent activity
              </h2>
              <Link href="/app/audit">
                View all <ChevronRight size={14} />
              </Link>
            </div>
            {snapshot.activity.length ? (
              <ul className="home-activity">
                {snapshot.activity.map((item) => {
                  const badge = activityBadge(item);
                  const visual = activityIcon(item.type);
                  const Icon = visual.icon;
                  const amount = invoiceAmount(item, invoices);
                  const title = (item.text || `${item.actor ?? ""} ${item.action ?? ""}`).replace(/\.$/, "");
                  return (
                    <li key={item.id}>
                      <Link href={item.href || "/app/audit"}>
                        <span className={`home-activity-icon ${visual.tone}`}>
                          <Icon size={16} />
                        </span>
                        <span>
                          <span className="home-activity-title">{title}</span>
                          <span className="home-activity-meta">
                            {activityWhen(item)}
                            {amount ? ` · ${money(amount)}` : ""}
                          </span>
                        </span>
                        <span className={`pill ${badge.tone}`}>{badge.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                {period === "all" ? "Nothing posted yet." : `Nothing in ${periodPhrase(period)}.`}
              </p>
            )}
          </section>
        ) : null}

        {show("milestones") ? (
          <section className="panel home-panel">
            <div className="home-panel-head">
              <h2 className="home-panel-title">
                <Flag size={16} />
                {snapshot.milestoneMode === "overdue" ? "Overdue milestones" : "Upcoming milestones"}
                {snapshot.milestoneTotal ? <span className="home-count">{snapshot.milestoneTotal}</span> : null}
              </h2>
              <Link href="/app/projects">
                View all <ChevronRight size={14} />
              </Link>
            </div>
            {snapshot.upcoming.length ? (
              <ul className="home-milestones">
                {snapshot.upcoming.map((row) => {
                  const project = projects.find((item) => item.id === row.projectId);
                  const overdue = row.due < today;
                  return (
                    <li key={row.id} className={overdue ? "is-overdue" : ""}>
                      <Link href={project ? `/app/projects/view/?id=${project.id}` : "/app/projects"}>
                        <Flag size={14} />
                        <span>
                          <span className="home-milestone-name">{row.name}</span>
                          <span className="home-milestone-meta">
                            {project?.name ?? "Project"} · {formatDisplayDate(row.due)}
                            {overdue ? "" : ` · ${dueIn(row.due, today)}`}
                          </span>
                        </span>
                        <span className={overdue ? "pill pill-danger" : "pill pill-info"}>{row.status}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                {snapshot.milestoneMode === "overdue"
                  ? "No overdue milestones."
                  : period === "all"
                    ? "No open milestones."
                    : `No milestones due ${periodPhrase(period)}.`}
              </p>
            )}
          </section>
        ) : null}

        {show("financials") && canSeeFinancials ? (
          <section className="panel home-panel">
            <div className="home-panel-head">
              <h2 className="home-panel-title">
                <Wallet size={16} />
                Money
              </h2>
              <Link href="/app/billing">Billing</Link>
            </div>
            <p className="home-panel-note">
              {snapshot.spendBasis === "earned"
                ? `Budget and earned are the totals on open projects. Invoices follow ${periodPhrase(period)}.`
                : `Budget is the open-project total. Invoices and cost follow ${periodPhrase(period)}.`}
            </p>
            <div className="home-money">
              <div>
                <div className="home-money-figures">
                  <div>
                    <span>Budgeted</span>
                    <strong>{money(snapshot.budgeted)}</strong>
                  </div>
                  <div>
                    <span>{spendLabel}</span>
                    <strong>{money(snapshot.actual)}</strong>
                  </div>
                </div>
                {snapshot.budgeted ? (
                  <div className="home-money-track" role="img" aria-label={`${spendLabel} is ${budgetShare}% of budget`}>
                    <i style={{ width: `${budgetShare}%` }} />
                  </div>
                ) : null}
                <p className="home-money-extra">Invoiced {money(snapshot.invoiced)}</p>
              </div>
              {trend.length > 1 ? <Sparkline points={trend} /> : <p className="home-money-extra">No invoice trend in this period.</p>}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
