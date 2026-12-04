"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FolderKanban,
  FileText,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  UserRound,
} from "lucide-react";
import { CreateForms, type CreateKind } from "@/components/CreateForms";
import { RowMenu } from "@/components/RowMenu";
import { IfCan } from "@/components/auth/IfCan";
import { Avatar, FilterChips, PageHeader, StatusPill, Tabs, statusTone } from "@/components/ui";
import { COMPANY_KINDS, companyKindOf } from "@/lib/company-kinds";
import {
  COMPANY_LIST_FILTERS,
  type CompanyListFilter,
  type CompanySortDir,
  type CompanySortKey,
  companyHref,
  companyInsights,
  companyOpenProjects,
  companyOpenTickets,
  companyRosterMetrics,
  filterCompanyRoster,
  ROSTER_PAGE_SIZES,
  rosterManagers,
  rosterPage,
  sortCompanies,
} from "@/lib/company-roster";
import { useAuth } from "@/lib/auth";
import { exportCsv } from "@/lib/pdf";
import { useAppStore } from "@/lib/store";
import type { CompanyKind, CompanyStatus } from "@/lib/types";

const STATUS_OPTIONS: Array<"all" | CompanyStatus> = ["all", "Active", "Prospect", "Overdue Inv."];

export default function CompaniesPage() {
  const router = useRouter();
  const { user, can } = useAuth();
  const companies = useAppStore((s) => s.companies);
  const projects = useAppStore((s) => s.projects);
  const tickets = useAppStore((s) => s.tickets);
  const recentlyViewed = useAppStore((s) => s.recentlyViewed);
  const updateCompany = useAppStore((s) => s.updateCompany);
  const [scope, setScope] = useState<"chip" | "book">("chip");
  const [chip, setChip] = useState<CompanyListFilter>(COMPANY_LIST_FILTERS[0]);
  const [kind, setKind] = useState<"all" | CompanyKind>("all");
  const [status, setStatus] = useState<"all" | CompanyStatus>("Active");
  const [manager, setManager] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: CompanySortKey; dir: CompanySortDir }>({ key: "name", dir: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [createCompanyId, setCreateCompanyId] = useState<string | undefined>();
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);

  const metrics = useMemo(
    () => companyRosterMetrics(companies, projects, tickets),
    [companies, projects, tickets],
  );
  const insights = useMemo(() => companyInsights(companies), [companies]);
  const managers = useMemo(() => rosterManagers(companies), [companies]);
  const counts = useMemo(() => {
    const map = new Map<string, { projects: number; tickets: number }>();
    for (const company of companies) {
      map.set(company.id, {
        projects: companyOpenProjects(company, projects),
        tickets: companyOpenTickets(company, tickets),
      });
    }
    return map;
  }, [companies, projects, tickets]);

  const rows = useMemo(() => {
    const filtered = filterCompanyRoster(companies, {
      scope,
      chip,
      kind,
      status,
      manager,
      search,
      userName: user?.name,
    });
    return sortCompanies(filtered, sort.key, sort.dir, counts);
  }, [chip, companies, counts, kind, manager, scope, search, sort.dir, sort.key, status, user?.name]);

  const pager = rosterPage(rows.length, page, pageSize);
  const visible = rows.slice(pager.start, pager.end);
  const recentCompanies = recentlyViewed.filter((item) => item.type === "company").slice(0, 5);

  function chooseChip(next: CompanyListFilter) {
    setScope("chip");
    setChip(next);
    setPage(1);
    if (next === "All Active Companies") setStatus("Active");
    else if (next === "Prospects") setStatus("Prospect");
    else setStatus("all");
    if (next === "Recently Created") setSort({ key: "created", dir: "desc" });
    else setSort((current) => (current.key === "created" ? { key: "name", dir: "asc" } : current));
  }

  function showBook() {
    setScope("book");
    setKind("all");
    setStatus("all");
    setManager("all");
    setSearch("");
    setPage(1);
  }

  function showActive() {
    setKind("all");
    setManager("all");
    setSearch("");
    chooseChip("All Active Companies");
  }

  function resetFilters() {
    setKind("all");
    setManager("all");
    setSearch("");
    setSort({ key: "name", dir: "asc" });
    chooseChip("All Active Companies");
  }

  function toggleSort(key: CompanySortKey) {
    setPage(1);
    setSort((current) => {
      if (current.key === key) return { key, dir: current.dir === "asc" ? "desc" : "asc" };
      const dir: CompanySortDir = key === "name" ? "asc" : "desc";
      return { key, dir };
    });
  }

  function openCreate(kindName: CreateKind, companyId?: string) {
    setCreateCompanyId(companyId);
    setCreateKind(kindName);
    setMenu(null);
  }

  return (
    <div className="companies-roster fade-in">
      <PageHeader
        title="Companies"
        subtitle="Agencies, clients, consultants, and contractors on one roster."
        actions={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                exportCsv(
                  "companies.csv",
                  rows.map((company) => ({
                    name: company.name,
                    kind: companyKindOf(company),
                    status: company.status,
                    manager: company.accountManager,
                    projects: counts.get(company.id)?.projects ?? company.openProjects,
                    tickets: counts.get(company.id)?.tickets ?? company.openTickets,
                    lastActivity: company.lastActivity,
                  })),
                )
              }
            >
              <Download size={15} />
              Export CSV
            </button>
            <IfCan cap="create_company">
              <button type="button" className="btn btn-primary" onClick={() => openCreate("company")}>
                <Plus size={16} /> New Company
              </button>
            </IfCan>
          </>
        }
      />
      <Tabs
        tabs={["Companies", "Contacts"]}
        active="Companies"
        onChange={(value) => {
          if (value === "Contacts") router.push("/app/contacts");
        }}
      />
      <div className="companies-layout">
        <div className="companies-main">
          <div className="companies-kpis">
            <RosterMetric icon={Building2} label="Total Companies" value={metrics.total} onClick={showBook} />
            <RosterMetric icon={CheckCircle2} label="Active Companies" value={metrics.active} onClick={showActive} />
            <RosterMetric icon={FolderKanban} label="Open Projects" value={metrics.openProjects} href="/app/projects" />
            <RosterMetric icon={Ticket} label="Open Tickets" value={metrics.openTickets} href="/app/tickets" />
          </div>
          <FilterChips items={[...COMPANY_LIST_FILTERS]} active={scope === "chip" ? chip : ""} onChange={(value) => chooseChip(value as CompanyListFilter)} />
          <div className="companies-toolbar">
            <div className="companies-filters">
              <FilterSelect label="Kind" value={kind} onChange={(value) => { setKind(value as "all" | CompanyKind); setPage(1); }}>
                <option value="all">All</option>
                {COMPANY_KINDS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </FilterSelect>
              <FilterSelect label="Status" value={status} onChange={(value) => { setStatus(value as "all" | CompanyStatus); setPage(1); }}>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option === "all" ? "All" : option}</option>
                ))}
              </FilterSelect>
              <FilterSelect label="Account Manager" value={manager} onChange={(value) => { setManager(value); setPage(1); }}>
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
              <span className="sr-only">Search companies</span>
              <input
                value={search}
                placeholder="Search companies..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
          <div className="panel companies-sheet">
            <div className="table-wrap">
              <table className="table companies-table">
                <thead>
                  <tr>
                    <SortHeader label="Company" sortKey="name" sort={sort} onSort={toggleSort} />
                    <th>Kind</th>
                    <th>Status</th>
                    <th>Account Manager</th>
                    <SortHeader label="Open Projects" sortKey="projects" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Open Tickets" sortKey="tickets" sort={sort} onSort={toggleSort} />
                    <SortHeader label="Last Activity" sortKey="activity" sort={sort} onSort={toggleSort} />
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length ? visible.map((company) => {
                    const openProjects = counts.get(company.id)?.projects ?? company.openProjects;
                    const openTickets = counts.get(company.id)?.tickets ?? company.openTickets;
                    return (
                      <tr key={company.id}>
                        <td>
                          <Link href={companyHref(company.id)} className="roster-company">
                            <Avatar initials={company.initials || "?"} name={company.name} size={32} />
                            <span title={company.name}>{company.name}</span>
                          </Link>
                        </td>
                        <td>{companyKindOf(company)}</td>
                        <td>
                          <StatusPill tone={statusTone(company.status)}>{company.status}</StatusPill>
                        </td>
                        <td>{company.accountManager.trim() || "-"}</td>
                        <td className="tabular-nums">{openProjects}</td>
                        <td className="tabular-nums">{openTickets}</td>
                        <td className="roster-muted">{company.lastActivity.trim() || "-"}</td>
                        <td className="row-actions text-right">
                          <button
                            type="button"
                            className="icon-btn row-icon"
                            aria-label={`Actions for ${company.name}`}
                            aria-haspopup="menu"
                            aria-expanded={menu?.id === company.id}
                            onClick={(event) => {
                              const el = event.currentTarget;
                              setMenu((current) => (current?.id === company.id ? null : { id: company.id, el }));
                            }}
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          <RowMenu
                            open={menu?.id === company.id}
                            anchor={menu?.id === company.id ? menu.el : null}
                            onClose={() => setMenu(null)}
                          >
                            <button type="button" role="menuitem" onClick={() => router.push(companyHref(company.id))}>Open company</button>
                            <button type="button" role="menuitem" onClick={() => router.push(companyHref(company.id, "Contacts"))}>Contacts</button>
                            <button type="button" role="menuitem" onClick={() => router.push(companyHref(company.id, "Work"))}>Work</button>
                            <button type="button" role="menuitem" onClick={() => router.push(companyHref(company.id, "Billing"))}>Billing</button>
                            {can("create_project") ? (
                              <button type="button" role="menuitem" onClick={() => openCreate("project", company.id)}>New project</button>
                            ) : null}
                            {can("create_contact") ? (
                              <button type="button" role="menuitem" onClick={() => openCreate("contact", company.id)}>New contact</button>
                            ) : null}
                            {can("edit_company") ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  updateCompany(company.id, { favorite: !company.favorite });
                                  setMenu(null);
                                }}
                              >
                                {company.favorite ? "Remove favorite" : "Favorite"}
                              </button>
                            ) : null}
                          </RowMenu>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={8} className="roster-empty">No companies match these filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="roster-pager">
              <p>
                {rows.length
                  ? `Showing ${pager.start + 1}-${pager.end} of ${rows.length} companies`
                  : "Showing 0 companies"}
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
                <div className="roster-pages" role="navigation" aria-label="Company pages">
                  <button type="button" aria-label="Previous page" disabled={pager.current <= 1} onClick={() => setPage(pager.current - 1)}>
                    <ChevronRight size={14} className="roster-prev" />
                  </button>
                  <span aria-current="page">{pager.current}</span>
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
            {recentCompanies.length ? (
              <ul className="roster-links">
                {recentCompanies.map((item) => {
                  const company = companies.find((row) => row.id === item.id);
                  return (
                    <li key={item.id}>
                      <Link href={companyHref(item.id)}>
                        <Avatar initials={company?.initials || "?"} name={item.label} size={28} />
                        <span>{item.label}</span>
                        <ChevronRight size={14} aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="roster-note">Companies you open show up here.</p>
            )}
          </section>
          <section className="panel roster-card">
            <h2>Shortcuts</h2>
            <ul className="roster-links">
              <li>
                <Link href="/app/billing">
                  <ShortcutIcon icon={FileText} />
                  <span>Company Invoices</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link href="/app/reports">
                  <ShortcutIcon icon={LayoutGrid} />
                  <span>Companies Dashboard</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link href="/app/timesheets">
                  <ShortcutIcon icon={Clock3} />
                  <span>Company Timesheet Overview</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => chooseChip("Managed By Me")}>
                  <ShortcutIcon icon={UserRound} />
                  <span>Managed by Me</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </section>
          <section className="panel roster-card">
            <h2>Company Insights</h2>
            <div className="roster-insights">
              <CompanyDonut total={metrics.total} parts={insights} />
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
          </section>
        </aside>
      </div>
      <CreateForms
        kind={createKind}
        defaults={createCompanyId ? { companyId: createCompanyId } : undefined}
        onClose={() => {
          setCreateKind(null);
          setCreateCompanyId(undefined);
        }}
      />
    </div>
  );
}

function RosterMetric({
  icon: Icon,
  label,
  value,
  onClick,
  href,
}: {
  icon: typeof Building2;
  label: string;
  value: number;
  onClick?: () => void;
  href?: string;
}) {
  const body = (
    <>
      <span className="roster-metric-icon"><Icon size={18} /></span>
      <span className="roster-metric-copy">
        <span className="roster-metric-label">{label}</span>
        <span className="roster-metric-value">{value}</span>
      </span>
    </>
  );
  if (href) {
    return (
      <Link className="roster-metric" href={href}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className="roster-metric" onClick={onClick}>
      {body}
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
  sortKey: CompanySortKey;
  sort: { key: CompanySortKey; dir: CompanySortDir };
  onSort: (key: CompanySortKey) => void;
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

function ShortcutIcon({ icon: Icon }: { icon: typeof Building2 }) {
  return (
    <span className="roster-shortcut-icon">
      <Icon size={15} />
    </span>
  );
}

function CompanyDonut({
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
    <svg viewBox="0 0 100 100" className="roster-donut" role="img" aria-label={`${total} companies by kind`}>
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
      <text x="50" y="62" textAnchor="middle" className="roster-donut-label">Companies</text>
    </svg>
  );
}
