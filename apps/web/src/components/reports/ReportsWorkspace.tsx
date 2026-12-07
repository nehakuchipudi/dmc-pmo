"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  FolderKanban,
  Layers,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { RowMenu } from "@/components/RowMenu";
import { Field, Modal, PageHeader, Tabs, TextInput, TextSelect } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { exportCsv } from "@/lib/pdf";
import { hiddenMoney } from "@/lib/rbac";
import {
  BUILT_IN_REPORTS,
  REPORT_CATEGORIES,
  buildReportsSnapshot,
  formatReportRange,
  periodDelta,
  previousRange,
  reportExportRows,
  portfolioBucket,
  reportIsDue,
  reportRangePresets,
  type MilestoneBucket,
  type PortfolioBucket,
  type ReportsSnapshot,
} from "@/lib/reports-analytics";
import { projectWorkspaceHref } from "@/lib/project-tabs";
import { money } from "@/lib/seed";
import { useAppStore } from "@/lib/store";
import { todayIso } from "@/lib/timesheet";
import type { Project, ReportCategory, ReportSchedule, ReportSource } from "@/lib/types";

const PORTFOLIO_COLOR: Record<string, string> = {
  "On Track": "#2f78b0",
  "On Hold": "#fcb088",
  Completed: "#3cb56e",
  "Not Started": "#f8d088",
  Overdue: "#e83830",
  Other: "#8ea0b3",
};
const MILESTONE_COLOR: Record<string, string> = {
  Completed: "#2f78b0",
  "In Progress": "#f0a04b",
  "At Risk": "#f8c878",
  Overdue: "#e83830",
  "Not Started": "#b7c3d0",
};
const SCHEDULES: ReportSchedule[] = ["None", "Daily", "Weekly", "Monthly"];
const SOURCES: { id: ReportSource; label: string }[] = [
  { id: "projects", label: "Projects" },
  { id: "milestones", label: "Milestones" },
  { id: "resources", label: "Resources" },
  { id: "time", label: "Time" },
  { id: "invoices", label: "Invoices" },
  { id: "risks", label: "Risks and issues" },
  { id: "tickets", label: "Tickets" },
];

type Detail =
  | { title: string; kind: "projects"; bucket?: PortfolioBucket }
  | { title: string; kind: "budget" }
  | { title: string; kind: "resources" }
  | { title: string; kind: "milestones"; bucket?: MilestoneBucket }
  | { title: string; kind: "risks" }
  | { title: string; kind: "health"; metric: "schedule" | "budget" | "scope" };

type LibraryReport = {
  id: string;
  name: string;
  category: ReportCategory;
  schedule: ReportSchedule;
  source: ReportSource;
  custom: boolean;
};

export function ReportsWorkspace({ tab, onTab }: { tab: "Reports" | "Analytics"; onTab: (tab: "Reports" | "Analytics") => void }) {
  const { user, canSeeFinancials } = useAuth();
  const today = todayIso();
  const year = reportRangePresets(today).find((preset) => preset.id === "year");
  const projects = useAppStore((s) => s.projects);
  const companies = useAppStore((s) => s.companies);
  const milestones = useAppStore((s) => s.milestones);
  const timeEntries = useAppStore((s) => s.timeEntries);
  const expenses = useAppStore((s) => s.expenses);
  const invoices = useAppStore((s) => s.invoices);
  const tickets = useAppStore((s) => s.tickets);
  const risks = useAppStore((s) => s.risks);
  const issues = useAppStore((s) => s.issues);
  const allocations = useAppStore((s) => s.allocations);
  const team = useAppStore((s) => s.team);
  const savedReports = useAppStore((s) => s.savedReports);
  const reportRuns = useAppStore((s) => s.reportRuns);
  const createSavedReport = useAppStore((s) => s.createSavedReport);
  const setReportSchedule = useAppStore((s) => s.setReportSchedule);
  const deleteSavedReport = useAppStore((s) => s.deleteSavedReport);
  const recordReportRun = useAppStore((s) => s.recordReportRun);
  const pushToast = useAppStore((s) => s.pushToast);

  const [from, setFrom] = useState(year?.from ?? `${today.slice(0, 4)}-01-01`);
  const [to, setTo] = useState(year?.to ?? `${today.slice(0, 4)}-12-31`);
  const [projectId, setProjectId] = useState("all");
  const [companyId, setCompanyId] = useState("all");
  const [projectType, setProjectType] = useState("all");
  const [rangeOpen, setRangeOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof REPORT_CATEGORIES)[number]>("All");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [menu, setMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const [draft, setDraft] = useState({ name: "", category: "Custom" as ReportCategory, schedule: "Weekly" as ReportSchedule, source: "projects" as ReportSource });

  const snapshot = useMemo(
    () =>
      buildReportsSnapshot({
        today,
        from,
        to,
        projectId,
        companyId,
        projectType,
        projects,
        milestones,
        timeEntries,
        expenses,
        invoices,
        tickets,
        risks,
        issues,
        allocations,
        team,
      }),
    [today, from, to, projectId, companyId, projectType, projects, milestones, timeEntries, expenses, invoices, tickets, risks, issues, allocations, team],
  );
  const priorBounds = useMemo(() => previousRange(from, to), [from, to]);
  const prior = useMemo(
    () =>
      buildReportsSnapshot({
        today: priorBounds.to,
        from: priorBounds.from,
        to: priorBounds.to,
        projectId,
        companyId,
        projectType,
        projects,
        milestones,
        timeEntries,
        expenses,
        invoices,
        tickets,
        risks,
        issues,
        allocations,
        team,
      }),
    [priorBounds, projectId, companyId, projectType, projects, milestones, timeEntries, expenses, invoices, tickets, risks, issues, allocations, team],
  );

  const types = useMemo(() => {
    const values = new Set(projects.map((project) => project.projectType || "Unset"));
    return [...values].sort();
  }, [projects]);
  const projectOptions = projects.filter((project) => {
    if (companyId !== "all" && project.companyId !== companyId) return false;
    if (projectType !== "all" && (project.projectType || "Unset") !== projectType) return false;
    return true;
  });

  const library = useMemo(() => {
    const overrides = new Map(savedReports.filter((row) => row.kind === "schedule").map((row) => [row.id, row.schedule]));
    const builtins: LibraryReport[] = BUILT_IN_REPORTS.map((report) => ({
      ...report,
      schedule: overrides.get(report.id) ?? report.schedule,
      custom: false,
    }));
    const custom: LibraryReport[] = savedReports
      .filter((row) => row.kind === "custom")
      .map((row) => ({ ...row, custom: true }));
    return [...builtins, ...custom];
  }, [savedReports]);
  const visibleLibrary = library.filter((report) => {
    if (category !== "All" && report.category !== category) return false;
    if (search.trim() && !report.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });
  const categoryCount = (name: (typeof REPORT_CATEGORIES)[number]) =>
    name === "All" ? library.length : library.filter((report) => report.category === name).length;

  function runReport(report: LibraryReport, action: "generated" | "downloaded") {
    const rows = reportExportRows(report.source, snapshot, canSeeFinancials);
    if (!rows.length) {
      pushToast("No rows match the current filters.", "info");
      return;
    }
    exportCsv(`${report.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`, rows);
    recordReportRun({ reportId: report.id, reportName: report.name, action, actor: user?.name || "You", rows: rows.length });
    pushToast(action === "generated" ? "Report generated" : "Report downloaded");
  }

  function saveSchedule(report: LibraryReport, schedule: ReportSchedule) {
    const builtin = BUILT_IN_REPORTS.find((row) => row.id === report.id);
    setReportSchedule(
      report.id,
      schedule,
      builtin ? { name: builtin.name, category: builtin.category, source: builtin.source } : undefined,
    );
    recordReportRun({ reportId: report.id, reportName: report.name, action: "scheduled", actor: user?.name || "You", rows: 0 });
    setMenu(null);
  }

  function createReport() {
    const name = draft.name.trim();
    if (!name) {
      pushToast("Name the report first.", "danger");
      return;
    }
    const id = createSavedReport(draft);
    if (!id) return;
    recordReportRun({ reportId: id, reportName: name, action: "created", actor: user?.name || "You", rows: 0 });
    setDraft({ name: "", category: "Custom", schedule: "Weekly", source: "projects" });
    setCreateOpen(false);
  }

  const spendLabel = snapshot.spendBasis === "earned" ? "Earned" : "Spent";
  const moneyText = (value: number) => hiddenMoney(canSeeFinancials, money(value));

  return (
    <div className="fade-in reports-board">
      <PageHeader
        kicker="Analytics & Reports"
        title="Reports & Analytics"
        subtitle="Portfolio insights, performance, and reporting for all projects."
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => exportSnapshot(snapshot, canSeeFinancials)}>
              <Download size={15} /> Export
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} /> Create report
            </button>
          </>
        }
      />
      <Tabs tabs={["Reports", "Analytics"]} active={tab} onChange={(next) => onTab(next as "Reports" | "Analytics")} />
      <div className="report-filters">
        <div className="report-range">
          <div className="report-range-btn">
            <button type="button" className="report-range-toggle" aria-expanded={rangeOpen} onClick={() => setRangeOpen((open) => !open)}>
              <Calendar size={15} />
              <span>{formatReportRange(from, to)}</span>
              <ChevronDown size={14} />
            </button>
            <button
              type="button"
              className="report-range-clear"
              aria-label="Reset date range"
              onClick={() => {
                if (year) {
                  setFrom(year.from);
                  setTo(year.to);
                }
                setRangeOpen(false);
              }}
            >
              <X size={14} />
            </button>
          </div>
          {rangeOpen ? (
            <div className="report-range-panel">
              {reportRangePresets(today).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={from === preset.from && to === preset.to ? "is-on" : ""}
                  onClick={() => {
                    setFrom(preset.from);
                    setTo(preset.to);
                    setRangeOpen(false);
                  }}
                >
                  {preset.label}
                </button>
              ))}
              <Field label="From">
                <TextInput type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
              </Field>
              <Field label="To">
                <TextInput type="date" value={to} onChange={(event) => setTo(event.target.value)} />
              </Field>
            </div>
          ) : null}
        </div>
        <label className="report-filter">
          <FolderKanban size={15} />
          <select className="report-select" aria-label="Projects" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="all">All Projects</option>
            {projectOptions.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </label>
        <label className="report-filter">
          <Building2 size={15} />
          <select className="report-select" aria-label="Companies" value={companyId} onChange={(event) => { setCompanyId(event.target.value); setProjectId("all"); }}>
            <option value="all">All Companies</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}</option>
            ))}
          </select>
        </label>
        <label className="report-filter">
          <Layers size={15} />
          <select className="report-select" aria-label="Project types" value={projectType} onChange={(event) => { setProjectType(event.target.value); setProjectId("all"); }}>
            <option value="all">All Project Types</option>
            {types.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="icon-btn"
          aria-label="Refresh reports"
          title="Refresh"
          onClick={() => pushToast("Showing the latest workspace records.", "info")}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <section className="report-kpis">
        <Kpi
          tone="projects"
          icon={<FolderKanban size={18} />}
          label="Total Projects"
          value={String(snapshot.totalProjects)}
          delta={<PeriodDelta current={snapshot.totalProjects} prior={prior.totalProjects} />}
          onClick={() => setDetail({ title: "Total projects", kind: "projects" })}
        />
        <Kpi
          tone="budget"
          icon={<Coins size={18} />}
          label="Total Budget"
          value={moneyText(snapshot.budget)}
          delta={canSeeFinancials ? <PeriodDelta current={snapshot.budget} prior={prior.budget} /> : <span className="report-delta">Budgets are hidden for this role</span>}
          onClick={() => setDetail({ title: "Budget", kind: "budget" })}
        />
        <Kpi
          tone="resources"
          icon={<Users size={18} />}
          label="Active Resources"
          value={String(snapshot.activeResources)}
          delta={<PeriodDelta current={snapshot.activeResources} prior={prior.activeResources} />}
          onClick={() => setDetail({ title: "Active resources", kind: "resources" })}
        />
        <Kpi
          tone="overdue"
          icon={<AlertTriangle size={18} />}
          label="Overdue Milestones"
          value={String(snapshot.overdueMilestones)}
          delta={<PeriodDelta current={snapshot.overdueMilestones} prior={prior.overdueMilestones} invert />}
          onClick={() => setDetail({ title: "Overdue milestones", kind: "milestones", bucket: "Overdue" })}
        />
      </section>

      {tab === "Reports" ? (
        <>
          <section className="report-charts">
            <article className="report-card">
              <div className="report-card-head">
                <h2>Portfolio Performance</h2>
                <button type="button" className="report-link" onClick={() => setDetail({ title: "Portfolio performance", kind: "projects" })}>View details <ChevronRight size={14} /></button>
              </div>
              {snapshot.totalProjects ? (
                <div className="report-split">
                  <Donut
                    total={snapshot.totalProjects}
                    label="Projects"
                    parts={snapshot.buckets.map((bucket) => ({ id: bucket.id, value: bucket.count, color: PORTFOLIO_COLOR[bucket.id] }))}
                    onPick={(id) => setDetail({ title: id, kind: "projects", bucket: id as PortfolioBucket })}
                  />
                  <ul className="report-legend">
                    {snapshot.buckets.map((bucket) => (
                      <li key={bucket.id}>
                        <button type="button" onClick={() => setDetail({ title: bucket.id, kind: "projects", bucket: bucket.id })}>
                          <span className="report-dot" style={{ background: PORTFOLIO_COLOR[bucket.id] }} />
                          <span>{bucket.id}</span>
                          <strong>{bucket.count}</strong>
                          <span>{bucket.pct}%</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <p className="report-empty">No projects in this view.</p>}
            </article>

            <article className="report-card">
              <div className="report-card-head">
                <h2>Budget Performance</h2>
                <button type="button" className="report-link" onClick={() => setDetail({ title: "Budget performance", kind: "budget" })}>View details <ChevronRight size={14} /></button>
              </div>
              <div className="report-budget-figures">
                <div>
                  <strong>{moneyText(snapshot.budget)}</strong>
                  <span>Total Budget</span>
                </div>
                <div>
                  <strong>{moneyText(snapshot.spent)}</strong>
                  <span>{spendLabel} ({snapshot.spentPct}%)</span>
                </div>
              </div>
              <div className="report-budget-meter">
                <div className="report-bar" title={`${snapshot.spentPct}% ${spendLabel.toLowerCase()}`}>
                  <span style={{ width: `${Math.min(100, Math.max(0, snapshot.spentPct))}%` }} />
                </div>
                <strong>{snapshot.spentPct}%</strong>
              </div>
            </article>

            <article className="report-card">
              <div className="report-card-head">
                <h2>Resource Utilization</h2>
                <button type="button" className="report-link" onClick={() => setDetail({ title: "Resource utilization", kind: "resources" })}>View details <ChevronRight size={14} /></button>
              </div>
              <div className="report-util">
                <div>
                  <div className="report-kpi-value">{snapshot.utilization}%</div>
                  <p className="report-kpi-hint">Utilization</p>
                </div>
                <Trend points={snapshot.trend} />
              </div>
            </article>
          </section>

          <section className="report-mid">
            <article className="report-card">
              <div className="report-card-head"><h2>Project Health</h2></div>
              <div className="report-health">
                <HealthBar label="Schedule" pct={snapshot.schedulePct} color="#346894" onClick={() => setDetail({ title: "Schedule health", kind: "health", metric: "schedule" })} />
                <HealthBar label="Budget" pct={canSeeFinancials ? snapshot.spentPct : 0} color="#4484b4" onClick={() => setDetail({ title: "Budget health", kind: "health", metric: "budget" })} />
                <HealthBar label="Scope" pct={snapshot.scopePct} color="#6e94b4" onClick={() => setDetail({ title: "Scope health", kind: "health", metric: "scope" })} />
              </div>
            </article>
            <article className="report-card">
              <div className="report-card-head">
                <h2>Milestone Insights</h2>
                <button type="button" className="report-link" onClick={() => setDetail({ title: "Milestones", kind: "milestones" })}>View details <ChevronRight size={14} /></button>
              </div>
              {snapshot.milestoneTotal ? (
                <div className="report-split">
                  <Donut
                    total={snapshot.milestoneTotal}
                    label="Milestones"
                    parts={snapshot.milestoneBuckets.map((bucket) => ({ id: bucket.id, value: bucket.count, color: MILESTONE_COLOR[bucket.id] }))}
                    onPick={(id) => setDetail({ title: id, kind: "milestones", bucket: id as MilestoneBucket })}
                  />
                  <ul className="report-legend">
                    {snapshot.milestoneBuckets.map((bucket) => (
                      <li key={bucket.id}>
                        <button type="button" onClick={() => setDetail({ title: bucket.id, kind: "milestones", bucket: bucket.id })}>
                          <span className="report-dot" style={{ background: MILESTONE_COLOR[bucket.id] }} />
                          <span>{bucket.id}</span>
                          <strong>{bucket.count}</strong>
                          <span>{bucket.pct}%</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <p className="report-empty">No milestones on these projects.</p>}
            </article>
            <article className="report-card">
              <div className="report-card-head">
                <h2>Top Issues & Risks</h2>
                <Link href="/app/risks" className="report-link">View all <ChevronRight size={14} /></Link>
              </div>
              {snapshot.risks.length ? (
                <ul className="report-risks">
                  {snapshot.risks.slice(0, 4).map((risk) => (
                    <li key={risk.id}>
                      <Link href={risk.href}>
                        <AlertTriangle size={16} className={`report-risk-icon is-${risk.level.toLowerCase()}`} />
                        <span>
                          <strong>{risk.title}</strong>
                          <span className="report-kpi-hint">{risk.detail}</span>
                        </span>
                        <span className={`report-level is-${risk.level.toLowerCase()}`}>{risk.level}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="report-empty">No open risks or issues on these projects.</p>}
            </article>
          </section>

          <section className="report-library">
            <article className="report-card">
              <div className="report-card-head">
                <h2>Reports Library</h2>
                <label className="report-search">
                  <Search size={14} />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reports..." aria-label="Search reports" />
                </label>
              </div>
              <div className="report-chip-row">
                {REPORT_CATEGORIES.map((item) => (
                  <button key={item} type="button" className={`filter-chip ${category === item ? "active" : ""}`} onClick={() => setCategory(item)}>
                    {item} ({categoryCount(item)})
                  </button>
                ))}
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Report name</th>
                      <th>Type</th>
                      <th>Schedule</th>
                      <th>Last run</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLibrary.map((report) => {
                      const last = reportRuns.find((run) => run.reportId === report.id && (run.action === "generated" || run.action === "downloaded"));
                      const due = reportIsDue(report.schedule, last?.at, today);
                      return (
                        <tr key={report.id}>
                          <td>
                            {report.id === "profitability" ? <Link href="/app/reports/profitability" className="font-semibold text-[var(--color-navy)]">{report.name}</Link> : <span className="font-semibold">{report.name}</span>}
                            {due ? <span className="report-kpi-hint"> Due</span> : null}
                          </td>
                          <td><span className={`report-type is-${report.category.toLowerCase()}`}>{report.category}</span></td>
                          <td>{report.schedule === "None" ? "Not scheduled" : report.schedule}</td>
                          <td>{last ? formatRun(last.at) : "Not run yet"}</td>
                          <td>
                            <div className="report-actions">
                              <button type="button" className="icon-btn row-icon" aria-label={`Generate ${report.name}`} title="Generate" onClick={() => runReport(report, "generated")}><Play size={14} /></button>
                              <button type="button" className="icon-btn row-icon" aria-label={`Download ${report.name}`} title="Download" onClick={() => runReport(report, "downloaded")}><Download size={14} /></button>
                              <button
                                type="button"
                                className="icon-btn row-icon"
                                aria-label={`Schedule ${report.name}`}
                                onClick={(event) => setMenu({ id: report.id, anchor: event.currentTarget })}
                              >
                                ...
                              </button>
                              <RowMenu open={menu?.id === report.id} anchor={menu?.anchor ?? null} onClose={() => setMenu(null)}>
                                {SCHEDULES.map((schedule) => (
                                  <button key={schedule} type="button" role="menuitem" onClick={() => saveSchedule(report, schedule)}>
                                    Schedule: {schedule === "None" ? "Not scheduled" : schedule}
                                  </button>
                                ))}
                                {report.custom ? (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      deleteSavedReport(report.id);
                                      setMenu(null);
                                    }}
                                  >
                                    Delete report
                                  </button>
                                ) : null}
                              </RowMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!visibleLibrary.length ? <p className="report-empty">No reports match that search.</p> : null}
              </div>
            </article>
            <article className="report-card">
              <div className="report-card-head">
                <h2>Recent Activity</h2>
                <button type="button" className="report-link" onClick={() => setActivityOpen(true)}>View all <ChevronRight size={14} /></button>
              </div>
              <ActivityList runs={reportRuns.slice(0, 4)} />
            </article>
          </section>
        </>
      ) : (
        <AnalyticsTables snapshot={snapshot} showMoney={canSeeFinancials} today={today} />
      )}

      <Modal open={Boolean(detail)} title={detail?.title || "Details"} onClose={() => setDetail(null)} wide>
        {detail ? <DetailBody detail={detail} snapshot={snapshot} showMoney={canSeeFinancials} /> : null}
      </Modal>
      <Modal open={createOpen} title="Create report" onClose={() => setCreateOpen(false)}>
        <Field label="Name" required>
          <TextInput value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Portfolio health" />
        </Field>
        <Field label="Category">
          <TextSelect value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as ReportCategory })}>
            {REPORT_CATEGORIES.filter((item) => item !== "All").map((item) => <option key={item}>{item}</option>)}
          </TextSelect>
        </Field>
        <Field label="Schedule">
          <TextSelect value={draft.schedule} onChange={(event) => setDraft({ ...draft, schedule: event.target.value as ReportSchedule })}>
            {SCHEDULES.map((item) => <option key={item} value={item}>{item === "None" ? "Not scheduled" : item}</option>)}
          </TextSelect>
        </Field>
        <Field label="Records">
          <TextSelect value={draft.source} onChange={(event) => setDraft({ ...draft, source: event.target.value as ReportSource })}>
            {SOURCES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </TextSelect>
        </Field>
        <button type="button" className="btn btn-primary" onClick={createReport}>Save report</button>
      </Modal>
      <Modal open={activityOpen} title="Recent activity" onClose={() => setActivityOpen(false)}>
        <ActivityList runs={reportRuns} />
      </Modal>
    </div>
  );
}

function exportSnapshot(snapshot: ReportsSnapshot, showMoney: boolean) {
  exportCsv("reports-analytics.csv", [
    { metric: "Total projects", value: snapshot.totalProjects },
    { metric: "On track", value: snapshot.onTrack },
    { metric: "Completed", value: snapshot.completed },
    { metric: "Other", value: snapshot.other },
    { metric: "Total budget", value: showMoney ? snapshot.budget : "Hidden" },
    { metric: "Earned or spent", value: showMoney ? Math.round(snapshot.spent) : "Hidden" },
    { metric: "Active resources", value: snapshot.activeResources },
    { metric: "Utilization", value: snapshot.utilization },
    { metric: "Overdue milestones", value: snapshot.overdueMilestones },
  ]);
}

function PeriodDelta({ current, prior, invert = false }: { current: number; prior: number; invert?: boolean }) {
  const delta = periodDelta(current, prior);
  if (delta === null) return <span className="report-delta">No earlier period</span>;
  const better = invert ? delta < 0 : delta > 0;
  const worse = invert ? delta > 0 : delta < 0;
  return (
    <span className={`report-delta${better ? " is-better" : ""}${worse ? " is-worse" : ""}`}>
      {delta > 0 ? <ArrowUp size={13} /> : delta < 0 ? <ArrowDown size={13} /> : null}
      {delta > 0 ? `+${delta}` : delta}% vs. prior period
    </span>
  );
}

function Kpi({ tone, icon, label, value, delta, onClick }: { tone: string; icon: ReactNode; label: string; value: string; delta: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={`report-card report-kpi is-${tone}`} onClick={onClick}>
      <span className="report-kpi-icon">{icon}</span>
      <span className="report-kpi-main">
        <span className="report-kpi-label">{label}</span>
        <span className="report-kpi-value">{value}</span>
      </span>
      {delta}
    </button>
  );
}

function Donut({ total, label, parts, onPick }: { total: number; label: string; parts: { id: string; value: number; color: string }[]; onPick: (id: string) => void }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cursor = 0;
  return (
    <svg viewBox="0 0 100 100" className="home-donut" role="img" aria-label={`${total} ${label}`}>
      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e7eef5" strokeWidth="12" />
      {parts.map((part) => {
        if (!part.value) return null;
        const length = (part.value / total) * circumference;
        const node = (
          <circle
            key={part.id}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={part.color}
            strokeWidth="12"
            strokeDasharray={`${length} ${circumference - length}`}
            strokeDashoffset={-cursor}
            transform="rotate(-90 50 50)"
            style={{ cursor: "pointer" }}
            onClick={() => onPick(part.id)}
          >
            <title>{`${part.id}: ${part.value}`}</title>
          </circle>
        );
        cursor += length;
        return node;
      })}
      <text x="50" y="48" textAnchor="middle" className="home-donut-value">{total}</text>
      <text x="50" y="62" textAnchor="middle" className="home-donut-label">{label}</text>
    </svg>
  );
}

function Trend({ points }: { points: { label: string; pct: number; hours: number }[] }) {
  if (!points.length) return <p className="report-empty">No months in this range.</p>;
  const width = 280;
  const height = 120;
  const padL = 32;
  const padR = 8;
  const padT = 8;
  const padB = 18;
  const max = Math.max(100, ...points.map((point) => point.pct));
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const coords = points.map((point, index) => {
    const x = padL + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW);
    const y = padT + innerH - (point.pct / max) * innerH;
    return { ...point, x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const ticks = [max, Math.round(max / 2), 0];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="report-line" role="img" aria-label="Utilization by month">
      {ticks.map((tick) => {
        const y = padT + innerH - (tick / max) * innerH;
        return (
          <g key={tick}>
            <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#e7eef5" />
            <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="8" fill="#8ea0b3">{tick}%</text>
          </g>
        );
      })}
      {coords.length > 1 ? <polyline fill="none" stroke="#3b9be0" strokeWidth="2" points={line} /> : null}
      {coords.map((point) => (
        <g key={`${point.label}-${point.x}`}>
          <circle cx={point.x} cy={point.y} r="3" fill="#3b9be0">
            <title>{`${point.label}: ${point.pct}%, ${point.hours}h`}</title>
          </circle>
          <text x={point.x} y={height - 4} textAnchor="middle" fontSize="8" fill="#6d7c8d">{point.label}</text>
        </g>
      ))}
    </svg>
  );
}

function HealthBar({ label, pct, color, onClick }: { label: string; pct: number; color: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={`${label}: ${pct}%`}>
      <div className="report-health-row"><span>{label}</span><strong>{pct}%</strong></div>
      <div className="report-bar"><span style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} /></div>
    </button>
  );
}

function ActivityList({ runs }: { runs: { id: string; action: string; reportName: string; at: string; actor: string; rows: number }[] }) {
  if (!runs.length) return <p className="report-empty">No reports have been run yet.</p>;
  return (
    <ul className="report-activity">
      {runs.map((run) => (
        <li key={run.id}>
          <span className="report-dot" style={{ background: run.action === "created" ? "#8b6cc1" : run.action === "scheduled" ? "#5b8def" : "#3cba6e" }} />
          <span>
            <strong>{activityTitle(run.action)}</strong>
            <span>{run.reportName} · {relativeTime(run.at)} · {run.actor}{run.rows ? ` · ${run.rows} rows` : ""}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function activityTitle(action: string) {
  if (action === "created") return "New report created";
  if (action === "scheduled") return "Schedule updated";
  if (action === "downloaded") return "Report downloaded";
  return "Report generated";
}

function relativeTime(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function formatRun(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not run yet";
  return date.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

type PortfolioFilter = "all" | "active" | "risk" | "overdue";
type SortKey = "name" | "company" | "type" | "status" | "budget" | "earned" | "progress" | "due";

function portfolioGroup(project: Project, today: string): PortfolioFilter | "other" {
  if (project.status === "At Risk") return "risk";
  if (portfolioBucket(project, today) === "Overdue") return "overdue";
  if (project.status === "Active") return "active";
  return "other";
}

function AnalyticsTables({ snapshot, showMoney, today }: { snapshot: ReportsSnapshot; showMoney: boolean; today: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<PortfolioFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "name", dir: "asc" });
  const [menu, setMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);

  const counts = useMemo(() => {
    const tally = { all: snapshot.projects.length, active: 0, risk: 0, overdue: 0 };
    for (const project of snapshot.projects) {
      const group = portfolioGroup(project, today);
      if (group !== "other") tally[group] += 1;
    }
    return tally;
  }, [snapshot.projects, today]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = snapshot.projects.filter((project) => {
      if (filter !== "all" && portfolioGroup(project, today) !== filter) return false;
      if (!needle) return true;
      return `${project.name} ${project.companyName} ${project.projectType}`.toLowerCase().includes(needle);
    });
    const valueOf = (project: Project) => {
      if (sort.key === "name") return project.name.toLowerCase();
      if (sort.key === "company") return project.companyName.toLowerCase();
      if (sort.key === "type") return (project.projectType || "").toLowerCase();
      if (sort.key === "status") return project.status;
      if (sort.key === "budget") return project.budgetAmount || 0;
      if (sort.key === "earned") return project.earnedAmount || 0;
      if (sort.key === "progress") return project.progress || 0;
      return project.due || "";
    };
    return [...filtered].sort((a, b) => {
      const left = valueOf(a);
      const right = valueOf(b);
      const order = left < right ? -1 : left > right ? 1 : 0;
      return sort.dir === "asc" ? order : -order;
    });
  }, [snapshot.projects, filter, query, sort, today]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = rows.length ? (safePage - 1) * pageSize : 0;
  const visible = rows.slice(start, start + pageSize);
  const chips: { id: PortfolioFilter; label: string }[] = [
    { id: "all", label: `All Projects (${counts.all})` },
    { id: "active", label: `Active (${counts.active})` },
    { id: "risk", label: `At Risk (${counts.risk})` },
    { id: "overdue", label: `Overdue (${counts.overdue})` },
  ];
  const headers: { key: SortKey; label: string }[] = [
    { key: "name", label: "Project" },
    { key: "company", label: "Company" },
    { key: "type", label: "Type" },
    { key: "status", label: "Status" },
    { key: "budget", label: "Budget" },
    { key: "earned", label: "Earned" },
    { key: "progress", label: "Progress" },
    { key: "due", label: "Due" },
  ];

  function chooseFilter(next: PortfolioFilter) {
    setFilter(next);
    setPage(1);
  }

  function chooseSort(key: SortKey) {
    setSort((current) => current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" });
  }

  const windowStart = Math.max(1, Math.min(safePage - 2, pageCount - 5));
  const pages = Array.from({ length: Math.min(6, pageCount) }, (_, index) => windowStart + index).filter((item) => item <= pageCount);

  return (
    <article className="report-card report-portfolio">
      <div className="report-portfolio-head">
        <div>
          <h2>Project Portfolio</h2>
          <p>Detailed project analytics with performance and financials.</p>
        </div>
        <div className="report-portfolio-tools">
          <div className="report-status-chips">
            {chips.map((chip) => (
              <button key={chip.id} type="button" className={`report-status-chip${filter === chip.id ? " is-on" : ""}`} onClick={() => chooseFilter(chip.id)}>
                {chip.label}
              </button>
            ))}
          </div>
          <label className="report-search">
            <Search size={14} />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search projects..."
              aria-label="Search projects"
            />
          </label>
        </div>
      </div>
      <div className="table-wrap">
        <table className="table report-portfolio-table">
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header.key} aria-sort={sort.key === header.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => chooseSort(header.key)}>
                    {header.label}
                    <ChevronDown size={12} className={sort.key === header.key && sort.dir === "asc" ? "is-flipped" : ""} />
                  </button>
                </th>
              ))}
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {visible.map((project) => (
              <tr key={project.id}>
                <td>
                  <Link href={projectWorkspaceHref(project.id)} className="report-project-name">
                    <FolderKanban size={15} />
                    {project.name}
                  </Link>
                </td>
                <td>{project.companyName}</td>
                <td><span className={`report-type-pill ${typeTone(project.projectType)}`}>{project.projectType || "Unset"}</span></td>
                <td><span className={`report-status is-${statusTone(project.status)}`}><Check size={13} />{project.status}</span></td>
                <td>{hiddenMoney(showMoney, money(project.budgetAmount || 0))}</td>
                <td>{hiddenMoney(showMoney, money(project.earnedAmount || 0))}</td>
                <td>
                  <div className="report-progress">
                    <span>{project.progress || 0}%</span>
                    <span className="report-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, project.progress || 0))}%` }} /></span>
                  </div>
                </td>
                <td>{project.due || ""}</td>
                <td>
                  <button
                    type="button"
                    className="icon-btn row-icon"
                    aria-label={`Actions for ${project.name}`}
                    onClick={(event) => setMenu({ id: project.id, anchor: event.currentTarget })}
                  >
                    <MoreHorizontal size={16} />
                  </button>
                  <RowMenu open={menu?.id === project.id} anchor={menu?.anchor ?? null} onClose={() => setMenu(null)}>
                    <button type="button" role="menuitem" onClick={() => { setMenu(null); router.push(projectWorkspaceHref(project.id)); }}>
                      Open project
                    </button>
                  </RowMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? <p className="report-empty">No projects match this view.</p> : null}
      </div>
      <div className="report-pager">
        <span>Showing {rows.length ? start + 1 : 0}-{Math.min(start + pageSize, rows.length)} of {rows.length} projects</span>
        <div className="report-pager-controls">
          <label>
            Rows per page
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <button type="button" className="icon-btn" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
            <ChevronLeft size={16} />
          </button>
          {pages.map((item) => (
            <button key={item} type="button" className={`report-page${item === safePage ? " is-on" : ""}`} onClick={() => setPage(item)}>
              {item}
            </button>
          ))}
          <button type="button" className="icon-btn" aria-label="Next page" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

function typeTone(value: string) {
  const type = (value || "").toLowerCase();
  if (type === "internal") return "is-internal";
  if (type.includes("standard")) return "is-standard";
  if (type.includes("client")) return "is-client";
  return "is-other";
}

function statusTone(status: string) {
  if (status === "Active") return "active";
  if (status === "At Risk") return "risk";
  if (status === "On Hold") return "hold";
  if (status === "Completed") return "done";
  return "muted";
}

function DetailBody({ detail, snapshot, showMoney }: { detail: Detail; snapshot: ReportsSnapshot; showMoney: boolean }) {
  if (detail.kind === "resources") {
    return (
      <ul className="space-y-2 text-sm">
        {snapshot.resources.map((row) => (
          <li key={row.id} className="flex justify-between gap-3"><span>{row.name}</span><span>{row.hours.toFixed(1)}h · {row.allocationPct}% allocated</span></li>
        ))}
        {!snapshot.resources.length ? <li className="report-empty">No people in this view.</li> : null}
      </ul>
    );
  }
  if (detail.kind === "milestones") {
    const rows = snapshot.milestones.filter((row) => !detail.bucket || row.bucket === detail.bucket);
    return (
      <ul className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={row.id} className="flex justify-between gap-3">
            <Link href={projectWorkspaceHref(row.projectId)} className="text-[var(--color-navy)]">{row.name}</Link>
            <span>{row.bucket}{row.due ? ` · ${row.due}` : ""}</span>
          </li>
        ))}
        {!rows.length ? <li className="report-empty">No milestones in this group.</li> : null}
      </ul>
    );
  }
  if (detail.kind === "risks") {
    return (
      <ul className="space-y-2 text-sm">
        {snapshot.risks.map((row) => (
          <li key={row.id}><Link href={row.href} className="text-[var(--color-navy)]">{row.title}</Link> · {row.level} · {row.detail}</li>
        ))}
      </ul>
    );
  }
  const projects = snapshot.projects.filter((project) => {
    if (detail.kind === "projects" && detail.bucket) return portfolioBucket(project, todayIso()) === detail.bucket;
    return true;
  });
  return (
    <ul className="space-y-2 text-sm">
      {projects.map((project) => (
        <li key={project.id} className="flex justify-between gap-3">
          <Link href={projectWorkspaceHref(project.id)} className="text-[var(--color-navy)]">{project.name}</Link>
          <span>
            {project.status}
            {showMoney ? ` · ${money(project.budgetAmount || 0)}` : ""}
            {` · ${project.progress || 0}%`}
          </span>
        </li>
      ))}
      {!projects.length ? <li className="report-empty">No projects in this view.</li> : null}
    </ul>
  );
}
