import { tasksForMilestone } from "./project-plan";
import type { Milestone, Task } from "./types";

export type RoadmapTone = "done" | "progress" | "upcoming" | "risk";

export type RoadmapStop = {
  id: string;
  name: string;
  start: string;
  due: string;
  progress: number;
  status: string;
  tone: RoadmapTone;
};

function clampProgress(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function taskProgress(task: Task) {
  if (task.status === "Done") return 100;
  return clampProgress(task.progress);
}

export function milestoneRoadmap(
  phases: Milestone[],
  milestones: Milestone[],
  tasks: Task[],
  today: string,
): RoadmapStop[] {
  return phases.map((phase) => {
    const children = tasksForMilestone(phase.id, tasks, milestones);
    const complete =
      phase.status === "Approved" || (children.length > 0 && children.every((task) => taskProgress(task) >= 100));
    const progress = complete
      ? 100
      : children.length
        ? clampProgress(children.reduce((sum, task) => sum + taskProgress(task), 0) / children.length)
        : 0;
    const overdue = !complete && !!phase.due && phase.due < today;
    const started =
      phase.status === "In Progress" || phase.status === "Awaiting Signoff" || progress > 0;
    const tone: RoadmapTone = complete ? "done" : overdue ? "risk" : started ? "progress" : "upcoming";
    const status = complete
      ? phase.status === "Approved"
        ? "Approved"
        : "Complete"
      : overdue
        ? "Overdue"
        : started
          ? phase.status === "Not Started"
            ? "In Progress"
            : phase.status
          : phase.status;
    return {
      id: phase.id,
      name: phase.name,
      start: phase.start,
      due: phase.due,
      progress,
      status,
      tone,
    };
  });
}

export function roadmapJoin(left: RoadmapTone, right: RoadmapTone): "done" | "risk" | "muted" {
  if (left === "done" && right === "done") return "done";
  if (left === "risk" || right === "risk") return "risk";
  return "muted";
}
