"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ActivityList } from "@/components/records/ActivityStream";
import { ProgressLine } from "@/components/ppm/PpmWidgets";
import { PageHeader, TextSelect } from "@/components/ui";
import { activityTime, composeActivityFeed } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { buildHomeSnapshot, homePeriodIncludes, type HomePeriod } from "@/lib/home-snapshot";
import { homeSectionOn } from "@/lib/modules";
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

function projectHint(onTrack: number, atRisk: number, behind: number) {
  const total = onTrack + atRisk + behind;
  if (!total) return "None in this period";
  const parts = [`${onTrack} on track`];
  if (atRisk) parts.push(`${atRisk} at risk`);
  if (behind) parts.push(`${behind} behind`);
  return parts.join(" · ");
}

function statusNote(onTrack: number, atRisk: number, behind: number) {
  const total = onTrack + atRisk + behind;
  if (!total) return "No active projects in this period.";
  const parts = [
    onTrack ? `${onTrack} on track` : "",
    atRisk ? `${atRisk} at risk` : "",
    behind ? `${behind} past due or on hold` : "",
  ].filter(Boolean);
  return `${parts.join(", ")}.`;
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
    const activity = activityFeed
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
    tasks,
    timeEntries,
    risks,
    issues,
    tickets,
    ideas,
    team,
  ]);

  const stats = [
    show("projects")
      ? {
          href: "/app/projects",
          label: "Active projects",
          value: snapshot.activeProjects,
          hint: projectHint(snapshot.onTrack, snapshot.atRisk, snapshot.behind),
        }
      : null,
    show("tickets")
      ? {
          href: "/app/tickets",
          label: "Open tickets",
          value: snapshot.tickets,
          hint: snapshot.tickets ? "Still open" : "None open",
        }
      : null,
    show("ideas")
      ? {
          href: "/app/ideas",
          label: "Ideas",
          value: snapshot.ideas,
          hint: snapshot.ideas ? "Not yet a project" : "None waiting",
        }
      : null,
    show("overdue") && canSeeFinancials
      ? {
          href: "/app/billing",
          label: "Overdue invoices",
          value: snapshot.overdueCount,
          hint: snapshot.overdueCount
            ? money(snapshot.overdueAmount)
            : period === "all"
              ? "None past due"
              : `None due ${periodPhrase(period)}`,
        }
      : null,
  ].filter((row): row is { href: string; label: string; value: number; hint: string } => Boolean(row));
  const cards = stats.map((stat) => ({
    ...stat,
    alert: stat.label === "Overdue invoices" && stat.value > 0,
  }));

  const spendPct = snapshot.budgeted ? Math.round((snapshot.actual / snapshot.budgeted) * 100) : 0;

  return (
    <div className="fade-in">
      <PageHeader
        title={`Welcome back, ${firstName(user?.name)}`}
        subtitle={`Projects, tickets, and billing for ${periodPhrase(period)}.`}
        actions={
          <TextSelect className="home-period" value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} aria-label="Home period">
            <option value="quarter">This quarter</option>
            <option value="month">This month</option>
            <option value="all">All time</option>
          </TextSelect>
        }
      />

      {cards.length ? (
        <div className="home-stats">
          {cards.map((stat) => (
            <Link key={stat.label} href={stat.href} className={stat.alert ? "home-stat home-stat-alert" : "home-stat"}>
              <div className="home-stat-label">{stat.label}</div>
              <div className="home-stat-value">{stat.value}</div>
              <div className="home-stat-hint">{stat.hint}</div>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="home-body">
        {show("activity") ? (
          <section className="panel home-panel">
            <div className="home-panel-head">
              <h2>Recent activity</h2>
              <Link href="/app/audit">View all</Link>
            </div>
            {snapshot.activity.length ? (
              <ActivityList items={snapshot.activity} compact />
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                {period === "all" ? "Nothing posted yet." : `Nothing in ${periodPhrase(period)}.`}
              </p>
            )}
          </section>
        ) : null}

        <div className="home-side">
          {show("progress") ? (
            <section className="panel home-panel">
              <div className="home-panel-head">
                <h2>Project status</h2>
                <Link href="/app/projects">Projects</Link>
              </div>
              <ul className="home-status">
                {(
                  [
                    ["On track", snapshot.onTrack, "is-track"],
                    ["At risk", snapshot.atRisk, "is-risk"],
                    ["Behind", snapshot.behind, "is-behind"],
                  ] as const
                ).map(([label, count, tone]) => {
                  const total = snapshot.onTrack + snapshot.atRisk + snapshot.behind;
                  const width = total ? Math.round((count / total) * 100) : 0;
                  return (
                    <li key={label}>
                      <span>{label}</span>
                      <span className="home-status-track" aria-hidden="true">
                        <i className={tone} style={{ width: `${width}%` }} />
                      </span>
                      <span>{count}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="home-status-note">{statusNote(snapshot.onTrack, snapshot.atRisk, snapshot.behind)}</p>
            </section>
          ) : null}

          {show("milestones") ? (
            <section className="panel home-panel">
              <div className="home-panel-head">
                <h2>{snapshot.milestoneMode === "overdue" ? "Overdue milestones" : "Upcoming milestones"}</h2>
                <Link href="/app/projects">Projects</Link>
              </div>
              {snapshot.upcoming.length ? (
                <ul className="home-milestones">
                  {snapshot.upcoming.map((row) => {
                    const project = projects.find((item) => item.id === row.projectId);
                    return (
                      <li key={row.id}>
                        <Link href={project ? `/app/projects/view/?id=${project.id}` : "/app/projects"}>
                          <span className="home-milestone-name">{row.name}</span>
                          <span className="home-milestone-meta">
                            {project?.name ?? "Project"} · {formatDisplayDate(row.due)} · {dueIn(row.due, today)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-[var(--color-muted)]">
                  {period === "all" ? "No open milestones." : `No milestones due ${periodPhrase(period)}.`}
                </p>
              )}
            </section>
          ) : null}

          {show("financials") && canSeeFinancials ? (
            <section className="panel home-panel">
              <div className="home-panel-head">
                <h2>Money</h2>
                <Link href="/app/billing">Billing</Link>
              </div>
              <p className="home-panel-note">Invoices and cost follow {periodPhrase(period)}.</p>
              <ul className="home-lines">
                <li>
                  <span>Budgeted</span>
                  <span>{money(snapshot.budgeted)}</span>
                </li>
                <li>
                  <span>Invoiced</span>
                  <span>{money(snapshot.invoiced)}</span>
                </li>
                <li>
                  <span>Spent</span>
                  <span>{money(snapshot.actual)}</span>
                </li>
                <li>
                  <span>Left</span>
                  <span>{money(snapshot.variance)}</span>
                </li>
              </ul>
              <ProgressLine value={spendPct} label={snapshot.budgeted ? `${spendPct}% spent` : "No budget"} />
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
