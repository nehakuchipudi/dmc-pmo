"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Field, Modal, PageHeader, StatusPill, TextInput, TextSelect, TextTextarea, statusTone } from "@/components/ui";
import { WorkOrderEditor } from "@/components/service-ops/WorkOrderEditor";
import { useAuth } from "@/lib/auth";
import { invoiceViewHref, projectWorkspaceHref } from "@/lib/project-tabs";
import { formatDisplayDate, moneyExact } from "@/lib/seed";
import {
  formatVisitWhen,
  workOrderActions,
  workOrderCrew,
  workOrderNumber,
  workOrderStatusLabel,
} from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";
import { buildJourneyJobs, journeyCounts, journeyStageCopy } from "@/lib/work-journey";

const STAGES = [
  {
    key: "quotes",
    step: "01",
    title: "Quote",
    detail: "The price the customer answers. An approved quote opens the project.",
    href: "/app/quotes",
    measure: "Quotes on the jobs you can see, except rejected quotes.",
  },
  {
    key: "projects",
    step: "02",
    title: "Project",
    detail: "Holds the customer, the budget, the team, the tasks, and every visit.",
    href: "/app/projects",
    measure: "Jobs that have a project.",
  },
  {
    key: "workOrders",
    step: "03",
    title: "Work order",
    detail: "One scheduled visit. It can belong to a project or stand on its own.",
    href: "/app/work-orders",
    measure: "Work orders that are not cancelled.",
  },
  {
    key: "approvals",
    step: "04",
    title: "Approval",
    detail: "A supervisor signs off finished work before it is billed.",
    href: "/app/approvals",
    measure: "Work orders waiting for a supervisor.",
  },
  {
    key: "invoices",
    step: "05",
    title: "Invoice",
    detail: "Comes from a completed work order. The customer pays that bill.",
    href: "/app/billing",
    measure: "Invoices on the jobs you can see, in any status.",
  },
] as const;

export function WorkJourneyWorkspace() {
  const { user, can } = useAuth();
  const params = useSearchParams();
  const opportunities = useAppStore((s) => s.opportunities);
  const projects = useAppStore((s) => s.projects);
  const tasks = useAppStore((s) => s.tasks);
  const workOrders = useAppStore((s) => s.workOrders);
  const invoices = useAppStore((s) => s.invoices);
  const companies = useAppStore((s) => s.companies);
  const recurringServices = useAppStore((s) => s.recurringServices);
  const createProject = useAppStore((s) => s.createProject);
  const updateProject = useAppStore((s) => s.updateProject);
  const setProjectStatus = useAppStore((s) => s.setProjectStatus);
  const updateWorkOrder = useAppStore((s) => s.updateWorkOrder);
  const createInvoiceDraft = useAppStore((s) => s.createInvoiceDraft);
  const advanceOpportunity = useAppStore((s) => s.advanceOpportunity);

  const jobs = useMemo(
    () => buildJourneyJobs({ opportunities, projects, tasks, workOrders, invoices }),
    [opportunities, projects, tasks, workOrders, invoices],
  );
  const counts = useMemo(
    () => journeyCounts({ opportunities, projects, tasks, workOrders, invoices }),
    [opportunities, projects, tasks, workOrders, invoices],
  );
  const requested = params.get("job");
  const [selectedId, setSelectedId] = useState(requested ?? "");
  const selected = jobs.find((job) => job.id === selectedId) ?? jobs[0];
  const [projectOpen, setProjectOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [finishNote, setFinishNote] = useState<Record<string, string>>({});

  const stages = journeyStageCopy(
    selected ?? {
      id: "",
      title: "",
      companyId: "",
      companyName: "",
      focus: "On the schedule",
      tasks: [],
      orders: [],
      invoices: [],
    },
  );

  return (
    <div className="fade-in service-ops">
      <PageHeader
        kicker={companies[0] ? undefined : undefined}
        title="Work Journey"
        subtitle="One customer job moves from the quote to the project, the tasks, the work orders, and the invoices."
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={() => setProjectOpen(true)}>
              New project
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setOrderOpen(true)}>
              New work order
            </button>
          </>
        }
      />

      <div className="journey-stages">
        {STAGES.map((stage) => (
          <article key={stage.key} className="panel journey-stage">
            <div className="journey-stage-top">
              <span>
                {stage.step} · {counts[stage.key]} live
              </span>
              <MeasureHint label={stage.title} detail={stage.measure} />
            </div>
            <h2>{stage.title}</h2>
            <p>{stage.detail}</p>
            <Link href={stage.href}>Open module</Link>
          </article>
        ))}
      </div>

      <p className="journey-lead">
        The customer journey names every record on the job. A quote becomes the project. Tasks plan the work. Work orders are the visits. A completed visit becomes the invoice.
      </p>

      {!jobs.length ? (
        <div className="panel empty-panel">
          <strong>No jobs in this company yet</strong>
          <span>Create a project or a quote, then add the visits that carry the work.</span>
        </div>
      ) : (
        <div className="journey-layout">
          <div className="journey-jobs">
            {jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                className={selected?.id === job.id ? "journey-job active" : "journey-job"}
                onClick={() => setSelectedId(job.id)}
              >
                <strong>{job.title}</strong>
                <span>{job.companyName}</span>
                <em>{job.focus}</em>
              </button>
            ))}
          </div>

          {selected ? (
            <section className="panel journey-detail">
              <div className="journey-detail-head">
                <div>
                  <h2>{selected.title}</h2>
                  <p>
                    {selected.companyName} · {selected.focus}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.project && selected.project.status !== "Completed" ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => selected.project && setProjectStatus(selected.project.id, "Completed")}
                    >
                      Complete project
                    </button>
                  ) : null}
                  <button type="button" className="btn btn-primary" onClick={() => setOrderOpen(true)}>
                    Add a visit
                  </button>
                </div>
              </div>

              <div className="journey-steps">
                {(
                  [
                    ["Quote", stages.quote],
                    ["Project", stages.project],
                    ["Work order", stages.workOrder],
                    ["Approval", stages.approval],
                    ["Invoice", stages.invoice],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <strong>{label}</strong>
                    <span>{value}</span>
                  </div>
                ))}
              </div>

              <div className="journey-block">
                <h3>Customer journey</h3>
                <p>Quote, project, tasks, work orders, and invoices on this job.</p>
                <div className="journey-records">
                  <RecordCard title="1 · Quote" detail="The price the customer answers">
                    {selected.quote ? (
                      <>
                        <strong>{selected.quote.name}</strong>
                        <StatusPill tone={statusTone(selected.quote.stage)}>{selected.quote.stage}</StatusPill>
                        <Link href="/app/quotes">Open quote</Link>
                        {!selected.project && selected.quote.stage !== "Won" ? (
                          <button type="button" className="btn btn-ghost text-sm" onClick={() => advanceOpportunity(selected.quote!.id)}>
                            Create project
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <span>None on this job yet</span>
                    )}
                  </RecordCard>
                  <RecordCard title="2 · Project" detail="Holds the customer, the budget, and the team">
                    {selected.project ? (
                      <>
                        <strong>{selected.project.name}</strong>
                        <span>{selected.project.companyName}</span>
                        <StatusPill tone={statusTone(selected.project.status)}>{selected.project.status}</StatusPill>
                      </>
                    ) : (
                      <span>None on this job yet</span>
                    )}
                  </RecordCard>
                  <RecordCard title="3 · Tasks" detail={stages.taskProgress}>
                    {selected.tasks.length ? (
                      selected.tasks.map((task) => (
                        <div key={task.id} className="journey-line">
                          <span>
                            {task.name}
                            <small>{task.assignee || "Unassigned"}</small>
                          </span>
                          <StatusPill tone={statusTone(task.status)}>{task.status}</StatusPill>
                        </div>
                      ))
                    ) : (
                      <span>None on this job yet</span>
                    )}
                  </RecordCard>
                  <RecordCard title="4 · Work orders" detail="Visits that carry out the project">
                    {selected.orders.length ? (
                      selected.orders.map((order, index) => (
                        <div key={order.id} className="journey-line">
                          <span>
                            {workOrderNumber(order, index)}
                            <small>{order.title}</small>
                          </span>
                          <StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>
                        </div>
                      ))
                    ) : (
                      <span>None on this job yet</span>
                    )}
                  </RecordCard>
                  <RecordCard title="5 · Invoices" detail="Bills sent from a completed visit">
                    {selected.invoices.length ? (
                      selected.invoices.map((invoice) => (
                        <div key={invoice.id} className="journey-line">
                          <span>
                            {invoice.number}
                            <small>{invoice.status}</small>
                          </span>
                          <Link href={invoiceViewHref(invoice.id, "/app/work-journey")}>View invoices</Link>
                        </div>
                      ))
                    ) : (
                      <span>None on this job yet</span>
                    )}
                  </RecordCard>
                </div>
              </div>

              {selected.quote ? (
                <div className="journey-block">
                  <h3>Quote · feeds the project budget</h3>
                  <p>
                    {selected.quote.name} · {selected.quote.stage}
                  </p>
                  <Link href="/app/quotes">Open quote</Link>
                </div>
              ) : null}

              {selected.project ? (
                <div className="journey-block">
                  <h3>Project · owns the visits below</h3>
                  <div className="journey-line">
                    <span>
                      <strong>{selected.project.name}</strong>
                      <small>
                        {selected.project.location || "No location"} · {formatDisplayDate(selected.project.start)} to {formatDisplayDate(selected.project.due)}
                      </small>
                    </span>
                    <StatusPill tone={statusTone(selected.project.status)}>{selected.project.status}</StatusPill>
                  </div>
                  <Link href={projectWorkspaceHref(selected.project.id)}>Open project</Link>
                </div>
              ) : (
                <div className="journey-block">
                  <h3>Create a project</h3>
                  <p>A project is the home for the customer, the budget, and later visits.</p>
                </div>
              )}

              {selected.tasks.length ? (
                <div className="journey-block">
                  <h3>Tasks · planned on the project and carried out by the visits</h3>
                  {selected.tasks.map((task) => (
                    <div key={task.id} className="journey-line">
                      <span>
                        {task.name} · {task.assignee || "Unassigned"}
                      </span>
                      <StatusPill tone={statusTone(task.status)}>{task.status}</StatusPill>
                    </div>
                  ))}
                </div>
              ) : null}

              {selected.orders.map((order, index) => {
                const project = selected.project;
                const recurring = recurringServices.find((row) => row.id === order.recurringServiceId);
                const invoice = invoices.find((row) => row.id === order.invoiceId);
                return (
                  <div key={order.id} className="journey-block">
                    <h3>{project ? "Work order · scheduled from this project" : "Work order · not on a project"}</h3>
                    <div className="journey-line">
                      <span>
                        <strong>
                          {workOrderNumber(order, index)} · {order.title}
                        </strong>
                        <small>
                          {formatVisitWhen(order.scheduled, order.scheduledTime)} · {order.location || order.companyName} · {workOrderCrew(order).join(", ") || "Unassigned"}
                        </small>
                      </span>
                      <StatusPill tone={statusTone(order.status)}>{workOrderStatusLabel(order.status)}</StatusPill>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link className="btn btn-ghost text-sm" href={`/app/work-orders/view/?id=${order.id}`}>
                        Open work order
                      </Link>
                      {workOrderActions(order.status)
                        .filter((action) => !action.manage || can("manage_service_ops"))
                        .map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            className={action.label === "Approve" ? "btn btn-primary text-sm" : "btn btn-ghost text-sm"}
                            onClick={() =>
                              updateWorkOrder(order.id, {
                                status: action.next,
                                completionNotes: action.next === "Pending approval" ? finishNote[order.id] || order.completionNotes : order.completionNotes,
                              })
                            }
                          >
                            {action.label}
                          </button>
                        ))}
                    </div>
                    {order.status === "In progress" || order.status === "Sent back" ? (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <TextInput
                          value={finishNote[order.id] ?? order.completionNotes ?? ""}
                          onChange={(e) => setFinishNote((current) => ({ ...current, [order.id]: e.target.value }))}
                          placeholder="What was finished?"
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() =>
                            updateWorkOrder(order.id, {
                              status: order.approver ? "Pending approval" : "Completed",
                              completionNotes: finishNote[order.id] ?? order.completionNotes ?? "",
                            })
                          }
                        >
                          {order.approver ? "Submit for approval" : "Mark complete"}
                        </button>
                      </div>
                    ) : null}
                    {order.status === "Completed" ? (
                      <div className="mt-3">
                        {invoice ? (
                          <>
                            <h3>Invoice · billed from this work order</h3>
                            <p>
                              {invoice.number} · due {formatDisplayDate(invoice.due)}
                            </p>
                            <p>
                              {order.title} {moneyExact(invoice.amount)}
                            </p>
                            <p>
                              Total {moneyExact(invoice.amount)} · {invoice.status}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-3">
                              <Link href={invoiceViewHref(invoice.id, "/app/work-journey")}>View invoices</Link>
                              <Link href={invoiceViewHref(invoice.id, "/app/work-journey")}>Record payment</Link>
                            </div>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              const id = createInvoiceDraft(order.companyId, {
                                projectId: order.projectId,
                                title: order.title,
                                description: order.completionNotes || order.title,
                              });
                              if (id) updateWorkOrder(order.id, { invoiceId: id });
                            }}
                          >
                            Create invoice
                          </button>
                        )}
                      </div>
                    ) : null}
                    {recurring ? (
                      <p className="mt-3 text-sm text-[var(--color-muted)]">
                        Repeats as {recurring.title} · <Link href="/app/recurring-services">Recurring services</Link>
                      </p>
                    ) : null}
                  </div>
                );
              })}

              {!selected.orders.length ? (
                <p className="journey-lead">This job has no visit yet. Add a work order and it will show up on the schedule.</p>
              ) : null}
            </section>
          ) : null}
        </div>
      )}

      <ProjectDialog
        open={projectOpen}
        companies={companies}
        manager={user?.name ?? ""}
        onClose={() => setProjectOpen(false)}
        onCreate={(input) => {
          const id = createProject({
            name: input.name,
            companyId: input.companyId,
            manager: user?.name ?? "Unassigned",
            start: input.start,
            due: input.due,
            budgetHours: Math.max(1, Math.round(input.budget / 180) || 40),
            description: input.description,
            location: input.location,
            status: "Active",
          });
          if (id) {
            updateProject(id, { budgetAmount: input.budget, location: input.location, description: input.description });
            setSelectedId(`project:${id}`);
          }
          setProjectOpen(false);
        }}
      />
      <WorkOrderEditor
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        projectId={selected?.project?.id}
        companyId={selected?.companyId}
      />
    </div>
  );
}

function MeasureHint({ label, detail }: { label: string; detail: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="measure-hint">
      <button type="button" aria-label={`How ${label} is measured`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        i
      </button>
      {open ? <span>{detail}</span> : null}
    </span>
  );
}

function RecordCard({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <article className="journey-record">
      <h4>{title}</h4>
      <p>{detail}</p>
      <div>{children}</div>
    </article>
  );
}

function ProjectDialog({
  open,
  companies,
  manager,
  onClose,
  onCreate,
}: {
  open: boolean;
  companies: { id: string; name: string }[];
  manager: string;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    companyId: string;
    start: string;
    due: string;
    budget: number;
    location: string;
    description: string;
  }) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [start, setStart] = useState(today);
  const [due, setDue] = useState(today);
  const [budget, setBudget] = useState("0");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  return (
    <Modal open={open} title="Create a project" onClose={onClose}>
      <p className="mb-3 text-sm text-[var(--color-muted)]">A project is the home for the customer, the budget, and later visits.</p>
      <Field label="Project name" required>
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Lobby lamp replacement" />
      </Field>
      <Field label="Customer" required>
        <TextSelect value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
          <option value="">Select a customer</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </TextSelect>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Starts" required>
          <TextInput type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Target end" required>
          <TextInput type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <Field label="Budget">
          <TextInput type="number" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </Field>
        <Field label="Location">
          <TextInput value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Site address" />
        </Field>
      </div>
      <Field label="What is included">
        <TextTextarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <p className="sr-only">{manager}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            if (!name.trim() || !companyId) return;
            onCreate({ name, companyId, start, due, budget: Number(budget) || 0, location, description });
            setName("");
          }}
        >
          Create project
        </button>
      </div>
    </Modal>
  );
}
