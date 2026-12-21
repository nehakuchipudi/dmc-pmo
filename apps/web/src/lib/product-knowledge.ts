import { currentModuleLine, liveHelpHref, moduleGroupSummary } from "./help-live";
import { ROLE_HELP } from "./help-guide";
import { roleLabel } from "./help-labels";
import { NAV_MODULES } from "./modules";
import { can, type Capability } from "./rbac";
import type { Role } from "./types";

export interface ProductTopic {
  id: string;
  title: string;
  href?: string;
  viewCap?: Capability;
  keywords: string[];
  summary: string;
  howTo: string[];
  canDo: string[];
}

export const PRODUCT_TOPICS: ProductTopic[] = [
  {
    id: "ideas-projects",
    title: "Ideas and Projects",
    href: "/app/ideas",
    keywords: [
      "connection",
      "connected",
      "relationship",
      "align",
      "funnel",
      "ideas projects",
      "how they connect",
      "flow",
      "strategy",
      "portfolio",
      "portfolios",
    ],
    summary:
      "Ideas capture demand. Convert an idea to create a Project, and the project is where the work is delivered. Strategy and Portfolios are not modules in Uhuru.",
    howTo: [
      "Open Ideas and submit the demand, then set a status such as In Progress, Approved, or On Hold.",
      "Convert the idea to create a Project.",
      "Open the Project workspace to plan, staff, log time, and invoice.",
    ],
    canDo: ["Create or convert an idea", "Create a project from an idea or from a company"],
  },
  {
    id: "home",
    title: "Home",
    href: "/app/home",
    viewCap: "view_home",
    keywords: ["home", "dashboard", "cockpit", "kpis", "right work", "this quarter", "recent activity", "overdue invoices"],
    summary:
      "Home shows open projects, open tickets, ideas, overdue invoices, recent activity, project status, milestones, and money from the current records.",
    howTo: [
      "Open Home in the left nav.",
      "Click a number to open Projects, Tickets, Ideas, or Billing.",
      "Read Recent activity, project status, and milestones. Status uses the status stored on each open project. Recent activity uses saved notes and emails, not generated time-entry lines. Milestone rows show the milestone status.",
      "Open projects, open tickets, overdue invoices, and overdue milestones stay on the current records. This month, this quarter, and all time change recent activity, upcoming milestones, and invoiced amounts. Budget and earned come from the open projects.",
    ],
    canDo: ["Open Projects, Tickets, Ideas, or Billing from Home", "Read recent activity"],
  },
  {
    id: "companies",
    title: "Companies",
    href: "/app/companies",
    viewCap: "view_companies",
    keywords: ["company", "client", "account", "rowlett", "contacts tab"],
    summary:
      "Companies are client and partner accounts. The roster shows totals, active companies, open projects, and open tickets, plus a kind breakdown. Each record has Overview, Stream, Contacts, Work, Tasks, Attachments, Assets, and Billing.",
    howTo: [
      "Open Companies, then a company name.",
      "Contacts lists people. Work lists projects. Billing lists invoices.",
      "Use + Contact, New project, or New invoice from the company page.",
    ],
    canDo: ["Create or update a company", "Add a contact", "Create a project on a company", "Draft an invoice"],
  },
  {
    id: "contacts",
    title: "Contacts",
    href: "/app/contacts",
    viewCap: "view_contacts",
    keywords: ["contact", "primary contact", "portal contact", "people"],
    summary: "Contacts are the people at a company. Primary contact is the default sponsor. Portal Enabled lets them use the client portal.",
    howTo: [
      "Open Contacts, or open a company then Contacts.",
      "Add a contact with name, title, email, and company.",
      "Set primary from the company Contacts list.",
    ],
    canDo: ["Create or update a contact", "Email a contact", "Set a company primary contact"],
  },
  {
    id: "projects",
    title: "Projects",
    href: "/app/projects",
    viewCap: "view_projects",
    keywords: ["project", "workspace", "delivery", "engagement", "status"],
    summary:
      "Projects is delivery. Each workspace has Overview, Team, Schedule, Insights, Activity, Attachments, Expenses, and Billing.",
    howTo: [
      "Open Projects to see id, company, type, manager, status, earned, budget, due, last contact, and progress. Use the row menu to add activity, log time, add a task, edit the project or plan, assign work, approve, or create an invoice.",
      "Change lifecycle status from the header if your role is allowed.",
      "On Activity, type @ to mention a teammate such as @A.Chen.",
      "Schedule has a drag handle between the plan table and the Gantt.",
      "Ask AI can edit the name, manager, status, due date, budget, and description. Ask it for the documents on a project and it lists the files on that project.",
    ],
    canDo: [
      "Create, rename, or delete a project",
      "Set status",
      "Add milestones and tasks",
      "Assign or remove team members",
      "Log time, add notes, generate an invoice",
    ],
  },
  {
    id: "schedule",
    title: "Project plan and schedule",
    href: "/app/projects",
    viewCap: "view_projects",
    keywords: ["plan", "gantt", "schedule", "milestone", "phase", "wbs", "splitter"],
    summary: "Edit plan is the project schedule: a table of milestones and tasks beside a Gantt. Add, change, and delete work there.",
    howTo: [
      "Open a project, then Edit plan or Schedule.",
      "Add a milestone or task from the one-line toolbar. Select a row to delete it.",
      "Drag the arrow between the table and Gantt to give one side more room.",
    ],
    canDo: ["Add, rename, or delete milestones and tasks", "Request or approve a signoff"],
  },
  {
    id: "work",
    title: "Work and tasks",
    href: "/app/work",
    viewCap: "view_work",
    keywords: ["work", "tasks", "my tasks", "assignee", "board"],
    summary: "Work is the cross-project task board. My tasks in the top bar is the personal slice.",
    howTo: ["Open Work to see every task, or My tasks from the top bar.", "Update status or assignee on the row, or ask AI to do it."],
    canDo: ["Create, assign, update, or delete a task"],
  },
  {
    id: "tickets",
    title: "Tickets",
    href: "/app/tickets",
    viewCap: "view_tickets",
    keywords: ["ticket", "request", "support", "issue ticket"],
    summary: "Tickets are client requests on a company, optionally linked to a project.",
    howTo: ["Open Tickets.", "Create with subject, company, priority, and assignee."],
    canDo: ["Create, assign, or update a ticket"],
  },
  {
    id: "timesheets",
    title: "Timesheets",
    href: "/app/timesheets",
    viewCap: "view_timesheets",
    keywords: ["time", "timesheet", "hours", "log time", "timer", "phase", "subtask", "edit time"],
    summary: "Timesheets hold daily and weekly hours against a project, milestone, or task. Search Weekly, use the blue + to log time, then click the hours to edit.",
    howTo: [
      "Open Timesheets and search Weekly for a project, milestone, or task.",
      "Hover a day for the blue +, then Save log. Click the hours later to edit.",
      "Set the hours with the timer or the rounded time field, then Save log.",
      "Or tell Ask AI to log your hours. It asks which project, how many hours, the date, and the note.",
    ],
    canDo: ["Log time", "Edit or delete time", "Approve or reject time"],
  },
  {
    id: "billing",
    title: "Billing",
    href: "/app/billing",
    viewCap: "view_billing",
    keywords: ["invoice", "billing", "payment", "draft invoice", "generate invoice", "quickbooks", "search invoice", "from"],
    summary: "Billing is invoices: Draft, Sent, Paid, Overdue. PM and Admin can generate a project invoice. Finance records payment. Connected QuickBooks companies receive those invoices.",
    howTo: [
      "Open Billing. Search by invoice number, subject, company, project or retainer, owner, or manager. Status chips still apply.",
      "Use New Expense, New Purchase, or New Material on those tabs.",
      "Create invoice, then select created expenses, purchases, and materials, or add them there. Save & Send PDF keeps From as the signed-in person.",
      "Ask AI to create an invoice and it asks which project, the amount, and the line description before it saves a draft.",
      "Send puts it on the client portal. Pay records collection.",
      "Connect QuickBooks in Settings, Invoice & Pricing. Import companies and invoices there, or Send to QuickBooks on an invoice.",
    ],
    canDo: ["Create, send, pay, rename, or generate an invoice", "Add expenses, purchases, and materials", "Send an invoice to QuickBooks"],
  },
  {
    id: "retainers",
    title: "Retainers",
    href: "/app/retainers",
    viewCap: "view_retainers",
    keywords: ["retainer", "pre-paid", "monthly t&m"],
    summary: "Retainers are recurring commercial agreements on a company: Monthly T&M, Pre-paid, or Fixed.",
    howTo: [
      "Open Retainers and create a retainer with company, contact, type, status, dates, period, rates, and invoice fields.",
      "On a retainer, log time or edit from the header. Extra actions sit in the three-dot menu.",
      "Add a period with start, end, and hours, then invoice or close it from the period row.",
    ],
    canDo: [
      "Create, edit, or delete a retainer",
      "Log time, add a note, or add a period",
      "Invoice or close an open period",
      "Export the retainer list",
    ],
  },
  {
    id: "strategy",
    title: "Strategy",
    href: "/app/strategy",
    viewCap: "view_strategy",
    keywords: ["strategy", "objective", "okr", "goal"],
    summary: "Strategy holds firm-level objectives. Ideas and portfolios attach here so leadership sees alignment.",
    howTo: ["Open Strategy.", "Create an objective with owner, horizon, and target.", "Link it from an idea or portfolio."],
    canDo: ["Create or update an objective"],
  },
  {
    id: "ideas",
    title: "Ideas",
    href: "/app/ideas",
    viewCap: "view_ideas",
    keywords: ["idea", "intake", "convert idea", "demand"],
    summary: "Ideas is demand intake. Set a status, then convert an idea into a project.",
    howTo: ["Open Ideas and submit name, summary, budget, company, and a typed objective.", "Set status, then Convert to create a project."],
    canDo: ["Create, update status, convert, or rename an idea"],
  },
  {
    id: "portfolios",
    title: "Portfolios",
    href: "/app/portfolios",
    viewCap: "view_portfolios",
    keywords: ["portfolio", "investment book", "funding"],
    summary: "Portfolios are investment books, not client accounts. They group funded projects and objectives.",
    howTo: ["Open Portfolios.", "Create a book and link project ids and objective ids."],
    canDo: ["Create or update a portfolio"],
  },
  {
    id: "risks",
    title: "Risks and issues",
    href: "/app/risks",
    viewCap: "view_risks",
    keywords: ["risk", "issue", "raid", "mitigate"],
    summary: "Risks and issues sit on projects or the firm. Close, mitigate, or resolve them as work moves.",
    howTo: ["Open Risks, or ask AI to create or close a named risk.", "Update an issue to In Progress or Resolved."],
    canDo: ["Create a risk", "Close or mitigate a risk", "Update an issue"],
  },
  {
    id: "governance",
    title: "Governance",
    href: "/app/governance",
    viewCap: "view_governance",
    keywords: ["gate", "governance", "approve gate", "signoff"],
    summary: "Governance holds stage gates. Leadership and Admin approve or reject. Projects also have milestone signoff.",
    howTo: ["Open Governance and decide a gate.", "On a project, request or approve a milestone signoff."],
    canDo: ["Approve or reject a gate", "Request or approve a signoff"],
  },
  {
    id: "resources",
    title: "Resources",
    href: "/app/resources",
    viewCap: "view_resources",
    keywords: ["resources", "allocation", "capacity", "team member"],
    summary: "Resources shows who is allocated to which project and at what percent.",
    howTo: ["Open Resources, or assign someone on the project Team tab."],
    canDo: ["Assign or remove a project team member"],
  },
  {
    id: "users",
    title: "Users and roles",
    href: "/app/settings/?section=users",
    viewCap: "view_users",
    keywords: ["user", "role", "invite", "permission", "rbac", "admin", "staff"],
    summary: "Users & roles is the firm roster. Admin adds people, sends an invite, and sets role and rates.",
    howTo: [
      "Open Settings, then Users & roles. You can also open it from your profile.",
      "Add user with Send an invitation email checked.",
      "Open Settings, then Permissions. Type a name to search everyone in Users & roles and set permissions for that person only.",
      "The invite includes signup and sign-in links. Mail leaves the outbox when you are signed in with Microsoft and Mail.Send is granted. A Gmail teammate can accept without a Microsoft account.",
    ],
    canDo: ["Create a user", "Explain what each role can do"],
  },
  {
    id: "mail",
    title: "Email and invites",
    href: "/app/automations",
    keywords: ["email", "invite", "outbox", "mail.send", "resend"],
    summary:
      "Assignment notices and invites write to the Email outbox. They reach an inbox from your Outlook mailbox after Microsoft Mail.Send is granted. Automations, Email domain, and Accelo import stay in the Dillon Morgan Consulting Inc. workspace.",
    howTo: [
      "Ask AI to draft or send an email to a teammate or contact.",
      "In the Dillon Morgan Consulting Inc. workspace, check Automations, Email outbox. Sent left the workspace. Failed stayed in the log.",
      "Use Send invite or Resend invite on Users & roles.",
    ],
    canDo: ["Draft or send email", "Add a user with an invite"],
  },
  {
    id: "ask-ai",
    title: "Ask AI",
    keywords: ["ask ai", "workspace ai", "assistant", "what can you do", "help me"],
    summary:
      "Ask AI knows every module and can change live records your role allows. Ask how something works, what a record looks like, or tell it to create, update, assign, email, or delete.",
    howTo: [
      "Open Help & Support, then Ask AI.",
      "Ask a question: How do Ideas become Projects? How do I create a company?",
      "Give a task: create a company, add a contact, create or edit a project, log hours, or create an invoice. If a detail is missing, Ask AI asks for it before saving.",
    ],
    canDo: [
      "Answer how any module works",
      "Look up live companies, projects, contacts, tasks, tickets, invoices, documents, and people",
      "Create and edit companies, contacts, and projects, log hours, and draft an invoice when your role allows",
    ],
  },
  {
    id: "capabilities",
    title: "Capabilities",
    href: "/app/settings",
    viewCap: "view_home",
    keywords: [
      "capabilities",
      "packs",
      "modular",
      "enable",
      "disable",
      "project management",
      "project delivery",
      "service operations",
      "uhuru",
      "one tool",
    ],
    summary:
      "Uhuru is one modular platform. Customers enable only the packs they need: project management, project delivery, or field service operations.",
    howTo: [
      "Open Settings, Capabilities.",
      "Toggle Project management, Project delivery, or Service operations.",
      "Use the checkbox beside Ideas, Projects, Tickets, and the other modules to turn one module on or off.",
      "The left nav hides modules that are off. Settings, Users and roles, can hide a pack from a role.",
    ],
    canDo: ["Turn a capability pack on or off", "Explain which modules sit in each pack"],
  },
  {
    id: "service-ops",
    title: "Service operations",
    href: "/app/work-orders",
    viewCap: "view_service_ops",
    keywords: [
      "service operations",
      "field service",
      "work order",
      "work journey",
      "recurring services",
      "approval center",
      "employee portal",
      "work schedule",
      "scheduling",
      "instances",
      "promotional trial",
    ],
    summary:
      "Service operations is the field pack inside Uhuru: work orders, recurring visits, documents, schedule, approvals, crew, instances, and trials.",
    howTo: [
      "Turn on Service operations in Settings, Capabilities.",
      "Create a work order, start it, then submit it for approval.",
      "Generate the next visit from Recurring Services.",
    ],
    canDo: ["Create a work order", "Approve or send back a job", "Start a service operations trial"],
  },
  {
    id: "employee-portal",
    title: "Employee Portal",
    href: "/app/employee",
    viewCap: "view_service_ops",
    keywords: ["employee portal", "clock in", "my schedule", "time off", "timesheet", "my assignments", "to-do", "todo"],
    summary:
      "Employee Portal is the crew view: a personal to-do list, assignments, this week's due items, requests, and announcements.",
    howTo: [
      "Open Employee Portal in the left nav.",
      "Add to-dos on My Overview. The list belongs to the signed-in person, so each login sees a different list.",
      "This week's schedule lists the open to-dos due Monday to Friday. The Timesheet tab opens the weekly timesheet. Time off or an expense starts from My Requests.",
    ],
    canDo: ["Open the weekly timesheet", "Request time off", "Open assigned work"],
  },
  {
    id: "portal",
    title: "Client portal",
    href: "/portal",
    keywords: ["portal", "client portal", "shared project"],
    summary: "The portal is what a client contact sees: shared projects, tickets, billing, and retainers for their company.",
    howTo: ["Enable portal on a contact.", "The client signs in and stays in /portal, not the internal nav."],
    canDo: ["Enable a contact portal", "Create a ticket for a company"],
  },
  {
    id: "feedback",
    title: "Feedback",
    keywords: ["feedback", "suggestion", "bug report", "send feedback"],
    summary:
      "Feedback opens a text box. Send emails the note from the signed-in Outlook mailbox, with the sender name, email, role, workspace, and page.",
    howTo: [
      "Open Feedback at the bottom of the left nav.",
      "Type the note and choose Send feedback.",
      "Microsoft sign-in is required so the note can leave the Outlook mailbox. If sending fails, the note stays on screen.",
    ],
    canDo: ["Explain how to send feedback"],
  },
  {
    id: "workspace",
    title: "Your workspace",
    href: "/start",
    keywords: ["workspace", "instance", "organization", "trial", "seats", "empty", "dillon morgan", "card"],
    summary:
      "Each organization gets its own empty workspace. Dillon Morgan Consulting Inc. records stay in that workspace. A trial asks for a card at signup and starts the paid plan on that card when the 14 days end.",
    howTo: [
      "Open Start a workspace and enter the organization, work email, and seats.",
      "Choose the 14-day trial or the $149 monthly plan. Five seats are included. Each extra seat is $25 per month.",
      "Enter a card. Nothing is charged on the trial day. Cancel before the trial ends and the paid plan does not start.",
    ],
    canDo: ["Explain a new workspace", "Explain the trial and the monthly plan"],
  },
  {
    id: "signin",
    title: "Sign in",
    href: "/login",
    keywords: ["login", "sign in", "sign up", "entra", "microsoft", "gmail", "workspace", "trial"],
    summary:
      "Work accounts sign in with Microsoft. Gmail and Googlemail addresses can start a workspace, sign in, and accept an invitation without a Microsoft account.",
    howTo: [
      "Open Sign in and enter the email. Work accounts continue with Microsoft. Gmail continues with Sign in.",
      "Start a workspace with the organization name, seats, a card, and a 14-day trial or the $149 monthly plan.",
      "The person who confirms is the admin of that empty workspace. Dillon Morgan Consulting Inc. records stay in that firm's workspace.",
    ],
    canDo: ["Explain sign in and invites"],
  },
];

const STOP = new Set([
  "the",
  "and",
  "for",
  "you",
  "your",
  "how",
  "what",
  "where",
  "when",
  "why",
  "can",
  "do",
  "i",
  "a",
  "an",
  "to",
  "of",
  "in",
  "on",
  "is",
  "it",
  "this",
  "that",
  "with",
  "from",
  "please",
  "tell",
  "me",
  "about",
]);

function tokens(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP.has(word));
}

export function scoreProductTopic(topic: ProductTopic, raw: string) {
  const query = raw.toLowerCase();
  const queryTokens = tokens(raw);
  let score = 0;
  if (query.includes(topic.title.toLowerCase())) score += 14;
  if (topic.id === "ideas-projects" && /strateg|portfolio/.test(query)) score += 40;
  if (topic.id === "ideas-projects" && /idea|project/.test(query) && /connect|relation|between|flow|align|chain|become/.test(query)) {
    score += 24;
  }
  if (topic.id === "ask-ai" && /what can you do|ask ai|workspace ai|assistant/.test(query)) score += 20;
  for (const word of queryTokens) {
    if (topic.keywords.some((key) => key === word || key.includes(word) || word.includes(key))) score += 6;
    if (`${topic.title} ${topic.summary} ${topic.canDo.join(" ")}`.toLowerCase().includes(word)) score += 2;
  }
  return score;
}

function activeProductTopics(): ProductTopic[] {
  const written = PRODUCT_TOPICS.filter((topic) => liveHelpHref(topic.href));
  const covered = new Set(written.map((topic) => topic.href).filter((href): href is string => Boolean(href)));
  const generated = NAV_MODULES.filter((item) => !covered.has(item.href)).map((item) => ({
    id: `nav-${item.href}`,
    title: item.label,
    href: item.href,
    keywords: [item.label.toLowerCase(), item.href],
    summary: moduleGroupSummary(item.href) || `${item.label} is a module in the left nav.`,
    howTo: [`Open ${item.label} from the left nav.`],
    canDo: [`Open ${item.label}`],
  }));
  return [...written, ...generated];
}

export function answerProductKnowledge(
  rawQuestion: string,
  options: { role?: Role | null; userId?: string | null },
): { text: string; hrefs: { href: string; label: string }[]; starters: string[]; topicId?: string } | null {
  const raw = rawQuestion.trim().toLowerCase();
  if (!raw) return null;

  const ranked = activeProductTopics()
    .map((topic) => ({ topic, score: scoreProductTopic(topic, rawQuestion) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best || best.score < 6) return null;

  const topic = best.topic;
  const locked = Boolean(options.role && topic.viewCap && !can(options.role, topic.viewCap, options.userId));
  const lines = [
    `${topic.title}: ${topic.summary}`,
    topic.howTo.length ? `How to use it:\n${topic.howTo.map((step, i) => `${i + 1}. ${step}`).join("\n")}` : "",
    topic.canDo.length ? `I can do this for you when your role allows: ${topic.canDo.join("; ")}.` : "",
    locked && options.role ? `Your ${roleLabel(options.role)} role cannot open this module. Ask an Admin if you need access.` : "",
    options.role && /role|permission|access|what can/.test(raw) ? ROLE_HELP[options.role] : "",
  ].filter(Boolean);

  return {
    text: lines.join("\n\n"),
    hrefs: topic.href && !locked ? [{ href: topic.href, label: `Open ${topic.title}` }] : [],
    starters: topic.canDo.slice(0, 3),
    topicId: topic.id,
  };
}

export function helpPromptStarters() {
  return ["How do Ideas become Projects?", "How do I create a company?", "What can you do?", "What can my role do?"];
}

export function askAiCapabilityText(role?: Role | null) {
  const who = role ? ` You are signed in as ${roleLabel(role)}.` : "";
  return [
    `I am the Uhuru assistant. I know the modules in this workspace and I can change live records your role allows.${who}`,
    `Current modules: ${currentModuleLine()}.`,
    "Ask how a module works, how Ideas become Projects, or what a live record looks like.",
    "Or tell me to create, update, assign, email, invoice, approve, or delete. I use the same workspace as the rest of the tool.",
  ].join(" ");
}

export function fallbackProductAnswer(role?: Role | null) {
  return {
    text: `${askAiCapabilityText(role)} I stay inside Uhuru, so I cannot answer unrelated questions. Try a module name, a record name, or a task such as Create a project called Atlas.`,
    hrefs: [{ href: "/app/home", label: "Open Home" }],
    starters: helpPromptStarters().slice(0, 3),
  };
}
