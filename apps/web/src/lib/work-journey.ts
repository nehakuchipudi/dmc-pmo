import type { Invoice, Opportunity, Project, Task } from "./types";
import type { WorkOrder } from "./service-ops";
import { workOrderNumber } from "./service-ops";

export type JourneyFocus =
  | "Waiting on a price"
  | "Waiting on a supervisor"
  | "Ready to collect"
  | "On the schedule"
  | "Project completed"
  | "In progress";

export interface JourneyJob {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  focus: JourneyFocus;
  quote?: Opportunity;
  project?: Project;
  tasks: Task[];
  orders: WorkOrder[];
  invoices: Invoice[];
}

export interface JourneyInput {
  opportunities: Opportunity[];
  projects: Project[];
  tasks: Task[];
  workOrders: WorkOrder[];
  invoices: Invoice[];
}

function quoteOpen(quote: Opportunity) {
  return quote.stage !== "Lost";
}

function projectForQuote(quote: Opportunity, projects: Project[]) {
  return projects.find(
    (project) =>
      project.companyId === quote.companyId && project.name.trim().toLowerCase() === quote.name.trim().toLowerCase(),
  );
}

function quoteForProject(project: Project, opportunities: Opportunity[]) {
  return opportunities.find(
    (quote) =>
      quoteOpen(quote) &&
      quote.companyId === project.companyId &&
      quote.name.trim().toLowerCase() === project.name.trim().toLowerCase(),
  );
}

export function journeyFocus(job: Omit<JourneyJob, "focus" | "id" | "title" | "companyId" | "companyName">): JourneyFocus {
  if (job.orders.some((order) => order.status === "Pending approval")) return "Waiting on a supervisor";
  if (job.quote && !job.project && job.quote.stage !== "Won") return "Waiting on a price";
  const unpaid = job.invoices.some((invoice) => invoice.status === "Sent" || invoice.status === "Overdue");
  const completedVisit = job.orders.some((order) => order.status === "Completed");
  if (completedVisit && (unpaid || job.invoices.length > 0) && !job.orders.some((order) => order.status === "Scheduled" || order.status === "In progress" || order.status === "Sent back")) {
    return "Ready to collect";
  }
  if (job.project?.status === "Completed") return "Project completed";
  if (job.orders.some((order) => order.status === "In progress" || order.status === "Sent back")) return "In progress";
  return "On the schedule";
}

export function buildJourneyJobs(input: JourneyInput): JourneyJob[] {
  const usedQuotes = new Set<string>();
  const usedOrders = new Set<string>();
  const jobs: JourneyJob[] = [];

  for (const project of input.projects) {
    if (project.status === "Cancelled") continue;
    const quote = quoteForProject(project, input.opportunities);
    if (quote) usedQuotes.add(quote.id);
    const orders = input.workOrders.filter((order) => order.projectId === project.id && order.status !== "Cancelled");
    orders.forEach((order) => usedOrders.add(order.id));
    const tasks = input.tasks.filter((task) => task.projectId === project.id);
    const invoices = input.invoices.filter(
      (invoice) => invoice.projectId === project.id || orders.some((order) => order.invoiceId === invoice.id),
    );
    const draft = { quote, project, tasks, orders, invoices };
    jobs.push({
      id: `project:${project.id}`,
      title: project.name,
      companyId: project.companyId,
      companyName: project.companyName,
      focus: journeyFocus(draft),
      ...draft,
    });
  }

  for (const quote of input.opportunities) {
    if (!quoteOpen(quote) || usedQuotes.has(quote.id) || projectForQuote(quote, input.projects)) continue;
    const draft = { quote, project: undefined, tasks: [] as Task[], orders: [] as WorkOrder[], invoices: [] as Invoice[] };
    jobs.push({
      id: `quote:${quote.id}`,
      title: quote.name,
      companyId: quote.companyId,
      companyName: quote.companyName,
      focus: journeyFocus(draft),
      ...draft,
    });
  }

  for (const order of input.workOrders) {
    if (order.status === "Cancelled" || usedOrders.has(order.id) || order.projectId) continue;
    const invoices = input.invoices.filter((invoice) => invoice.id === order.invoiceId);
    const draft = { quote: undefined, project: undefined, tasks: [] as Task[], orders: [order], invoices };
    jobs.push({
      id: `order:${order.id}`,
      title: order.title,
      companyId: order.companyId,
      companyName: order.companyName,
      focus: journeyFocus(draft),
      ...draft,
    });
  }

  return jobs;
}

export function journeyStageCopy(job: JourneyJob) {
  const doneTasks = job.tasks.filter((task) => task.status === "Done").length;
  const approval = job.orders.some((order) => order.status === "Pending approval")
    ? "Waiting"
    : job.orders.some((order) => order.status === "Completed")
      ? "Signed off"
      : job.orders.length
        ? "After the visit"
        : "After the visit";
  return {
    quote: job.quote ? job.quote.id.toUpperCase().replace(/^OPP-/, "Q-") : job.project ? "Started without a quote" : "No quote yet",
    project: job.project ? `${job.project.status.toLowerCase()} · ${job.tasks.length} task${job.tasks.length === 1 ? "" : "s"}` : "No project",
    workOrder: job.orders.length ? `${job.orders.length} visit${job.orders.length === 1 ? "" : "s"}` : "No visit yet",
    approval,
    invoice: job.invoices[0]?.number ?? (job.orders.some((order) => order.status === "Completed") ? "Ready to bill" : "After approval"),
    taskProgress: job.tasks.length ? `${doneTasks} of ${job.tasks.length} complete` : "Planned inside the project",
  };
}

export function journeyCounts(input: JourneyInput) {
  return {
    quotes: input.opportunities.filter((quote) => quote.stage !== "Lost").length,
    projects: input.projects.filter((project) => project.status !== "Cancelled" && project.status !== "Completed").length,
    workOrders: input.workOrders.filter((order) => order.status !== "Cancelled").length,
    approvals: input.workOrders.filter((order) => order.status === "Pending approval").length,
    invoices: input.invoices.length,
  };
}

export function orderLabel(order: WorkOrder, index = 0) {
  return `${workOrderNumber(order, index)} · ${order.title}`;
}
