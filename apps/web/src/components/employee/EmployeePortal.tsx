"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, CalendarDays, CheckSquare, ChevronRight, Clock3, Inbox, ListTodo, LogIn, LogOut, Receipt, Ticket, Timer, Zap, type LucideIcon } from "lucide-react";
import { CreateForms, type CreateKind } from "@/components/CreateForms";
import { Avatar, Field, Modal, PageHeader, StatusPill, Tabs, TextInput, statusTone } from "@/components/ui";
import { roleLabel, useAuth } from "@/lib/auth";
import {
  firmAnnouncements,
  isPortalTab,
  loggedWeekHours,
  memberManager,
  mineTasks,
  mineTickets,
  mineWorkOrders,
  openPersonalTodos,
  personalTodosDueBetween,
  personalTodosDueOn,
  PORTAL_TABS,
  portalAnnouncements,
  portalAssignments,
  portalRequests,
  postedAgo,
  requestLabel,
  saveEmployeeRequest,
  todosForOwner,
  weekHoursByDay,
  weekHoursTotal,
  type PortalTab,
} from "@/lib/employee-portal";
import { clockHours } from "@/lib/service-ops";
import { formatDisplayDate, money } from "@/lib/seed";
import { useAppStore } from "@/lib/store";
import { formatWeekRange, startOfWeek, todayIso, weekDays } from "@/lib/timesheet";

function PortalMetric({
  icon: Icon,
  label,
  value,
  hint,
  href,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint: string;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="portal-metric-icon" aria-hidden="true">
        <Icon size={16} strokeWidth={1.75} />
      </span>
      <span className="portal-metric-copy">
        <span className="portal-metric-label">{label}</span>
        <span className="portal-metric-value">{value}</span>
        <span className="portal-metric-hint">{hint}</span>
      </span>
    </>
  );
  if (href) return <Link href={href} className="portal-metric">{body}</Link>;
  if (onClick) {
    return (
      <button type="button" className="portal-metric" onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div className="portal-metric">{body}</div>;
}

function PortalHead({ icon: Icon, title, action }: { icon: LucideIcon; title: string; action?: ReactNode }) {
  return (
    <div className="portal-head">
      <h2>
        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
        {title}
      </h2>
      {action}
    </div>
  );
}

function PortalAction({
  icon: Icon,
  label,
  href,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="portal-action-icon" aria-hidden="true">
        <Icon size={15} strokeWidth={1.75} />
      </span>
      <span>{label}</span>
      <ChevronRight size={16} aria-hidden="true" />
    </>
  );
  if (href) return <Link href={href} className="portal-action">{body}</Link>;
  return (
    <button type="button" className="portal-action" onClick={onClick}>
      {body}
    </button>
  );
}

export function EmployeePortal() {
  const { user, can, canSeeFinancials } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const [tab, setTab] = useState<PortalTab>(isPortalTab(requested) ? requested : "My Overview");
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [timeOffOpen, setTimeOffOpen] = useState(false);
  const [requestTick, setRequestTick] = useState(0);
  const name = user?.name ?? "";

  const workOrders = useAppStore((s) => s.workOrders);
  const projects = useAppStore((s) => s.projects);
  const allocations = useAppStore((s) => s.allocations);
  const tasks = useAppStore((s) => s.tasks);
  const tickets = useAppStore((s) => s.tickets);
  const timeEntries = useAppStore((s) => s.timeEntries);
  const expenses = useAppStore((s) => s.expenses);
  const notifications = useAppStore((s) => s.notifications);
  const team = useAppStore((s) => s.team);
  const fieldClocks = useAppStore((s) => s.fieldClocks);
  const clockInField = useAppStore((s) => s.clockInField);
  const clockOutField = useAppStore((s) => s.clockOutField);
  const personalTodos = useAppStore((s) => s.personalTodos);
  const addPersonalTodo = useAppStore((s) => s.addPersonalTodo);
  const setPersonalTodoDone = useAppStore((s) => s.setPersonalTodoDone);
  const deletePersonalTodo = useAppStore((s) => s.deletePersonalTodo);
  const pushToast = useAppStore((s) => s.pushToast);
  const [todoTitle, setTodoTitle] = useState("");
  const [todoDue, setTodoDue] = useState(todayIso());

  useEffect(() => {
    if (isPortalTab(requested)) setTab(requested);
  }, [requested]);

  const member = team.find((row) => row.email.toLowerCase() === (user?.email ?? "").toLowerCase()) ?? team.find((row) => row.name === name);
  const openClock = fieldClocks.find((row) => row.memberName === name && !row.stoppedAt);
  const weekStart = startOfWeek(todayIso());
  const assignments = useMemo(
    () => portalAssignments({ user, projects, allocations, workOrders, tasks, tickets }),
    [user, projects, allocations, workOrders, tasks, tickets],
  );
  const planned = useMemo(() => weekHoursByDay(timeEntries, name, weekStart), [timeEntries, name, weekStart]);
  const plannedTotal = weekHoursTotal(planned);
  const logged = loggedWeekHours(timeEntries, name, weekStart);
  const clockHoursWeek = fieldClocks
    .filter((row) => row.memberName === name && row.startedAt.slice(0, 10) >= weekStart)
    .reduce((sum, row) => sum + (row.hours ?? (row.stoppedAt ? 0 : clockHours(row.startedAt))), 0);
  const timesheetHours = logged || Math.round(clockHoursWeek * 10) / 10;
  const myTasks = mineTasks(tasks, user);
  const myTickets = mineTickets(tickets, user);
  const myJobs = mineWorkOrders(workOrders, user);
  const requests = useMemo(() => {
    void requestTick;
    return portalRequests({ name, expenses });
  }, [name, expenses, requestTick]);
  const pendingRequests = requests.filter((row) => row.status === "Pending").length;
  const approvedRequests = requests.filter((row) => row.status === "Approved").length;
  const announcements = portalAnnouncements(notifications).slice(0, 4);
  const manager = memberManager(team, member);
  const today = todayIso();
  const week = weekDays(weekStart).slice(0, 5);
  const weekEnd = week[4] ?? weekStart;
  const mineTodos = useMemo(
    () => todosForOwner(Array.isArray(personalTodos) ? personalTodos : [], user?.id ?? ""),
    [personalTodos, user?.id],
  );
  const openTodos = openPersonalTodos(mineTodos);
  const dueThisWeek = personalTodosDueBetween(openTodos, weekStart, weekEnd);

  function openTab(next: PortalTab) {
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "My Overview") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `/app/employee/?${qs}` : "/app/employee/", { scroll: false });
  }

  return (
    <div className="employee-portal fade-in">
      <PageHeader
        title="Employee Portal"
        subtitle="Your work, schedule, requests, and key information in one place."
        actions={
          openClock ? (
            <button type="button" className="btn portal-clock" onClick={() => clockOutField(name)}>
              <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
              Clock Out
            </button>
          ) : (
            <button type="button" className="btn portal-clock" onClick={() => clockInField(name)}>
              <LogIn size={15} strokeWidth={1.75} aria-hidden="true" />
              Clock In
            </button>
          )
        }
      />

      <Tabs
        tabs={[...PORTAL_TABS, "Timesheet"]}
        active={tab}
        onChange={(value) => {
          if (value === "Timesheet") {
            router.push("/app/timesheets/?view=Weekly");
            return;
          }
          openTab(value as PortalTab);
        }}
      />

      {tab === "My Overview" ? (
        <>
          <div className="employee-metrics">
            <PortalMetric
              icon={Briefcase}
              label="My Assignments"
              value={assignments.length}
              hint={`${assignments.filter((row) => row.kind === "Project").length} projects · ${assignments.filter((row) => row.kind === "Work order").length} work orders`}
            />
            <PortalMetric
              icon={CalendarDays}
              label="This Week's Schedule"
              value={dueThisWeek.length}
              hint={dueThisWeek.length ? "To-dos due Monday to Friday" : "No to-dos due this week"}
            />
            <PortalMetric
              icon={Clock3}
              label="Timesheet"
              value={`${timesheetHours}h`}
              hint="Logged this week"
              href="/app/timesheets/?view=Weekly"
            />
            <PortalMetric
              icon={Inbox}
              label="My Requests"
              value={pendingRequests}
              hint={pendingRequests ? `${approvedRequests} approved` : "None pending"}
              onClick={() => openTab("My Requests")}
            />
            <PortalMetric
              icon={CheckSquare}
              label="Open Tasks"
              value={myTasks.length || assignments.filter((row) => row.kind === "Task").length}
              hint="Assigned work still open"
            />
            <PortalMetric
              icon={Ticket}
              label="Tickets"
              value={myTickets.length || assignments.filter((row) => row.kind === "Ticket").length}
              hint="Support assigned to you"
            />
          </div>

          <div className="panel portal-card mb-4">
            <PortalHead
              icon={ListTodo}
              title="My To-Do List"
              action={<span className="portal-note">Only you see this list</span>}
            />
            <form
              className="employee-todo-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!user?.id) return;
                const id = addPersonalTodo({ ownerId: user.id, title: todoTitle, due: todoDue });
                if (!id) return;
                setTodoTitle("");
                setTodoDue(today);
              }}
            >
              <TextInput
                aria-label="To-do"
                placeholder="Add a personal to-do..."
                value={todoTitle}
                onChange={(event) => setTodoTitle(event.target.value)}
                required
              />
              <TextInput aria-label="Due date" type="date" value={todoDue} onChange={(event) => setTodoDue(event.target.value)} required />
              <button type="submit" className="btn btn-primary">
                Add
              </button>
            </form>
            {mineTodos.length ? (
              <ul className="employee-todos">
                {[...openTodos].sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title)).concat(mineTodos.filter((row) => row.done)).map((row) => {
                  const overdue = !row.done && row.due < today;
                  return (
                    <li key={row.id} className={row.done ? "is-done" : ""}>
                      <label>
                        <input
                          type="checkbox"
                          checked={row.done}
                          aria-label={row.done ? `Reopen ${row.title}` : `Complete ${row.title}`}
                          onChange={() => user?.id && setPersonalTodoDone(row.id, user.id, !row.done)}
                        />
                        <span>
                          <span className="employee-todo-title">{row.title}</span>
                          <span className="employee-todo-meta">
                            {formatDisplayDate(row.due)}
                            {overdue ? " · Overdue" : ""}
                          </span>
                        </span>
                      </label>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => user?.id && deletePersonalTodo(row.id, user.id)}>
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">Nothing on your list yet. Add a to-do and the day it is due.</p>
            )}
          </div>

          <div className="split-3">
            <div className="panel portal-card">
              <PortalHead
                icon={Briefcase}
                title="My Assignments"
                action={
                  <button type="button" className="portal-link" onClick={() => openTab("My Work")}>
                    View all <ChevronRight size={14} aria-hidden="true" />
                  </button>
                }
              />
              {assignments.length ? (
                assignments.slice(0, 5).map((row) => (
                  <Link key={row.id} href={row.href} className="insight-card block">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold">{row.title}</div>
                        <div className="mt-1 text-sm text-[var(--color-muted)]">
                          {row.kind} · {row.subtitle}
                        </div>
                      </div>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-[var(--color-muted)]">
                  Nothing assigned yet.{" "}
                  <Link href="/app/work-orders" className="font-medium text-[var(--color-navy)]">
                    Open work orders
                  </Link>
                </p>
              )}
            </div>

            <div className="panel portal-card">
              <PortalHead icon={CalendarDays} title="My Schedule" />
              <p className="portal-note mb-3">To-dos due this week ({formatWeekRange(weekStart)})</p>
              <ul className="employee-week-list">
                {week.map((day) => {
                  const items = personalTodosDueOn(openTodos, day);
                  const when = new Date(`${day}T12:00:00`);
                  return (
                    <li key={day}>
                      <div className="employee-week-day">
                        <span>{when.toLocaleDateString("en-US", { weekday: "short" })}</span>
                        <strong>{when.getDate()}</strong>
                      </div>
                      <div className="employee-week-items">
                        {items.length ? (
                          items.map((item) => <span key={item.id}>{item.title}</span>)
                        ) : (
                          <span className="is-empty">None</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="panel portal-card">
              <PortalHead icon={Zap} title="Quick Actions" />
              <PortalAction icon={Clock3} label="Log timesheet" href="/app/timesheets/?view=Weekly" />
              <PortalAction icon={CalendarDays} label="View schedule" href="/app/work-schedule" />
              <PortalAction icon={Inbox} label="Request time off" onClick={() => setTimeOffOpen(true)} />
              {can("create_expense") ? <PortalAction icon={Receipt} label="Submit expense" onClick={() => setCreateKind("expense")} /> : null}
              {can("log_time") ? <PortalAction icon={Timer} label="Log hours" onClick={() => setCreateKind("time")} /> : null}
            </div>
          </div>

          <div className="mt-4 split-2">
            <div className="panel portal-card">
              <PortalHead
                icon={Inbox}
                title="My Requests"
                action={
                  <button type="button" className="portal-link" onClick={() => openTab("My Requests")}>
                    View all <ChevronRight size={14} aria-hidden="true" />
                  </button>
                }
              />
              {requests.length ? (
                requests.slice(0, 4).map((row) => (
                  <div key={row.id} className="insight-card">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold">{row.title}</div>
                        <div className="mt-1 text-sm text-[var(--color-muted)]">{requestLabel(row)}</div>
                      </div>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[var(--color-muted)]">No time off or expenses on file.</p>
              )}
            </div>
            <div className="panel portal-card">
              <PortalHead
                icon={ListTodo}
                title="Announcements"
                action={
                  <Link href="/app/documents" className="portal-link">
                    View all <ChevronRight size={14} aria-hidden="true" />
                  </Link>
                }
              />
              {(announcements.length ? announcements : firmAnnouncements()).map((row) => (
                <Link key={row.id} href={row.href || "/app/employee"} className="insight-card block">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold">{row.title}</div>
                      <div className="mt-1 text-sm text-[var(--color-muted)]">{row.body}</div>
                    </div>
                    <span className="shrink-0 text-sm text-[var(--color-muted)]">{postedAgo(row.posted)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {tab === "My Work" ? (
        <div className="space-y-4">
          <div className="panel portal-card portal-table overflow-hidden">
            <PortalHead icon={Briefcase} title="Assignments" />
            <table className="table">
              <thead>
                <tr>
                  <th>Work</th>
                  <th>Type</th>
                  <th>For</th>
                  <th>When</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium">
                      <Link href={row.href} className="text-[var(--color-navy)]">
                        {row.title}
                      </Link>
                    </td>
                    <td>{row.kind}</td>
                    <td className="text-[var(--color-muted)]">{row.subtitle}</td>
                    <td>{row.date ? formatDisplayDate(row.date) : "None"}</td>
                    <td>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </td>
                  </tr>
                ))}
                {!assignments.length ? (
                  <tr>
                    <td colSpan={5} className="empty-row">
                      No open work assigned to you.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="split-2">
            <div className="panel portal-card">
              <PortalHead icon={CalendarDays} title="Jobs today" />
              {myJobs.filter((row) => row.scheduled === todayIso()).length ? (
                myJobs
                  .filter((row) => row.scheduled === todayIso())
                  .map((row) => (
                    <div key={row.id} className="insight-card">
                      <div className="font-semibold">{row.title}</div>
                      <div className="mt-1 text-sm text-[var(--color-muted)]">
                        {row.companyName} · {row.priority}
                      </div>
                    </div>
                  ))
              ) : (
                <p className="text-sm text-[var(--color-muted)]">No field jobs scheduled today.</p>
              )}
            </div>
            <div className="panel portal-card">
              <PortalHead icon={Clock3} title="Hours this week" />
              <div className="portal-stats">
                <div className="flex justify-between">
                  <span>Scheduled</span>
                  <span className="font-semibold">{plannedTotal}h</span>
                </div>
                <div className="flex justify-between">
                  <span>Logged</span>
                  <span className="font-semibold">{timesheetHours}h</span>
                </div>
                <div className="flex justify-between">
                  <span>Clock</span>
                  <span className="font-semibold">{openClock ? "On site" : "Off"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "My Requests" ? (
        <div className="space-y-4">
          <div className="portal-toolbar">
            <button type="button" className="btn btn-ghost" onClick={() => setTimeOffOpen(true)}>
              Request time off
            </button>
            {can("create_expense") ? (
              <button type="button" className="btn btn-primary" onClick={() => setCreateKind("expense")}>
                Submit expense
              </button>
            ) : null}
          </div>
          <div className="panel portal-card portal-table overflow-hidden">
            <PortalHead icon={Inbox} title="Requests" />
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium">{row.title}</td>
                    <td>{row.kind}</td>
                    <td>{formatDisplayDate(row.date)}</td>
                    <td>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </td>
                  </tr>
                ))}
                {!requests.length ? (
                  <tr>
                    <td colSpan={4} className="empty-row">
                      No requests yet. Use Request time off or Submit expense.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "My Profile" ? (
        <div className="split-2">
          <div className="panel portal-card">
            <PortalHead icon={Briefcase} title="Profile" />
            <div className="flex items-center gap-3">
              <Avatar initials={member?.initials || user?.initials || ""} name={name} size={48} />
              <div>
                <div className="font-semibold">{name || "You"}</div>
                <div className="text-sm text-[var(--color-muted)]">{member?.title || (user?.role ? roleLabel(user.role) : "Staff")}</div>
              </div>
            </div>
            <div className="portal-stats mt-4">
              <div className="flex justify-between gap-3">
                <span>Email</span>
                <span className="font-medium">{member?.email || user?.email || "None"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Department</span>
                <span className="font-medium">{member?.department || "None"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Role</span>
                <span className="font-medium">{roleLabel(member?.role || user?.role || "staff")}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Reports to</span>
                <span className="font-medium">{manager || "None"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Timezone</span>
                <span className="font-medium">{member?.timezone || "None"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Finance</span>
                <span className="font-medium">
                  {member?.financialVisibility === "rates_and_budgets" || canSeeFinancials ? "Rates and budgets" : "Hours only"}
                </span>
              </div>
            </div>
          </div>
          <div className="panel portal-card">
            <PortalHead icon={CalendarDays} title="This week" />
            <div className="portal-stats">
              <div className="flex justify-between">
                <span>Assignments</span>
                <span className="font-semibold">{assignments.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Scheduled hours</span>
                <span className="font-semibold">{plannedTotal}h</span>
              </div>
              <div className="flex justify-between">
                <span>Logged hours</span>
                <span className="font-semibold">{timesheetHours}h</span>
              </div>
              {canSeeFinancials && member?.billRate ? (
                <div className="flex justify-between">
                  <span>Bill rate</span>
                  <span className="font-semibold">{money(member.billRate)}/h</span>
                </div>
              ) : null}
            </div>
            <p className="mt-4 text-sm text-[var(--color-muted)]">
              Role and rates are set in{" "}
              <Link href="/app/settings/?section=users" className="font-medium text-[var(--color-navy)]">
                Users & roles
              </Link>
              .
            </p>
          </div>
        </div>
      ) : null}

      <CreateForms kind={createKind} onClose={() => setCreateKind(null)} />

      <Modal open={timeOffOpen} title="Request time off" onClose={() => setTimeOffOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const date = String(data.get("date") || "");
            const title = String(data.get("title") || "Time off").trim() || "Time off";
            if (!date || !name) return;
            saveEmployeeRequest({ memberName: name, kind: "Time off", title, date });
            pushToast("Time off request submitted");
            setRequestTick((value) => value + 1);
            setTimeOffOpen(false);
          }}
        >
          <Field label="Date">
            <TextInput name="date" type="date" defaultValue={todayIso()} required />
          </Field>
          <Field label="Note">
            <TextInput name="title" placeholder="Time off" />
          </Field>
          <button type="submit" className="btn btn-primary">
            Submit request
          </button>
        </form>
      </Modal>
    </div>
  );
}
