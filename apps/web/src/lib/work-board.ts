import { addDays, startOfWeek, todayIso } from "./timesheet";

export const DEADLINE_COLUMNS = [
  { key: "Overdue", title: "Overdue" },
  { key: "This week", title: "Due this week" },
  { key: "Next week", title: "Due next week" },
  { key: "Later", title: "Later" },
] as const;

export type DeadlineColumnKey = (typeof DEADLINE_COLUMNS)[number]["key"];

export function deadlineColumnKey(due: string, done: boolean, today = todayIso()): DeadlineColumnKey {
  const thisStart = startOfWeek(today);
  const thisEnd = addDays(thisStart, 6);
  const nextEnd = addDays(thisStart, 13);
  if (due && !done && due < today) return "Overdue";
  if (due && due >= thisStart && due <= thisEnd) return "This week";
  if (due && due > thisEnd && due <= nextEnd) return "Next week";
  return "Later";
}
