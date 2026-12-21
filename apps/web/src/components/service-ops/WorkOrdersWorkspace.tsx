"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, LayoutGrid, List, Table2 } from "lucide-react";
import { PageHeader, StatusPill, TextInput, TextSelect, statusTone } from "@/components/ui";
import { WorkOrderEditor } from "@/components/service-ops/WorkOrderEditor";
import { useAuth } from "@/lib/auth";
import {
  WORK_ORDER_PRIORITIES,
  formatVisitWhen,
  isOpenWorkOrder,
  workOrderCrew,
  workOrderNumber,
  workOrderStatusLabel,
  type WorkOrder,
  type WorkOrderPriority,
  type WorkOrderStatus,
} from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";

type ViewMode = "list" | "table" | "grid";
type SortKey = "Scheduled Date" | "Title" | "Priority";

const PAGE_SIZE = 8;
const STATUS_FILTERS: Array<WorkOrderStatus | "All Statuses" | "Critical"> = [
  "All Statuses",
  "Scheduled",
  "In progress",
  "Pending approval",
  "Completed",
  "Critical",
];

export function WorkOrdersWorkspace() {
  const { user } = useAuth();
  const workOrders = useAppStore((s) => s.workOrders);
  const projects = useAppStore((s) => s.projects);
  const invoices = useAppStore((s) => s.invoices);
  const companies = useAppStore((s) => s.companies);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("All Statuses");
  const [priority, setPriority] = useState<WorkOrderPriority | "All Priorities">("All Priorities");
  const [sort, setSort] = useState<SortKey>("Scheduled Date");
  const [customer, setCustomer] = useState("All customers");
  const [more, setMore] = useState(false);
  const [view, setView] = useState<ViewMode>("list");
  const [page, setPage] = useState(1);
  const [hint, setHint] = useState<string | null>(null);

  const mineOnly = user?.role === "staff";
  const scoped = useMemo(() => {
    const rows = workOrders.filter((order) => order.status !== "Cancelled");
    if (!mineOnly || !user?.name) return rows;
    return rows.filter((order) => workOrderCrew(order).includes(user.name));
  }, [workOrders, mineOnly, user?.name]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = scoped.filter((order) => {
      const haystack = `${order.title} ${order.companyName} ${workOrderNumber(order)}`.toLowerCase();
      if (needle && !haystack.includes(needle)) return false;
      if (status === "Critical" && !(order.priority === "Critical" && isOpenWorkOrder(order.status))) return false;
      if (status !== "All Statuses" && status !== "Critical" && order.status !== status) return false;
      if (priority !== "All Priorities" && order.priority !== priority) return false;
      if (customer !== "All customers" && order.companyName !== customer) return false;
      return true;
    });
    const priorityRank: Record<WorkOrderPriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return rows.sort((a, b) => {
      if (sort === "Title") return a.title.localeCompare(b.title);
      if (sort === "Priority") return priorityRank[a.priority] - priorityRank[b.priority];
      return `${a.scheduled}${a.scheduledTime ?? ""}`.localeCompare(`${b.scheduled}${b.scheduledTime ?? ""}`);
    });
  }, [scoped, query, status, priority, customer, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const start = filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(filtered.length, current * PAGE_SIZE);

  const cards = [
    { label: "Total", value: scoped.length, measure: mineOnly ? "Visits assigned to you." : "Every visit in this company." },
    { label: "Scheduled", value: scoped.filter((order) => order.status === "Scheduled").length, measure: "Visits whose status is scheduled." },
    { label: "In progress", value: scoped.filter((order) => order.status === "In progress").length, measure: "Visits whose status is in progress." },
    { label: "Completed", value: scoped.filter((order) => order.status === "Completed").length, measure: "Visits whose status is completed." },
    {
      label: "Critical in loaded records",
      value: scoped.filter((order) => order.priority === "Critical" && isOpenWorkOrder(order.status)).length,
      measure: "Visits whose priority is critical and whose status is not completed or cancelled.",
    },
  ];

  function exportRows() {
    if (!filtered.length) return;
    const header = ["Number", "Title", "Customer", "Project", "When", "Status", "Priority", "Location"];
    const lines = filtered.map((order, index) =>
      [
        workOrderNumber(order, index),
        order.title,
        order.companyName,
        projects.find((project) => project.id === order.projectId)?.name ?? "",
        formatVisitWhen(order.scheduled, order.scheduledTime),
        workOrderStatusLabel(order.status),
        order.priority,
        order.location ?? "",
      ]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "work-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fade-in service-ops">
      <PageHeader
        title="Work Orders"
        subtitle={mineOnly ? "Jobs assigned to you" : "Manage field work and scheduling"}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
            New Work Order
          </button>
        }
      />

      <div className="wo-kpis">
        {cards.map((card) => (
          <button
            key={card.label}
            type="button"
            className="panel wo-kpi"
            onClick={() => {
              if (card.label === "Scheduled") setStatus("Scheduled");
              if (card.label === "In progress") setStatus("In progress");
              if (card.label === "Completed") setStatus("Completed");
              if (card.label === "Critical in loaded records") setStatus("Critical");
              if (card.label === "Total") setStatus("All Statuses");
              setPage(1);
            }}
          >
            <span>
              {card.label}
              <i
                aria-label={`How ${card.label} is measured`}
                onClick={(event) => {
                  event.stopPropagation();
                  setHint(hint === card.label ? null : card.label);
                }}
              >
                i
              </i>
            </span>
            <strong>{card.value}</strong>
            {hint === card.label ? <em>{card.measure}</em> : null}
          </button>
        ))}
      </div>

      <div className="wo-toolbar">
        <TextInput value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search by title or customer..." />
        <TextSelect value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
          {STATUS_FILTERS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </TextSelect>
        <TextSelect value={priority} onChange={(e) => { setPriority(e.target.value as typeof priority); setPage(1); }}>
          <option>All Priorities</option>
          {WORK_ORDER_PRIORITIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </TextSelect>
        <TextSelect value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option>Scheduled Date</option>
          <option>Title</option>
          <option>Priority</option>
        </TextSelect>
        <button type="button" className="btn btn-ghost" aria-label="More filters" onClick={() => setMore((value) => !value)}>
          More filters
        </button>
        <button type="button" className="icon-btn" aria-label="Export" onClick={exportRows} disabled={!filtered.length} title={filtered.length ? "Export" : "Nothing to export"}>
          <Download size={16} />
        </button>
        <div className="wo-views">
          <button type="button" aria-label="list view" className={view === "list" ? "active" : ""} onClick={() => setView("list")}>
            <List size={16} />
          </button>
          <button type="button" aria-label="table view" className={view === "table" ? "active" : ""} onClick={() => setView("table")}>
            <Table2 size={16} />
          </button>
          <button type="button" aria-label="grid view" className={view === "grid" ? "active" : ""} onClick={() => setView("grid")}>
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {more ? (
        <div className="panel wo-more">
          <label>
            Customer
            <TextSelect value={customer} onChange={(e) => { setCustomer(e.target.value); setPage(1); }}>
              <option>All customers</option>
              {companies.map((company) => (
                <option key={company.id}>{company.name}</option>
              ))}
            </TextSelect>
          </label>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setCustomer("All customers");
              setStatus("All Statuses");
              setPriority("All Priorities");
              setQuery("");
              setPage(1);
            }}
          >
            Clear filters
          </button>
        </div>
      ) : null}

      <p className="wo-count">
        Showing {start} to {end} of {filtered.length} work orders
      </p>

      {!filtered.length ? (
        <div className="panel empty-panel">
          <strong>No work orders found</strong>
          <span>Create a visit, or clear the filters to see the schedule again.</span>
        </div>
      ) : view === "table" ? (
        <div className="panel overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Customer</th>
                <th>When</th>
                <th>Status</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((order, index) => (
                <tr key={order.id}>
                  <td>
                    <Link href={`/app/work-orders/view/?id=${order.id}`} className="font-medium">
                      {workOrderNumber(order, index)} · {order.title}
                    </Link>
                    <div className="text-xs text-[var(--color-muted)]">
                      {projects.find((project) => project.id === order.projectId)?.name || invoices.find((invoice) => invoice.id === order.invoiceId)?.number || ""}
                    </div>
                  </td>
                  <td>{order.companyName}</td>
                  <td>{formatVisitWhen(order.scheduled, order.scheduledTime)}</td>
                  <td>
                    <StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>
                  </td>
                  <td>
                    <StatusPill tone={statusTone(order.priority)}>{order.priority}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={view === "grid" ? "wo-grid" : "wo-list"}>
          {slice.map((order, index) => (
            <WorkOrderCard
              key={order.id}
              order={order}
              index={index}
              projectName={projects.find((project) => project.id === order.projectId)?.name}
              invoiceNumber={invoices.find((invoice) => invoice.id === order.invoiceId)?.number}
            />
          ))}
        </div>
      )}

      {filtered.length ? (
        <div className="wo-pager">
          <span>
            Showing {start} to {end} of {filtered.length}
          </span>
          <div>
            <button type="button" className="btn btn-ghost" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              Previous
            </button>
            <span>{current}</span>
            <button type="button" className="btn btn-ghost" disabled={current >= pages} onClick={() => setPage(current + 1)}>
              Next
            </button>
          </div>
        </div>
      ) : null}

      <WorkOrderEditor open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function WorkOrderCard({
  order,
  index,
  projectName,
  invoiceNumber,
}: {
  order: WorkOrder;
  index: number;
  projectName?: string;
  invoiceNumber?: string;
}) {
  return (
    <Link href={`/app/work-orders/view/?id=${order.id}`} className="panel wo-card">
      <div className="wo-card-top">
        <span>{workOrderNumber(order, index)}</span>
        <span className="flex gap-2">
          <StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>
          <StatusPill tone={statusTone(order.priority)}>{order.priority}</StatusPill>
        </span>
      </div>
      <strong>{order.title}</strong>
      <span>{order.companyName}</span>
      {invoiceNumber ? <em>{invoiceNumber}</em> : null}
      {projectName ? <em>{projectName}</em> : null}
      <small>{formatVisitWhen(order.scheduled, order.scheduledTime)}</small>
      <small>{order.location || "No location"}</small>
      {order.status === "Completed" ? <small className="wo-done">Completed</small> : null}
    </Link>
  );
}
