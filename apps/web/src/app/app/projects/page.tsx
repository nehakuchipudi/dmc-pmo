"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Download,
  Folder,
  Lock,
  MoreHorizontal,
  PauseCircle,
  Plus,
  RotateCcw,
  Search,
  TriangleAlert,
  UserRound,
  Wallet,
} from "lucide-react";
import { CreateForms, type CreateKind } from "@/components/CreateForms";
import { RowMenu } from "@/components/RowMenu";
import {
  AddActivityModal,
  ApproveProjectModal,
  AssignWorkModal,
  CreateInvoiceModal,
} from "@/components/projects/ProjectRowModals";
import { Avatar, Field, FilterChips, Modal, PageHeader, ProgressBar, StatusPill, TextInput, TextSelect, statusTone } from "@/components/ui";
import { initialsFromName } from "@/lib/seed";
import { formatDisplayDate, money } from "@/lib/seed";
import { exportCsv } from "@/lib/pdf";
import { ownerChoices } from "@/lib/people-picker";
import { useAppStore } from "@/lib/store";
import { IfCan } from "@/components/auth/IfCan";
import { useAuth } from "@/lib/auth";
import { hiddenMoney } from "@/lib/rbac";
import { ROSTER_PAGE_SIZES, rosterPage } from "@/lib/company-roster";
import {
  PROJECT_LIST_FILTERS,
  lastProjectContactIso,
  projectDisplayId,
  projectEarnedValue,
  type ProjectListFilter,
} from "@/lib/ppm";
import {
  filterProjectRoster,
  projectCompanies,
  projectInsights,
  projectManagers,
  projectRosterMetrics,
  projectStatusOptions,
  projectTypes,
  rosterPageButtons,
  sortProjects,
  type ProjectSortDir,
  type ProjectSortKey,
} from "@/lib/project-roster";
import { projectWorkspaceHref } from "@/lib/project-tabs";
import { todayIso } from "@/lib/timesheet";
import type { Project, ProjectStatus } from "@/lib/types";

export default function ProjectsPage() {
  const router = useRouter();
  const { user, can, canSeeFinancials } = useAuth();
  const projects = useAppStore((s) => s.projects);
  const companies = useAppStore((s) => s.companies);
  const activities = useAppStore((s) => s.activities);
  const tickets = useAppStore((s) => s.tickets);
  const ticketMessages = useAppStore((s) => s.ticketMessages);
  const timeEntries = useAppStore((s) => s.timeEntries);
  const team = useAppStore((s) => s.team);
  const contacts = useAppStore((s) => s.contacts);
  const recentlyViewed = useAppStore((s) => s.recentlyViewed);
  const updateProject = useAppStore((s) => s.updateProject);
  const [scope, setScope] = useState<"chip" | "book">("chip");
  const [filter, setFilter] = useState<ProjectListFilter>(PROJECT_LIST_FILTERS[0]);
  const [companyId, setCompanyId] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState<"all" | ProjectStatus>("all");
  const [manager, setManager] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: ProjectSortKey; dir: ProjectSortDir }>({ key: "name", dir: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [createDefaults, setCreateDefaults] = useState<{ projectId?: string; companyId?: string }>({});
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [activityProject, setActivityProject] = useState<Project | null>(null);
  const [assignProject, setAssignProject] = useState<Project | null>(null);
  const [approveProject, setApproveProject] = useState<Project | null>(null);
  const [invoiceProject, setInvoiceProject] = useState<Project | null>(null);

  const today = todayIso();
  const metrics = useMemo(() => projectRosterMetrics(projects, today), [projects, today]);
  const insights = useMemo(() => projectInsights(projects, today), [projects, today]);
  const companiesInBook = useMemo(() => projectCompanies(projects), [projects]);
  const types = useMemo(() => projectTypes(projects), [projects]);
  const managers = useMemo(() => projectManagers(projects), [projects]);
  const contactDates = useMemo(() => {
    const map = new Map<string, string>();
    for (const project of projects) {
      const contact = lastProjectContactIso(project.id, { activities, tickets, ticketMessages, timeEntries });
      if (contact) map.set(project.id, contact);
    }
    return map;
  }, [activities, projects, ticketMessages, tickets, timeEntries]);

  const rows = useMemo(() => {
    const filtered = filterProjectRoster(projects, {
      scope,
      chip: filter,
      companyId,
      type,
      status,
      manager,
      search,
      userName: user?.name,
      today,
    });
    return sortProjects(filtered, sort.key, sort.dir, contactDates);
  }, [companyId, contactDates, filter, manager, projects, scope, search, sort.dir, sort.key, status, today, type, user?.name]);

  const pager = rosterPage(rows.length, page, pageSize);
  const visible = rows.slice(pager.start, pager.end);
  const recentProjects = recentlyViewed
    .filter((item) => item.type === "project" && projects.some((project) => project.id === item.id))
    .slice(0, 5);
  const shortcutProject = recentProjects[0] ?? (rows[0] ? { id: rows[0].id, label: rows[0].name } : null);
  const editing = projects.find((project) => project.id === editId);

  function chooseChip(next: ProjectListFilter) {
    setScope("chip");
    setFilter(next);
    setPage(1);
    setStatus("all");
    if (next === "Recently Created") setSort({ key: "start", dir: "desc" });
    else setSort((current) => (current.key === "start" ? { key: "name", dir: "asc" } : current));
  }

  function showBook() {
    setScope("book");
    setCompanyId("all");
    setType("all");
    setStatus("all");
    setManager("all");
    setSearch("");
    setPage(1);
  }

  function showStatus(next: ProjectStatus) {
    setScope("chip");
    setFilter("All Open Projects");
    setCompanyId("all");
    setType("all");
    setManager("all");
    setSearch("");
    setStatus(next);
    setPage(1);
  }

  function showOverdue() {
    setScope("chip");
    setFilter("Projects Overdue");
    setCompanyId("all");
    setType("all");
    setStatus("all");
    setManager("all");
    setSearch("");
    setPage(1);
  }

  function resetFilters() {
    setCompanyId("all");
    setType("all");
    setManager("all");
    setSearch("");
    setSort({ key: "name", dir: "asc" });
    chooseChip("All Open Projects");
  }

  function toggleSort(key: ProjectSortKey) {
    setPage(1);
    setSort((current) => {
      if (current.key === key) return { key, dir: current.dir === "asc" ? "desc" : "asc" };
      const dir: ProjectSortDir = key === "name" || key === "company" || key === "manager" || key === "type" || key === "status" ? "asc" : "desc";
      return { key, dir };
    });
  }

  return (
    <div className="companies-roster projects-roster fade-in">
      <PageHeader
        title="Projects"
        subtitle="Plan delivery, edit schedules, bill clients, and keep files in one place."
        actions={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                exportCsv(
                  "projects.csv",
                  rows.map((project) => ({
                    id: projectDisplayId(project),
                    name: project.name,
                    company: project.companyName,
                    type: project.projectType,
                    manager: project.manager,
                    status: project.status,
                    progress: project.progress,
                    earned: projectEarnedValue(project),
                    due: project.due,
                    budget: project.budgetAmount,
                    lastContact: contactDates.get(project.id) ? formatDisplayDate(contactDates.get(project.id)!) : "-",
                  })),
                )
              }
            >
              <Download size={15} />
              Export
            </button>
            <IfCan cap="create_project">
              <button type="button" className="btn btn-primary" onClick={() => setCreateKind("project")}>
                <Plus size={16} /> New Project
              </button>
            </IfCan>
          </>
        }
      />
      <div className="companies-layout">
        <div className="companies-main">
          <div className="companies-kpis">
            <RosterMetric icon={Briefcase} label="Total Projects" value={metrics.total} onClick={showBook} />
            <RosterMetric icon={CheckCircle2} label="Active Projects" value={metrics.active} onClick={() => showStatus("Active")} />
            <RosterMetric icon={PauseCircle} label="On Hold Projects" value={metrics.onHold} onClick={() => showStatus("On Hold")} />
            <RosterMetric icon={TriangleAlert} label="Overdue Projects" value={metrics.overdue} tone="is-late" onClick={showOverdue} />
          </div>
          <FilterChips
            items={[...PROJECT_LIST_FILTERS]}
            active={scope === "chip" ? filter : ""}
            onChange={(value) => startTransition(() => chooseChip(value as ProjectListFilter))}
          />
          <div className="companies-toolbar">
            <div className="companies-filters">
              <FilterSelect label="Company" value={companyId} onChange={(value) => { setCompanyId(value); setPage(1); }}>
                <option value="all">All</option>
                {companiesInBook.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </FilterSelect>
              <FilterSelect label="Type" value={type} onChange={(value) => { setType(value); setPage(1); }}>
                <option value="all">All</option>
                {types.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </FilterSelect>
              <FilterSelect label="Status" value={status} onChange={(value) => { setStatus(value as "all" | ProjectStatus); setPage(1); }}>
                <option value="all">All</option>
                {projectStatusOptions().map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </FilterSelect>
              <FilterSelect label="Manager" value={manager} onChange={(value) => { setManager(value); setPage(1); }}>
                <option value="all">All</option>
                {managers.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </FilterSelect>
              <button type="button" className="roster-reset" aria-label="Reset filters" onClick={resetFilters}>
                <RotateCcw size={15} />
              </button>
            </div>
            <label className="roster-search">
              <Search size={15} aria-hidden="true" />
              <span className="sr-only">Search projects</span>
              <input
                value={search}
                placeholder="Search projects..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
          <div className="panel companies-sheet">
            <div className="table-wrap">
              <table className="table projects-table">
                <thead>
                  <tr>
                    <SortHeader label="Project" sortKey="name" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Id" sortKey="id" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Company" sortKey="company" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Type" sortKey="type" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Manager" sortKey="manager" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Status" sortKey="status" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Earned" sortKey="earned" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Budget" sortKey="budget" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Due" sortKey="due" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Last contact" sortKey="contact" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Progress" sortKey="progress" sort={sort} onSort={toggleSort} />
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length ? visible.map((project) => {
                    const confidential = companies.find((company) => company.id === project.companyId)?.privacy === "Confidential";
                    const contact = contactDates.get(project.id);
                    return (
                      <tr key={project.id}>
                        <td>
                          <Link
                            href={`/app/projects/view/?id=${project.id}`}
                            className="roster-project"
                            onMouseEnter={() => router.prefetch(`/app/projects/view/?id=${project.id}`)}
                          >
                            <span className="roster-project-icon" aria-hidden="true"><Folder size={15} /></span>
                            {confidential ? <Lock size={14} aria-label="Confidential" className="shrink-0 text-[var(--color-muted)]" /> : null}
                            <span title={project.name}>{project.name}</span>
                          </Link>
                        </td>
                        <td className="tabular-nums">{projectDisplayId(project)}</td>
                        <td>
                          {project.companyId ? (
                            <Link href={`/app/companies/view/?id=${project.companyId}`} className="hover:underline">
                              {project.companyName}
                            </Link>
                          ) : (
                            project.companyName
                          )}
                        </td>
                        <td>{project.projectType}</td>
                        <td>
                          <div className="roster-manager">
                            <Avatar initials={initialsFromName(project.manager)} name={project.manager} size={28} />
                            <span>{project.manager}</span>
                          </div>
                        </td>
                        <td>
                          <StatusPill tone={statusTone(project.status)}>{project.status}</StatusPill>
                        </td>
                        <td className="tabular-nums">{hiddenMoney(canSeeFinancials, money(projectEarnedValue(project)))}</td>
                        <td className="tabular-nums">{hiddenMoney(canSeeFinancials, money(project.budgetAmount))}</td>
                        <td className="whitespace-nowrap">{formatDisplayDate(project.due)}</td>
                        <td className="roster-muted">{contact ? formatDisplayDate(contact) : "-"}</td>
                        <td className="projects-progress">
                          <ProgressBar value={project.progress} />
                        </td>
                        <td className="row-actions text-right">
                          <button
                            type="button"
                            className="icon-btn row-icon"
                            aria-label={`Actions for ${project.name}`}
                            aria-haspopup="menu"
                            aria-expanded={menu?.id === project.id}
                            onClick={(event) => {
                              const el = event.currentTarget;
                              setMenu((current) => (current?.id === project.id ? null : { id: project.id, el }));
                            }}
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          <RowMenu
                            open={menu?.id === project.id}
                            anchor={menu?.id === project.id ? menu.el : null}
                            onClose={() => setMenu(null)}
                          >
                            {can("add_note") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setActivityProject(project);
                                  setMenu(null);
                                }}
                              >
                                Add activity
                              </button>
                            ) : null}
                            {can("log_time") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setCreateDefaults({ projectId: project.id, companyId: project.companyId });
                                  setCreateKind("time");
                                  setMenu(null);
                                }}
                              >
                                Log time
                              </button>
                            ) : null}
                            {can("create_task") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setCreateDefaults({ projectId: project.id, companyId: project.companyId });
                                  setCreateKind("task");
                                  setMenu(null);
                                }}
                              >
                                Add task
                              </button>
                            ) : null}
                            {can("edit_project") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setEditId(project.id);
                                  setMenu(null);
                                }}
                              >
                                Edit project
                              </button>
                            ) : null}
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMenu(null);
                                router.push(projectWorkspaceHref(project.id, "Schedule"));
                              }}
                            >
                              Edit plan
                            </button>
                            {can("manage_project_team") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setAssignProject(project);
                                  setMenu(null);
                                }}
                              >
                                Assign work
                              </button>
                            ) : null}
                            {can("approve_time") || can("approve_expense") || can("approve_signoff") || can("edit_project") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setApproveProject(project);
                                  setMenu(null);
                                }}
                              >
                                Approve
                              </button>
                            ) : null}
                            {can("create_invoice") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setInvoiceProject(project);
                                  setMenu(null);
                                }}
                              >
                                Create invoice
                              </button>
                            ) : null}
                          </RowMenu>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={12} className="roster-empty">No projects match these filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="roster-pager">
              <p>
                {rows.length
                  ? `Showing ${pager.start + 1}-${pager.end} of ${rows.length} projects`
                  : "Showing 0 projects"}
              </p>
              <div className="roster-pager-controls">
                <label className="roster-page-size">
                  Rows per page
                  <select
                    value={pageSize}
                    aria-label="Rows per page"
                    onChange={(event) => {
                      setPageSize(Number(event.target.value));
                      setPage(1);
                    }}
                  >
                    {ROSTER_PAGE_SIZES.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </label>
                <div className="roster-pages" role="navigation" aria-label="Project pages">
                  <button type="button" aria-label="Previous page" disabled={pager.current <= 1} onClick={() => setPage(pager.current - 1)}>
                    <ChevronRight size={14} className="roster-prev" />
                  </button>
                  {rosterPageButtons(pager.current, pager.pages).map((item, index) => (
                    item === "gap" ? (
                      <span key={`gap-${index}`} className="roster-gap">...</span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={item === pager.current ? "is-current" : ""}
                        aria-label={`Page ${item}`}
                        aria-current={item === pager.current ? "page" : undefined}
                        onClick={() => setPage(item)}
                      >
                        {item}
                      </button>
                    )
                  ))}
                  <button type="button" aria-label="Next page" disabled={pager.current >= pager.pages} onClick={() => setPage(pager.current + 1)}>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <aside className="companies-rail">
          <section className="panel roster-card">
            <h2>Recently Viewed</h2>
            {recentProjects.length ? (
              <ul className="roster-links">
                {recentProjects.map((item) => (
                  <li key={item.id}>
                    <Link href={`/app/projects/view/?id=${item.id}`}>
                      <span className="roster-project-icon" aria-hidden="true"><Folder size={14} /></span>
                      <span>{item.label}</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="roster-note">Projects you open show up here.</p>
            )}
          </section>
          <section className="panel roster-card">
            <h2>Shortcuts</h2>
            <ul className="roster-links">
              <li>
                <Link href={shortcutProject ? projectWorkspaceHref(shortcutProject.id, "Schedule") : "/app/projects"}>
                  <ShortcutIcon icon={CalendarRange} />
                  <span>Project schedule</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link href={shortcutProject ? projectWorkspaceHref(shortcutProject.id, "Billing") : "/app/billing"}>
                  <ShortcutIcon icon={Wallet} />
                  <span>Project invoices</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link href={shortcutProject ? projectWorkspaceHref(shortcutProject.id, "Insights") : "/app/reports"}>
                  <ShortcutIcon icon={Briefcase} />
                  <span>Project budget</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => chooseChip("Managed By Me")}>
                  <ShortcutIcon icon={UserRound} />
                  <span>Managed by me</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </section>
          <section className="panel roster-card">
            <h2>Project Insights</h2>
            {insights.length ? (
              <div className="roster-insights">
                <ProjectDonut total={projects.length} parts={insights} />
                <ul className="roster-legend">
                  {insights.map((part) => (
                    <li key={part.label}>
                      <span className="roster-dot" style={{ background: part.color }} />
                      <span>{part.label}</span>
                      <span className="roster-pct">{part.pct}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="roster-note">Project mix shows up once the book has projects.</p>
            )}
          </section>
        </aside>
      </div>

      <CreateForms
        kind={createKind}
        defaults={createDefaults}
        onClose={() => {
          setCreateKind(null);
          setCreateDefaults({});
        }}
      />
      <AddActivityModal project={activityProject} onClose={() => setActivityProject(null)} />
      <AssignWorkModal project={assignProject} onClose={() => setAssignProject(null)} />
      <ApproveProjectModal project={approveProject} onClose={() => setApproveProject(null)} />
      <CreateInvoiceModal project={invoiceProject} onClose={() => setInvoiceProject(null)} />

      <Modal open={!!editing} title="Edit project" onClose={() => setEditId(null)}>
        {editing ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              updateProject(editing.id, {
                name: String(fd.get("name") || editing.name),
                manager: String(fd.get("manager") || editing.manager),
                due: String(fd.get("due") || editing.due),
                description: String(fd.get("description") || ""),
                companyId: String(fd.get("companyId") || editing.companyId),
                companyName:
                  companies.find((company) => company.id === String(fd.get("companyId")))?.name ?? editing.companyName,
              });
              setEditId(null);
            }}
          >
            <Field label="Name">
              <TextInput name="name" defaultValue={editing.name} />
            </Field>
            <Field label="Company">
              <TextSelect name="companyId" defaultValue={editing.companyId}>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </TextSelect>
            </Field>
            <Field label="Owner">
              <TextSelect name="manager" defaultValue={editing.manager}>
                <option value="">Select owner</option>
                {ownerChoices(team, contacts, editing.manager).map((person) => (
                  <option key={person.id} value={person.name}>
                    {person.name}
                  </option>
                ))}
              </TextSelect>
            </Field>
            <Field label="Status">
              <p className="text-sm">
                {editing.status}. Open the project to change lifecycle status.
              </p>
            </Field>
            <Field label="Due">
              <TextInput type="date" name="due" defaultValue={editing.due} />
            </Field>
            <Field label="Description">
              <TextInput name="description" defaultValue={editing.description} />
            </Field>
            <button type="submit" className="btn btn-primary">
              Save changes
            </button>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

function RosterMetric({
  icon: Icon,
  label,
  value,
  tone = "",
  onClick,
}: {
  icon: typeof Briefcase;
  label: string;
  value: number;
  tone?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`roster-metric ${tone}`} onClick={onClick}>
      <span className="roster-metric-icon"><Icon size={18} /></span>
      <span className="roster-metric-copy">
        <span className="roster-metric-label">{label}</span>
        <span className="roster-metric-value">{value}</span>
      </span>
    </button>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="roster-filter">
      <span className="roster-filter-key">{label}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: ProjectSortKey;
  sort: { key: ProjectSortKey; dir: ProjectSortDir };
  onSort: (key: ProjectSortKey) => void;
}) {
  const active = sort.key === sortKey;
  return (
    <th aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="roster-sort" onClick={() => onSort(sortKey)}>
        {label}
        {active ? (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : null}
      </button>
    </th>
  );
}

function ShortcutIcon({ icon: Icon }: { icon: typeof Briefcase }) {
  return (
    <span className="roster-shortcut-icon">
      <Icon size={15} />
    </span>
  );
}

function ProjectDonut({
  total,
  parts,
}: {
  total: number;
  parts: Array<{ label: string; value: number; color: string }>;
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  let cursor = 0;
  return (
    <svg viewBox="0 0 100 100" className="roster-donut" role="img" aria-label={`${total} projects by status`}>
      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e8f1fb" strokeWidth="12" />
      {parts.map((part) => {
        if (!total || !part.value) return null;
        const length = (part.value / total) * circumference;
        const node = (
          <circle
            key={part.label}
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
      <text x="50" y="48" textAnchor="middle" className="roster-donut-value">{total}</text>
      <text x="50" y="62" textAnchor="middle" className="roster-donut-label">Projects</text>
    </svg>
  );
}
