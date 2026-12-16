export const TASK_CATEGORIES = [
  "Project",
  "DMC Academy",
  "Internal Ops & Strategies",
  "Sales & Marketing",
  "VirtualX",
  "Program Office",
  "Technology",
  "Others",
] as const;

export type TaskCategoryChoice = (typeof TASK_CATEGORIES)[number];

const DMC_ONLY = new Set<TaskCategoryChoice>(["DMC Academy", "VirtualX"]);

export function taskCategories(dmcInstance: boolean): TaskCategoryChoice[] {
  return TASK_CATEGORIES.filter((item) => dmcInstance || !DMC_ONLY.has(item));
}

export function taskCategoryValue(choice: string, other: string) {
  if (choice !== "Others") return choice;
  const written = other.trim();
  return written || "Others";
}
