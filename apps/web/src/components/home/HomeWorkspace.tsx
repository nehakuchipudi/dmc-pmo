"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { ActivityList } from "@/components/records/ActivityStream";
import { MetricCard, MetricGrid, ProgressLine } from "@/components/ppm/PpmWidgets";
import { PageHeader, TextSelect } from "@/components/ui";
import { activityTime, composeActivityFeed } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { buildHomeSnapshot, type HomePeriod } from "@/lib/home-snapshot";
import { homeSectionOn, isModuleEnabled } from "@/lib/modules";
import { formatDisplayDate, money } from "@/lib/seed";
import { useAppStore } from "@/lib/store";
import { todayIso } from "@/lib/timesheet";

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

function hoursLabel(hours: number) {
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h logged`;
}

function homeSubtitle(packs: string[]) {
  const bits = [];
  if (packs.includes("project_delivery") || packs.includes("project_management")) bits.push("projects");
  if (packs.includes("service_operations")) bits.push("operations");
  if (packs.includes("project_delivery")) bits.push("team");
  if (!bits.length) return "Turn on capabilities in Settings to populate this view.";
  return `Here is what is happening across your ${bits.join(", ")}.`;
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
  const tasks = useAppStore((s) => s.tasks);
  const timeEntries = useAppStore((s) => s.timeEntries);
  const tickets = useAppStore((s) => s.tickets);
  const ideas = useAppStore((s) => s.ideas);
  const team = useAppStore((s) => s.team);
  const show = (section: Parameters<typeof homeSectionOn>[0]) => homeSectionOn(section, enabledPacks, disabledModules);

  const today = todayIso();
  const snapshot = useMemo(() => {
    const activityFeed = composeActivityFeed({
      activities,
      projects,
      tasks,
      timeEntries,
      milestones,
      invoices,
    });
    const dated = activityFeed.filter((item) => activityTime(item) > 0);
    const activity = (dated.length ? dated : activityFeed).slice(0, 4);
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
    tasks,
    timeEntries,
    risks,
    issues,
    tickets,
    ideas,
    team,
  ]);

  const kpis = [
    show("projects") ? (
      <MetricCard
        key="projects"
        label="Active projects"
        value={snapshot.activeProjects}
        hint={`${snapshot.onTrack} on track · ${snapshot.atRisk} at risk`}
        tone={snapshot.atRisk ? "warn" : "good"}
      />
    ) : null,
    show("work_orders") ? (
      <MetricCard
        key="work"
        label="Open work orders"
        value={snapshot.fieldOpen}
        hint={`${snapshot.approval} waiting on approval`}
        tone={snapshot.approval ? "warn" : snapshot.fieldOpen ? "good" : "warn"}
      />
    ) : null,
    show("utilization") || show("work_orders") ? (
      <MetricCard
        key="util"
        label="Team utilization"
        value={`${snapshot.util}%`}
        hint={
          snapshot.utilBasis === "logged"
            ? hoursLabel(snapshot.loggedHours)
            : snapshot.overloaded.length
              ? `${snapshot.overloaded.length} over capacity`
              : snapshot.utilBasis === "allocated"
                ? `${snapshot.crew} people on the roster`
                : "No time logged yet"
        }
        tone={snapshot.overloaded.length ? "bad" : snapshot.util >= 70 ? "good" : "warn"}
      />
    ) : null,
    show("billing") && canSeeFinancials ? (
      <MetricCard
        key="bill"
        label="Outstanding billing"
        value={money(snapshot.outstanding)}
        hint={snapshot.overdueCount ? `${money(snapshot.overdueAmount)} overdue` : "Open balance"}
        tone={snapshot.overdueCount ? "bad" : snapshot.outstanding ? "warn" : "good"}
      />
    ) : null,
  ].filter(Boolean);

  const extras = [
    show("tickets") ? (
      <MetricCard key="tickets" label="Open tickets" value={snapshot.tickets} hint="Support still in flight" tone={snapshot.tickets ? "warn" : "good"} />
    ) : null,
    show("ideas") ? (
      <MetricCard key="ideas" label="Ideas in play" value={snapshot.ideas} hint="Submitted, in progress, or approved" />
    ) : null,
    show("approvals") ? (
      <MetricCard
        key="approvals"
        label="Pending approvals"
        value={snapshot.approval}
        hint="Field jobs waiting on a reviewer"
        tone={snapshot.approval ? "warn" : "good"}
      />
    ) : null,
    show("risks") ? (
      <MetricCard key="risks" label="High risks" value={snapshot.risks} hint={`${snapshot.issues} open issues`} tone={snapshot.risks ? "bad" : "good"} />
    ) : null,
    show("overdue") && canSeeFinancials ? (
      <MetricCard
        key="overdue"
        label="Overdue invoices"
        value={snapshot.overdueCount}
        hint={snapshot.overdueCount ? money(snapshot.overdueAmount) : "None past due"}
        tone={snapshot.overdueCount ? "bad" : "good"}
      />
    ) : null,
  ].filter(Boolean);

  return (
    <div className="fade-in">
      <PageHeader
        title={`Welcome back, ${firstName(user?.name)}`}
        subtitle={homeSubtitle(enabledPacks)}
        actions={
          <TextSelect value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} aria-label="Home period">
            <option value="quarter">This quarter</option>
            <option value="month">This month</option>
            <option value="all">All time</option>
          </TextSelect>
        }
      />
      {kpis.length ? <MetricGrid className="metric-grid-fit">{kpis}</MetricGrid> : null}
      {extras.length ? <MetricGrid className="metric-grid-fit">{extras}</MetricGrid> : null}

      {(show("progress") || show("journey") || show("capacity") || show("work_orders")) && (
        <div className="split-3">
          {show("progress") ? (
            <div className="panel p-5">
              <h2 className="section-title">Project progress</h2>
              <div className="flex items-center gap-4">
                <div className="progress-ring" style={{ "--pct": snapshot.progress } as CSSProperties}>
                  <span className="progress-ring-value">{snapshot.progress}%</span>
                </div>
                <div className="min-w-0 flex-1 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>On track</span>
                    <span>{snapshot.onTrack}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>At risk</span>
                    <span>{snapshot.atRisk}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Behind</span>
                    <span>{snapshot.behind}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          {show("journey") ? (
            <div className="panel p-5">
              <h2 className="section-title">Work journey</h2>
              <p className="mb-3 text-sm text-[var(--color-muted)]">Service operations from quote to invoice</p>
              <div className="journey-steps">
                {[
                  isModuleEnabled("/app/quotes", enabledPacks, disabledModules) ? ["Quotes", snapshot.quotes] : null,
                  ["Scheduled", snapshot.scheduled],
                  ["In progress", snapshot.inProgress],
                  ["Approval", snapshot.approval],
                  isModuleEnabled("/app/billing", enabledPacks, disabledModules) ? ["Invoicing", snapshot.invoicing] : null,
                ]
                  .filter((row): row is [string, number] => Boolean(row))
                  .map(([label, value]) => (
                    <div key={label} className="journey-step">
                      <div className="journey-step-value">{value}</div>
                      <div className="journey-step-label">{label}</div>
                    </div>
                  ))}
              </div>
            </div>
          ) : null}
          {show("capacity") || show("work_orders") ? (
            <div className="panel p-5">
              <h2 className="section-title">Resource capacity</h2>
              <p className="mb-3 text-sm text-[var(--color-muted)]">
                {snapshot.util}% {snapshot.utilBasis === "logged" ? `from hours logged ${periodPhrase(period)}` : snapshot.utilBasis === "allocated" ? "from project allocations" : "until time is logged"}
              </p>
              <ProgressLine value={snapshot.util} label={`${snapshot.util}%`} />
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Allocated</span>
                  <span>{snapshot.allocated}</span>
                </div>
                <div className="flex justify-between">
                  <span>Available</span>
                  <span>{snapshot.available}</span>
                </div>
                <div className="flex justify-between">
                  <span>Over capacity</span>
                  <span>{snapshot.overloaded.length}</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {(show("financials") || show("activity") || show("milestones")) && (
        <div className="mt-4 split-3">
          {show("financials") && canSeeFinancials ? (
            <div className="panel p-5">
              <h2 className="section-title">Financial overview</h2>
              <p className="mb-3 text-sm text-[var(--color-muted)]">Open project budgets. Invoices and delivery cost follow {periodPhrase(period)}.</p>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Budgeted</span>
                  <span className="font-semibold">{money(snapshot.budgeted)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Invoiced</span>
                  <span className="font-semibold">{money(snapshot.invoiced)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Actual</span>
                  <span className="font-semibold">{money(snapshot.actual)}</span>
                </div>
                <ProgressLine
                  value={snapshot.budgeted ? (snapshot.actual / snapshot.budgeted) * 100 : 0}
                  label={snapshot.budgeted ? `${Math.round((snapshot.actual / snapshot.budgeted) * 100)}% of budget` : "No budget"}
                />
                <div className="flex justify-between">
                  <span>Variance</span>
                  <span className="font-semibold">
                    {money(snapshot.variance)}
                    {snapshot.budgeted ? ` · ${Math.round((snapshot.variance / snapshot.budgeted) * 100)}%` : ""}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
          {show("activity") ? (
            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="section-title" style={{ margin: 0 }}>
                  Recent activity
                </h2>
                <Link href="/app/audit" className="text-sm text-[var(--color-navy)]">
                  View all
                </Link>
              </div>
              {snapshot.activity.length ? <ActivityList items={snapshot.activity} compact /> : <p className="text-sm text-[var(--color-muted)]">Nothing posted yet.</p>}
            </div>
          ) : null}
          {show("milestones") ? (
            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="section-title" style={{ margin: 0 }}>
                  {snapshot.milestoneMode === "overdue" ? "Overdue milestones" : "Upcoming milestones"}
                </h2>
                <Link href="/app/projects" className="text-sm text-[var(--color-navy)]">
                  View all
                </Link>
              </div>
              {snapshot.upcoming.length ? (
                <div className="space-y-3">
                  {snapshot.upcoming.map((row) => {
                    const project = projects.find((p) => p.id === row.projectId);
                    return (
                      <Link key={row.id} href={project ? `/app/projects/view/?id=${project.id}` : "/app/projects"} className="insight-card block">
                        <div className="flex items-center justify-between gap-3">
                          <div className="font-semibold">{row.name}</div>
                          <span className="text-sm text-[var(--color-muted)]">{dueIn(row.due, today)}</span>
                        </div>
                        <div className="mt-1 text-sm text-[var(--color-muted)]">
                          {project?.name ?? "Project"} · {formatDisplayDate(row.due)}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--color-muted)]">No open milestones yet.</p>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
