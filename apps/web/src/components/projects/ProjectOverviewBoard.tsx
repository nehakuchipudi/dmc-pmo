"use client";

import { ChevronDown, ChevronRight, Folder, Search } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { MilestoneRoadmap } from "@/components/projects/MilestoneRoadmap";
import { TonePill } from "@/components/records/RecordChrome";
import { useAuth } from "@/lib/auth";
import { formatShortDate } from "@/lib/seed";
import { tasksForMilestone } from "@/lib/project-plan";
import type { Milestone, Task } from "@/lib/types";

function AssignCell({
  value,
  people,
  canEdit,
  label,
  onChange,
}: {
  value: string;
  people: string[];
  canEdit: boolean;
  label: string;
  onChange: (name: string) => void;
}) {
  return (
    <td className="overview-assign">
      <button type="button" className="overview-assign-trigger" aria-haspopup="listbox" aria-label={label} disabled={!canEdit}>
        {value || "Unassigned"}
      </button>
      {canEdit ? (
        <div className="overview-assign-menu" role="listbox" aria-label={label}>
          <button type="button" className={!value ? "is-active" : undefined} onClick={() => onChange("")}>
            Unassigned
          </button>
          {people.map((name) => (
            <button
              key={name}
              type="button"
              className={name === value ? "is-active" : undefined}
              onClick={() => onChange(name)}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
    </td>
  );
}

export function ProjectOverviewBoard({
  project,
  phases,
  milestones,
  tasks,
  team,
  statusFilter,
  assigneeFilter,
  query,
  onStatusFilter,
  onAssigneeFilter,
  onQuery,
  onEditPlan,
  onAddTask,
  onAssignMilestone,
  onAssignTask,
}: {
  project?: { name: string; status: string; start: string; due: string; manager?: string };
  phases: Milestone[];
  milestones: Milestone[];
  tasks: Task[];
  team: string[];
  statusFilter: string;
  assigneeFilter: string;
  query: string;
  onStatusFilter: (value: string) => void;
  onAssigneeFilter: (value: string) => void;
  onQuery: (value: string) => void;
  onEditPlan: () => void;
  onAddTask: () => void;
  onAssignMilestone: (id: string, assignee: string) => void;
  onAssignTask: (id: string, assignee: string) => void;
}) {
  const { can } = useAuth();
  const canAssign = can("manage_plan");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  function selectMilestone(id: string) {
    setSelectedId(id);
    setCollapsed((prev) => ({ ...prev, [id]: false }));
    requestAnimationFrame(() => {
      document.getElementById(`plan-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  const looseTasks = useMemo(() => {
    const known = new Set(milestones.map((row) => row.id));
    return tasks.filter((task) => {
      if (task.milestoneId && known.has(task.milestoneId)) return false;
      if (statusFilter !== "All" && task.status !== statusFilter) return false;
      if (assigneeFilter !== "All" && task.assignee !== assigneeFilter) return false;
      if (q && !task.name.toLowerCase().includes(q) && !(project?.name || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assigneeFilter, milestones, project?.name, q, statusFilter, tasks]);

  const rows = useMemo(() => {
    return phases
      .map((phase) => {
        const phaseTasks = tasksForMilestone(phase.id, tasks, milestones).filter((task) => {
          if (statusFilter !== "All" && task.status !== statusFilter) return false;
          if (assigneeFilter !== "All" && task.assignee !== assigneeFilter) return false;
          if (q && !task.name.toLowerCase().includes(q) && !phase.name.toLowerCase().includes(q)) return false;
          return true;
        });
        return { phase, phaseTasks };
      })
      .filter(({ phase, phaseTasks }) => {
        const statusOk = statusFilter === "All" || phase.status === statusFilter || phaseTasks.length > 0;
        const assigneeOk = assigneeFilter === "All" || phase.assignee === assigneeFilter || phaseTasks.length > 0;
        const queryOk = !q || phase.name.toLowerCase().includes(q) || phaseTasks.length > 0;
        return statusOk && assigneeOk && queryOk;
      });
  }, [assigneeFilter, milestones, phases, q, statusFilter, tasks]);

  const renderLoose = (task: Task) => (
    <tr key={task.id}>
      <td className="overview-plan-task">{task.name}</td>
      <td>
        <TonePill value={task.status} />
      </td>
      <td>{formatShortDate(task.start)}</td>
      <td>{formatShortDate(task.due)}</td>
      <AssignCell
        value={task.assignee}
        people={team}
        canEdit={canAssign}
        label={`Assign ${task.name}`}
        onChange={(name) => onAssignTask(task.id, name)}
      />
    </tr>
  );

  return (
    <div className="overview-plan">
      <MilestoneRoadmap
        phases={phases}
        milestones={milestones}
        tasks={tasks}
        today={today}
        selectedId={selectedId}
        onSelect={selectMilestone}
        onViewAll={onEditPlan}
      />
      <div className="overview-plan-toolbar">
        <select className="field-input" value={statusFilter} onChange={(e) => onStatusFilter(e.target.value)}>
          {["All", "Not Started", "In Progress", "Review", "Done"].map((status) => (
            <option key={status} value={status}>
              Status: {status}
            </option>
          ))}
        </select>
        <select className="field-input" value={assigneeFilter} onChange={(e) => onAssigneeFilter(e.target.value)}>
          {["All", ...team].map((name) => (
            <option key={name} value={name}>
              {name === "All" ? "Milestone manager / task assignee: All" : name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-ghost" onClick={onEditPlan}>
          Edit plan
        </button>
        <button type="button" className="btn btn-ghost" onClick={onAddTask}>
          Add task
        </button>
        <label className="overview-plan-find">
          <Search size={14} />
          <input
            className="field-input overview-plan-search"
            placeholder="Search"
            value={query}
            aria-label="Search milestones and tasks"
            onChange={(e) => onQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="panel overview-plan-table-wrap">
        <table className="table overview-plan-table">
          <thead>
            <tr>
              <th>Milestones and tasks</th>
              <th>Status</th>
              <th>Start</th>
              <th>Due</th>
              <th>Assigned to</th>
            </tr>
          </thead>
          <tbody>
            {project ? (
              <tr>
                <td>
                  <span className="overview-plan-project">
                    <span className="overview-plan-folder" aria-hidden="true">
                      <Folder size={14} />
                    </span>
                    {project.name}
                  </span>
                </td>
                <td>
                  <TonePill value={project.status} />
                </td>
                <td>{formatShortDate(project.start)}</td>
                <td>{formatShortDate(project.due)}</td>
                <td>{project.manager || "Unassigned"}</td>
              </tr>
            ) : null}
            {rows.map(({ phase, phaseTasks }) => {
              const open = !collapsed[phase.id];
              const groups = milestones.filter((row) => row.parentId === phase.id);
              const groupIds = new Set(groups.map((row) => row.id));
              const directTasks = phaseTasks.filter((task) => !task.milestoneId || !groupIds.has(task.milestoneId));
              const renderTask = (task: Task) => (
                        <tr key={task.id}>
                          <td className="overview-plan-task">{task.name}</td>
                          <td>
                            <TonePill value={task.status} />
                          </td>
                          <td>{formatShortDate(task.start)}</td>
                          <td>{formatShortDate(task.due)}</td>
                          <AssignCell
                            value={task.assignee}
                            people={team}
                            canEdit={canAssign}
                            label={`Assign ${task.name}`}
                            onChange={(name) => onAssignTask(task.id, name)}
                          />
                        </tr>
              );
              return (
                <Fragment key={phase.id}>
                  <tr id={`plan-${phase.id}`} className={selectedId === phase.id ? "is-current" : undefined}>
                    <td>
                      <button
                        type="button"
                        className="overview-plan-toggle"
                        onClick={() => setCollapsed((prev) => ({ ...prev, [phase.id]: !prev[phase.id] }))}
                        aria-expanded={open}
                      >
                        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {phase.name}
                      </button>
                    </td>
                    <td>
                      <TonePill value={phase.status} />
                    </td>
                    <td>{formatShortDate(phase.start)}</td>
                    <td>{formatShortDate(phase.due)}</td>
                    <AssignCell
                      value={phase.assignee ?? ""}
                      people={team}
                      canEdit={canAssign}
                      label={`Assign ${phase.name}`}
                      onChange={(name) => onAssignMilestone(phase.id, name)}
                    />
                  </tr>
                  {open ? directTasks.map(renderTask) : null}
                  {open
                    ? groups.map((group) => (
                        <Fragment key={group.id}>
                          <tr>
                            <td className="overview-plan-task">{group.name}</td>
                            <td>
                              <TonePill value={group.status} />
                            </td>
                            <td>{formatShortDate(group.start)}</td>
                            <td>{formatShortDate(group.due)}</td>
                            <AssignCell
                              value={group.assignee ?? ""}
                              people={team}
                              canEdit={canAssign}
                              label={`Assign ${group.name}`}
                              onChange={(name) => onAssignMilestone(group.id, name)}
                            />
                          </tr>
                          {phaseTasks.filter((task) => task.milestoneId === group.id).map(renderTask)}
                        </Fragment>
                      ))
                    : null}
                </Fragment>
              );
            })}
            {looseTasks.map(renderLoose)}
            {!project && !rows.length && !looseTasks.length ? (
              <tr>
                <td colSpan={5} className="text-[var(--color-muted)]">
                  No milestones yet. Open Edit plan to add one.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
