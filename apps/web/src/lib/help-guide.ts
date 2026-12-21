import { liveHelpHref } from "./help-live";
import type { Capability } from "./rbac";
import type { Role } from "./types";

export type HelpAudience = "internal" | "portal" | "both";

export interface HelpArticle {
  id: string;
  title: string;
  group: string;
  href?: string;
  audience: HelpAudience;
  viewCap?: Capability;
  keywords: string[];
  summary: string;
  steps: string[];
  tips: string[];
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: "home",
    title: "Home",
    group: "Overview",
    href: "/app/home",
    audience: "internal",
    viewCap: "view_home",
    keywords: ["home", "dashboard", "overview", "right work", "kpis", "this quarter", "recent activity", "overdue invoices"],
    summary:
      "Home is a short landing page: open projects, open tickets, ideas, overdue invoices, recent activity, project status, milestones, and money.",
    steps: [
      "Open Home in the left nav.",
      "Use the four numbers to open Projects, Tickets, Ideas, or Billing.",
      "Read Recent activity. It lists saved notes and emails, and it leaves out generated time-entry lines. Project status uses the status stored on each open project, including Draft, Planning, Active, On Hold, and At Risk.",
      "Open projects, open tickets, overdue invoices, and overdue milestones match the current records. This month, this quarter, and all time change recent activity, upcoming milestones, and invoiced amounts. Money shows budget and earned from the open projects.",
    ],
    tips: ["Each number opens the page where you can change it."],
  },
  {
    id: "shell",
    title: "Workspace shell",
    group: "Overview",
    audience: "internal",
    keywords: ["nav", "sidebar", "create", "plus", "search", "command", "timer", "notifications", "company focus", "feedback"],
    summary:
      "The shell is the frame around every internal page: left nav, search, Create (+), timer, notifications, and your profile.",
    steps: [
      "Use the left nav: Projects, Employee Portal, Services, Business, Reports & Analytics, and Admin. Items you cannot access stay hidden.",
      "Press Command-K or click Search to jump to sections, companies, projects, people, and invoices.",
      "Opening a company, contact, or project focuses new records on that company until you return to Home.",
      "Create (+) adds a company, contact, project, ticket, milestone, idea, or expense, based on your role.",
      "The timer starts a clock. Stop and log writes a timesheet line.",
      "Click the bell to open every notification. Mark all read clears the unread badge.",
      "Feedback, at the bottom of the nav, opens a note. Send emails that note from your Outlook mailbox.",
    ],
    tips: [
      "Collapsed nav still shows icons. Hover an icon for the module name.",
      "Admins turn packs on or off in Settings, Capabilities, so a customer can run only what they bought.",
    ],
  },
  {
    id: "feedback",
    title: "Feedback",
    group: "Overview",
    audience: "internal",
    keywords: ["feedback", "suggestion", "bug report", "send feedback", "note"],
    summary:
      "Feedback opens a text box. Send emails the note from your Outlook mailbox, including your name, email, role, workspace, and the page you were on.",
    steps: [
      "Open Feedback at the bottom of the left nav.",
      "Type what should change or what broke.",
      "Choose Send feedback. The note stays on screen if it cannot be emailed.",
    ],
    tips: ["Sign in with Microsoft so Uhuru can send the note from your Outlook mailbox."],
  },
  {
    id: "strategy",
    title: "Strategy",
    group: "Align",
    href: "/app/strategy",
    audience: "internal",
    viewCap: "view_strategy",
    keywords: ["strategy", "objective", "okrs", "goals", "alignment", "so-"],
    summary:
      "Strategy holds firm-level objectives. Portfolios and projects attach here so leadership can see alignment, not just activity.",
    steps: [
      "Open Strategy to see every objective, coverage, and progress.",
      "Click an objective to open it and edit name, target, horizon, owner, or progress.",
      "Use New objective if your role can create strategy records.",
      "Link work later from Portfolios by choosing the objective ids on the book.",
    ],
    tips: ["Staff and Finance cannot open Strategy. Leadership, PM, and Admin can."],
  },
  {
    id: "ideas",
    title: "Ideas",
    group: "Align",
    href: "/app/ideas",
    audience: "internal",
    viewCap: "view_ideas",
    keywords: ["ideas", "intake", "demand", "submit idea", "convert", "status", "funnel"],
    summary:
      "Ideas is demand intake before a project exists. Set a status, then convert the ones that should become projects.",
    steps: [
      "Open Ideas and submit an idea with name, summary, requested budget, company, and a typed objective.",
      "Set status to Submitted, In Progress, Approved, On Hold, or Rejected.",
      "Convert creates a project from the idea, including Internal ideas with no company.",
      "Open any idea to edit details or change status.",
    ],
    tips: ["Staff can submit ideas. Convert needs a PM, Leadership, or Admin role."],
  },
  {
    id: "portfolios",
    title: "Portfolios",
    group: "Align",
    href: "/app/portfolios",
    audience: "internal",
    viewCap: "view_portfolios",
    keywords: ["portfolio", "investment book", "theme", "booked", "funding"],
    summary:
      "Portfolios are investment books, not client accounts. Companies stay in Clients. A portfolio groups the work leadership funds and reviews.",
    steps: [
      "Open Portfolios to see each book, owner, theme, and booked value.",
      "Click a portfolio to edit description, budget, linked projects, and objectives.",
      "Use New portfolio if your role can create books.",
    ],
    tips: ["A company can have work in more than one portfolio."],
  },
  {
    id: "projects",
    title: "Projects",
    group: "Deliver",
    href: "/app/projects",
    audience: "internal",
    viewCap: "view_projects",
    keywords: ["project", "engagement", "workspace", "delivery", "new project", "lifecycle"],
    summary:
      "Projects is the delivery workspace. Each project has overview, team, schedule, insights, activity, files, expenses, and billing.",
    steps: [
      "Open Projects and filter All Open Projects, Recently Created, Managed By Me, or Projects Overdue.",
      "Click a project name to open the workspace. On Activity, type @ to tag a teammate such as @A.Chen.",
      "Use New project from the list, Create (+), or a company page. Fill company, contact, type, status, project manager, planned dates, template, and custom fields.",
      "Change lifecycle status from the project header if your role is allowed.",
      "The row menu opens add activity, log time, add task, edit project, edit plan, assign work, approve, and create invoice, based on role.",
    ],
    tips: ["Staff can open projects but cannot create them or see budget amounts unless granted rates and budgets."],
  },
  {
    id: "project-plan",
    title: "Project plan and schedule",
    group: "Deliver",
    href: "/app/projects",
    audience: "internal",
    viewCap: "view_projects",
    keywords: ["plan", "gantt", "schedule", "wbs", "milestone", "phase", "workstream", "task dates"],
    summary:
      "Edit plan is the project schedule: a task table beside a day-scale Gantt. Add, change, and delete milestones and tasks there.",
    steps: [
      "Open a project and open the Schedule tab.",
      "Use Add milestone or Add task on the one-line toolbar. New milestones land at the bottom. Select a milestone or task and use Move up or Move down to reorder it among its siblings. Select a row first to nest a task under that milestone.",
      "Select a milestone or task and press Delete, or use the row Delete control.",
      "Drag the arrow between the table and Gantt to give either side more room.",
      "Drag bars or edit dates on the table. Switch Days and Weeks on the same toolbar.",
      "Assign a consultant or contractor to a phase from Schedule. Vendors can only hold work on the phases they are assigned.",
    ],
    tips: ["Finance cannot edit the plan. Staff can update assigned tasks only."],
  },
  {
    id: "project-team",
    title: "Project team",
    group: "Deliver",
    href: "/app/projects",
    audience: "internal",
    viewCap: "view_projects",
    keywords: ["project team", "allocation", "add member", "responsibility", "capacity"],
    summary:
      "The Team tab assigns people from Users & roles onto a project with a project role, responsibility, and allocation percent. Owner is the first role. The owner is emailed as soon as the project is created or they are assigned.",
    steps: [
      "Open a project and choose Team.",
      "Add a member from the firm roster.",
      "Set project role (Owner for the accountable person), responsibility, and weekly allocation.",
      "Those allocations also appear on Resources.",
    ],
    tips: ["Only Admin and PM can change the project team. Assignment mail goes to the member email when notify is on."],
  },
  {
    id: "work",
    title: "Work",
    group: "Deliver",
    href: "/app/work",
    audience: "internal",
    viewCap: "view_work",
    keywords: ["work", "board", "kanban", "tasks board", "assignee board", "deadline"],
    summary:
      "Work is the cross-project task board. Use Status, Assignee, or Deadline boards to move work without opening each project.",
    steps: [
      "Open Work.",
      "Switch boards with the chips.",
      "Drag a card to change status on the Status board.",
      "New Task opens the create form if your role can create tasks.",
    ],
    tips: ["New Task collects the name, project, dates, category, progress, priority, assignee, notes, and an attachment."],
  },
  {
    id: "tickets",
    title: "Tickets",
    group: "Deliver",
    href: "/app/tickets",
    audience: "internal",
    viewCap: "view_tickets",
    keywords: ["ticket", "support", "service request", "sla", "raise"],
    summary:
      "Tickets are support and service requests across clients. Each ticket has priority, assignee, SLA, and a message thread.",
    steps: [
      "Open Tickets and filter open, assigned to you, unassigned, or recently created.",
      "Click a ticket to reply, add an internal note, or change status.",
      "New Ticket from the list or Create (+).",
      "Clients raise tickets from the portal. Those land here on their company.",
    ],
    tips: ["Staff can update tickets assigned to them."],
  },
  {
    id: "timesheets",
    title: "Timesheets",
    group: "Deliver",
    href: "/app/timesheets",
    audience: "internal",
    viewCap: "view_timesheets",
    keywords: ["timesheet", "time", "hours", "log time", "approve time", "daily", "weekly", "overview", "timer", "phase", "subtask", "edit time", "delete time"],
    summary:
      "Timesheets has Overview, Daily, and Weekly views. On Weekly, search a project, milestone, or task to add a row. Hover a day for the blue +, then save or edit the time later.",
    steps: [
      "Open Timesheets and stay on Weekly for day-to-day logging.",
      "Search Find work to add to your timesheet for a project, milestone, or task.",
      "Hover a day cell for the blue +, then Save log. Click the hours later to edit.",
      "Set the hours with the timer or the rounded time field, then Save log.",
    ],
    tips: ["Staff can edit or delete their own drafts. Approvers change approved time. Extra filters live under the three dots."],
  },
  {
    id: "companies",
    title: "Companies",
    group: "Clients",
    href: "/app/companies",
    audience: "internal",
    viewCap: "view_companies",
    keywords: ["company", "client", "account", "new company", "overview"],
    summary:
      "Companies are client accounts. The company workspace has stream, contacts, work, tasks, files, assets, and billing.",
    steps: [
      "Open Companies and filter active, prospects, managed by me, or recently created. Search, kind, status, and account manager narrow that list.",
      "Click a company to open the workspace.",
      "New Company uses the full create form: profile, addresses, managers, tags, and notes.",
      "Opening the company focuses new records on it until you go back to Home.",
    ],
    tips: ["Staff can view companies. Creating one needs a PM or Admin."],
  },
  {
    id: "contacts",
    title: "Contacts",
    group: "Clients",
    href: "/app/contacts",
    audience: "internal",
    viewCap: "view_contacts",
    keywords: ["contact", "people", "portal invite", "primary contact"],
    summary:
      "Contacts are the people at each company. A contact can be the primary, invited to the portal, and linked to projects.",
    steps: [
      "Open Contacts from a company page or /app/contacts.",
      "Filter primary, portal enabled, or not invited.",
      "Open a contact to edit details, notes, and project links.",
      "New Contact from the list or Create (+).",
    ],
    tips: ["Portal access is the Enabled / Not Invited flag on the contact."],
  },
  {
    id: "retainers",
    title: "Retainers",
    group: "Clients",
    href: "/app/retainers",
    audience: "internal",
    viewCap: "view_retainers",
    keywords: ["retainer", "period", "recurring", "pre-paid", "monthly t&m"],
    summary:
      "Retainers are recurring contracts with periods, used hours, invoices, files, and notes.",
    steps: [
      "Open Retainers. New retainer covers company, contact, type, status, dates, period, rates, and invoice fields.",
      "On a retainer, Log time and Edit stay visible. Extra actions sit in the three-dot menu.",
      "Add a period with start, end, and budget hours. Invoice or close a period from its row menu.",
      "Export the open list from the header three-dot menu.",
    ],
    tips: ["Clients see hours and open periods on the portal. New retainer needs Finance or Admin."],
  },
  {
    id: "resources",
    title: "Resources",
    group: "Deliver",
    href: "/app/resources",
    audience: "internal",
    viewCap: "view_resources",
    keywords: ["resources", "capacity", "overload", "allocation", "utilization"],
    summary:
      "Resources shows capacity against work already assigned. Allocations come from project teams. They do not replace task assignees.",
    steps: [
      "Open Resources.",
      "Read who is over 100% and average load.",
      "Click a project name to adjust the assignment on the project Team tab.",
    ],
    tips: ["Change allocations on the project, not on this page."],
  },
  {
    id: "risks",
    title: "Risks and issues",
    group: "Admin",
    href: "/app/risks",
    audience: "internal",
    viewCap: "view_risks",
    keywords: ["risk", "issue", "likelihood", "impact", "mitigation", "register"],
    summary:
      "This is the formal risk and issue register. Project status pills stay on the project. Log likelihood, impact, owner, and next action here.",
    steps: [
      "Open Risks.",
      "Log a risk with project, probability, impact, mitigation, and due date.",
      "Update status to Mitigating or Closed as work proceeds.",
    ],
    tips: ["PM, Leadership, and Admin can log and update risks."],
  },
  {
    id: "dependencies",
    title: "Dependencies",
    group: "Admin",
    href: "/app/dependencies",
    audience: "internal",
    viewCap: "view_dependencies",
    keywords: ["dependency", "cross-project", "predecessor", "blocked", "finish to start"],
    summary:
      "Dependencies are cross-project holds. Task-level predecessors stay on the project Gantt. Use this page for portfolio coordination.",
    steps: [
      "Open Dependencies.",
      "Record predecessor project, successor project, type, and note.",
      "Watch On Track, At Risk, and Blocked counts.",
    ],
    tips: ["Open the successor project when a dependency is Blocked."],
  },
  {
    id: "governance",
    title: "Governance",
    group: "Admin",
    href: "/app/governance",
    audience: "internal",
    viewCap: "view_governance",
    keywords: ["governance", "gate", "stage gate", "approve gate", "phase gate"],
    summary:
      "Governance is stage gates on top of project signoffs. Approve or reject when work is ready to change phase.",
    steps: [
      "Open Governance.",
      "Review gates In Review or Upcoming.",
      "Approve or Reject if your role can decide gates.",
    ],
    tips: ["Leadership and Admin decide gates. Project signoffs are still on the project."],
  },
  {
    id: "billing",
    title: "Billing",
    group: "Value",
    href: "/app/billing",
    audience: "internal",
    viewCap: "view_billing",
    keywords: ["billing", "invoice", "new invoice", "create invoice", "expense", "pay", "send invoice", "template", "quickbooks", "search invoice", "from"],
    summary:
      "Billing holds invoices, expenses, purchases, and materials. Create an invoice from a template, a project, a retainer period, or New Invoice. Send a saved invoice to QuickBooks when the company is connected.",
    steps: [
      "Open Billing. Search invoices by number, subject, company, project or retainer, owner, or manager. Status chips still apply. Export CSV uses the rows you can see. Totals above the list still count every invoice.",
      "Each tab has New Invoice, New Expense, New Purchase, or New Material.",
      "New expense asks for title, type, where it belongs, date, owner, and an attachment.",
      "New Invoice can select created expenses, purchases, and materials, or add them on the form. Checking a material, expense, or purchase adds it to the invoice total on the right. Attach delivery documents from the project files so the downloaded invoice includes proof of deliverable. Preview PDF shows the invoice on screen in the same layout as a saved invoice; it does not download until you choose Download PDF. Download PDF saves that same on-screen layout. Save & Send PDF opens a compose popup for the recipient email address, the project draft, and the attached invoice PDF plus deliverable copies. From shows the signed-in person and stays read-only. Click a file name to download a copy.",
      "The invoice list shows ID, subject, company, against, owner, raised, amount, and total owing. Days until due are green; overdue days are red. Hover the color for Due in or Overdue by. The row menu opens View, Edit, Add activity, Receive payment, and Delete.",
      "On a saved invoice, use Send to QuickBooks after connecting the company in Settings, Invoice & Pricing.",
      "Approve pending expenses on the Expenses tab if you are Finance or Admin.",
    ],
    tips: ["Staff cannot open Billing. PM can create invoices. Only Finance and Admin can record payment."],
  },
  {
    id: "reports",
    title: "Reports & Analytics",
    group: "Value",
    href: "/app/reports",
    audience: "internal",
    viewCap: "view_reports",
    keywords: ["reports", "analytics", "profitability", "export", "csv", "portfolio", "utilization"],
    summary:
      "Reports & Analytics is one section for portfolio figures and saved reports. Counts, budgets, and charts come from the projects, time, milestones, and risks already in the workspace.",
    steps: [
      "Open Reports & Analytics under Analytics.",
      "Use Reports for the portfolio cards and charts. Use Analytics for the same filtered records as tables.",
      "Filter by dates, project, company, and project type. Open a card or chart segment to see the records behind it.",
      "Create a report, set its schedule, then generate or download it. Recent activity lists runs from this workspace.",
      "Open Profitability from the library when you need margin detail.",
    ],
    tips: ["Staff cannot open Reports & Analytics."],
  },
  {
    id: "workspace-ai",
    title: "Workspace AI",
    group: "Admin",
    audience: "internal",
    keywords: ["ai", "assistant", "do this", "update status", "add milestone", "workspace ai", "ask ai", "email", "delete", "assign"],
    summary:
      "Ask AI follows the modules currently in the left nav and the live workspace. It answers how the tool works, looks up records, and can create, update, delete, assign, and email across companies, contacts, projects, plan, tasks, tickets, time, billing, retainers, ideas, and the email outbox.",
    steps: [
      "Open Help & Support, then Ask AI.",
      "Ask how a module works, how Ideas become Projects, or what a live record looks like.",
      "Create: a company, contact, project, task, milestone, ticket, invoice, idea, retainer, or user.",
      "Update: project status, task or ticket status, assignments, approvals, payments, signoffs, risks, issues, invoices, and record names.",
      "Delete or remove: a project, task, milestone, retainer, or project teammate when your role allows it.",
      "Email: send or draft a message to a teammate or contact. Drafts land in the automations outbox as Queued. You can also generate a project invoice or run an automation.",
    ],
    tips: [
      "Say the exact record name: Create a company Acme and a project Atlas, or Create a project called Test234.",
      "If a name is missing, AI asks and waits. It will not save New company or New project. Staff still cannot change status or add milestones.",
    ],
  },
  {
    id: "automations",
    title: "Automations",
    group: "Admin",
    href: "/app/automations",
    audience: "internal",
    viewCap: "view_automations",
    keywords: ["automation", "rules", "email", "outbox", "trigger"],
    summary:
      "Automations are triggers, conditions, and email notifications. The Email outbox is the send log. Invites and assignment mail reach an inbox from your Outlook mailbox after Microsoft Mail.Send is granted.",
    steps: [
      "Open Automations.",
      "Enable or run a rule if you are an Admin.",
      "Check Email outbox. Sent means it left the workspace. Failed means it stayed in the log.",
    ],
    tips: ["Only Admin can toggle or run automations."],
  },
  {
    id: "email-domain",
    title: "Email Domain / DNS Records",
    group: "Admin",
    href: "/app/settings",
    audience: "internal",
    viewCap: "view_users",
    keywords: ["email domain", "dns", "spf", "dkim", "dmarc", "sending domain", "spam"],
    summary:
      "An email domain is the part after @. DNS records prove Uhuru may send as your company. They do not deliver mail. Sign in with Microsoft and grant Mail.Send to reach inboxes from Outlook.",
    steps: [
      "Open Settings, then Email domain, or Automations then Email domain.",
      "Add the domain you send from, such as dillonmorgan.com.",
      "Copy the SPF, DKIM, and DMARC values into your DNS host (Cloudflare, GoDaddy, or Microsoft 365).",
      "Click Check records. Verified means inboxes can see all three. Partial means some are live. Missing means none were found.",
    ],
    tips: [
      "SPF lists approved senders. DKIM signs the message. DMARC says what to do if those checks fail.",
      "Without these records, Gmail and Outlook often put Uhuru mail in spam.",
    ],
  },
  {
    id: "send-invite-mail",
    title: "Deliver invitation email",
    group: "Admin",
    href: "/app/settings",
    audience: "internal",
    viewCap: "manage_users",
    keywords: ["invite", "mail.send", "resend", "inbox", "entra", "outlook", "smtp"],
    summary:
      "Invites reach an inbox from your Outlook mailbox after you sign in with Microsoft and grant Mail.Send.",
    steps: [
      "Sign in with Microsoft as Aishwarya Phalak, the Super Admin.",
      "Open entra.microsoft.com as an Application Administrator. Go to Identity, Applications, App registrations, then the Uhuru app.",
      "Open API permissions, Add a permission, Microsoft Graph, Delegated permissions, then check Mail.Send. Add permissions.",
      "Select Grant admin consent for Dillon Morgan. Status should show Granted for Mail.Send.",
      "Confirm Authentication has the SPA redirects https://uhuruppm.com/auth/callback/ and https://www.uhuruppm.com/auth/callback/.",
      "Back in Uhuru, use Connect Outlook if needed, then add or resend an invite. Allow the Mail.Send consent popup. The outbox should move to Sent, and a copy appears in your Outlook Sent Items.",
    ],
    tips: [
      "Pick Delegated Mail.Send, not Application Mail.Send. The app sends as the signed-in admin.",
      "The Microsoft account must have an Exchange or Microsoft 365 mailbox.",
      "Sample roster names cannot sign in, so they cannot send mail.",
      "If the outbox says Failed, use Copy invite link until the sender is connected.",
    ],
  },
  {
    id: "users",
    title: "Users and roles",
    group: "Admin",
    href: "/app/settings/?section=users",
    audience: "internal",
    viewCap: "view_users",
    keywords: ["users", "roles", "permissions", "add user", "rbac", "access", "rates", "invite", "invitation"],
    summary:
      "Users & roles is the firm roster. Admin adds people, sends an invitation email, assigns a role, sets bill and cost rates, and chooses hours-only versus rates and budgets.",
    steps: [
      "Open Settings, then Users & roles. You can also open it from your profile.",
      "Admin: Add user, fill Profile, Organization, Rates, and Access.",
      "Keep Send an invitation email checked. A Microsoft mailbox with Mail.Send delivers the invite. A Gmail teammate can accept the invite without a Microsoft account.",
      "Admin: Edit to change role. That role applies on the next page they open.",
      "Open Settings, then Permissions. Type a name in User to search everyone in Users & roles. Pick a person to set permissions for that person only. Admin always keeps every permission.",
      "Open the row menu to send or resend an invite, copy the invite link, or deactivate someone.",
      "PM, Finance, and Leadership can view the roster but cannot edit it.",
    ],
    tips: [
      "Admin has every right.",
      "Leadership can see the workspace and financials, and cannot manage users.",
      "PM owns delivery and can invoice.",
      "Finance owns billing, retainers, and payment.",
      "Staff logs time and works assigned tasks.",
      "Client uses the portal only.",
    ],
  },
  {
    id: "lifecycle",
    title: "Project lifecycle",
    group: "Admin",
    href: "/app/settings",
    audience: "internal",
    viewCap: "view_users",
    keywords: ["lifecycle", "status", "transition", "draft", "active", "on hold"],
    summary:
      "Settings > Lifecycle defines who can change project status and which from-to moves are allowed. Admin always keeps the right to change status.",
    steps: [
      "Open Settings in the left nav, then Lifecycle.",
      "Check the roles allowed to change status. Admin cannot be removed.",
      "Check the matrix cells to allow a transition.",
      "Project headers use this workflow when someone moves status.",
    ],
    tips: ["Only Admin can edit the matrix. Everyone with Users access can view it."],
  },
  {
    id: "invoice-templates",
    title: "Pricing settings",
    group: "Admin",
    href: "/app/settings/?section=billing",
    audience: "internal",
    viewCap: "view_billing",
    keywords: ["invoice template", "billing settings", "progress billing", "time and materials", "tax codes", "rates", "quickbooks", "qbo"],
    summary:
      "Settings, Invoice & Pricing holds templates, rates, tax codes, payments, ledgers, catalog items, and QuickBooks. A template is a blank starting point: name, terms, and title pattern. Dollar amounts are entered on the invoice, not on the template.",
    steps: [
      "Open Settings, then Invoice & Pricing.",
      "Select Time and materials, Progress billing, Retainer period, Fixed fee milestone, or Expense recovery.",
      "Edit the name, title pattern, and terms. Leave amounts off.",
      "Rates and Tax Codes sit in the same section. Click a title to edit. Create invoice still lets you pick the same templates. Line items start empty.",
      "Open QuickBooks to connect a company, choose which customers and vendors to import, then import ledgers, products, companies, and invoices.",
    ],
    tips: ["Finance and Admin can save templates, rates, and tax codes. Amounts belong on the invoice."],
  },
  {
    id: "capabilities",
    title: "Capabilities",
    group: "Admin",
    href: "/app/settings",
    audience: "internal",
    viewCap: "view_home",
    keywords: [
      "capabilities",
      "packs",
      "modules",
      "modular",
      "enable",
      "disable",
      "project management",
      "project delivery",
      "service operations",
      "uhuru",
    ],
    summary:
      "Uhuru is one modular platform. Settings, Capabilities lets a customer enable only the packs they need: project management, project delivery, or field service operations.",
    steps: [
      "Open Settings, then Capabilities.",
      "Turn on Project management for Home, Companies, Ideas, Reports, and Automations.",
      "Turn on Project delivery for Projects, Work, Tickets, Timesheets, Resources, Retainers, and Billing.",
      "Turn on Service operations for field work: Work Journey, Work Orders, Approval Center, Recurring Services, Documents, Work Schedule, Scheduling, Employee Portal, Team Management, Instances, and Promotional Trial.",
      "Use the checkbox beside a module to turn that module on or off. The section checkbox turns every module in that section on or off.",
      "The left nav hides modules that are off.",
    ],
    tips: ["Settings, Users and roles, can hide a pack from a role even when the workspace pack is on."],
  },
  {
    id: "service-ops",
    title: "Service operations",
    group: "Service",
    href: "/app/work-orders",
    audience: "internal",
    viewCap: "view_service_ops",
    keywords: [
      "service operations",
      "field service",
      "work journey",
      "work order",
      "recurring",
      "documents",
      "work schedule",
      "scheduling",
      "approval center",
      "employee portal",
      "team management",
      "users and roles",
      "instances",
      "promotional trial",
    ],
    summary:
      "Service operations is the field pack: quote to plan to dispatch to approve. It lives in the same Uhuru workspace as project work so customers do not need a second tool.",
    steps: [
      "Confirm Service operations is on in Settings, Capabilities.",
      "Create a work order from Work Orders or Work Journey.",
      "Start work, submit for approval, then approve or send back in Approval Center.",
      "Use Recurring Services to generate the next visit, Documents for packets, and Work Schedule or Scheduling to see the crew.",
      "Field staff open Employee Portal for assignments and the weekly timesheet. Admins manage people, role packs, instances, and trials.",
    ],
    tips: ["Finance does not get this pack by default. Staff does, so they can run jobs in the field."],
  },
  {
    id: "work-orders",
    title: "Work Orders",
    group: "Service",
    href: "/app/work-orders",
    audience: "internal",
    viewCap: "view_service_ops",
    keywords: ["work order", "work orders", "field job", "dispatch", "priority"],
    summary:
      "Work Orders lists every visit. Filter by status, priority, or customer, then open a visit to start, submit, complete, approve, or send back.",
    steps: [
      "Open Work Orders and choose New Work Order.",
      "Set the project, title, customer, location, schedule, crew, and approver.",
      "Open the visit to start work, submit it for approval, or mark it complete.",
    ],
    tips: ["The same visits appear on Work Journey with the quote, project, tasks, and invoice."],
  },
  {
    id: "work-journey",
    title: "Work Journey",
    group: "Service",
    href: "/app/work-journey",
    audience: "internal",
    viewCap: "view_service_ops",
    keywords: ["work journey", "pipeline", "board", "start work", "mark complete"],
    summary: "Work Journey follows one customer job from the quote to the project, the tasks, the work orders, and the invoices.",
    steps: [
      "Open Work Journey and pick a job.",
      "Use New project or New work order, then start, submit, approve, or send back a visit.",
      "Create the invoice after the visit is completed.",
    ],
    tips: ["Approve and Send back need the manage service operations right."],
  },
  {
    id: "employee-portal",
    title: "Employee Portal",
    group: "Service",
    href: "/app/employee",
    audience: "internal",
    viewCap: "view_service_ops",
    keywords: ["employee portal", "clock in", "clock out", "jobs today", "field hours", "time off", "my schedule", "to-do", "todo"],
    summary: "Employee Portal is the crew view: a personal to-do list, assignments, this week's due items, timesheet hours, requests, and announcements.",
    steps: [
      "Open Employee Portal.",
      "My to-do list is personal. Another person who signs in sees their own list.",
      "This week's schedule shows the open to-dos that are due Monday to Friday.",
      "Open the Timesheet tab to land on the weekly timesheet.",
      "My Work lists projects, work orders, tasks, and tickets assigned to you.",
      "My Requests is time off and expenses. My Profile is your roster record.",
    ],
    tips: ["Scheduling and Team Management show the same clocks to dispatchers."],
  },
  {
    id: "promotional-trial",
    title: "Promotional Trial",
    group: "Service",
    href: "/app/promotional-trial",
    audience: "internal",
    viewCap: "view_service_ops",
    keywords: ["promotional trial", "trial", "slots", "service trial"],
    summary:
      "Promotional Trial is the field-service offer inside Dillon Morgan Consulting Inc. A new firm's own trial is chosen at Start a workspace, where the card is saved and the paid plan starts when the 14 days end.",
    steps: [
      "Open Promotional Trial inside Dillon Morgan Consulting Inc. to set days and slots, then start a service operations trial.",
      "A customer who starts a 14-day workspace trial enters a card before the workspace opens. Nothing is charged that day.",
      "On the trial end date the paid plan starts on the saved card. Cancel before that date and the plan does not start.",
    ],
    tips: ["The card number is not stored. The workspace keeps the brand, last four digits, and expiry."],
  },
  {
    id: "workspace",
    title: "Your workspace",
    group: "Overview",
    href: "/start",
    audience: "internal",
    keywords: ["workspace", "instance", "organization", "trial", "seats", "empty", "dillon morgan", "new company", "card"],
    summary:
      "Each organization gets its own workspace. Dillon Morgan Consulting Inc. records stay in that workspace and do not appear in another firm's workspace.",
    steps: [
      "Open Start a workspace and enter the organization name, work email, and seats.",
      "Choose the 14-day trial or the workspace plan. Enter a card before the workspace opens. The trial starts empty, and nothing is charged that day.",
      "The plan is $149 per month for 5 seats, then $25 per month for each extra seat. On a trial, the paid plan starts on the saved card when the 14 days end. Cancel before that date and the plan does not start.",
      "The person who confirms becomes the admin of that workspace only.",
    ],
    tips: ["A banner at the top of a customer workspace shows the organization, plan, and seat count."],
  },
  {
    id: "signin",
    title: "Sign in and sign up",
    group: "Admin",
    href: "/login",
    audience: "both",
    keywords: ["login", "sign in", "sign up", "entra", "microsoft", "email", "invite", "gmail", "workspace", "trial"],
    summary:
      "Work accounts sign in with Microsoft. Gmail and Googlemail addresses can start a workspace, sign in, and accept an invitation without a Microsoft account.",
    steps: [
      "Open Sign in and enter your email. A work account continues with Microsoft. A Gmail or Googlemail address continues with Sign in.",
      "Start a workspace from the organization page. Choose a 14-day trial or the workspace plan, enter a card, then confirm.",
      "The plan is $149 per month and includes 5 seats. Each extra seat is $25 per month. On a trial, nothing is charged that day. The paid plan starts on the saved card when the 14 days end.",
      "An admin can send an invitation from Users & roles. That invitation role is the role the person receives.",
      "A Gmail account lives in the browser that created it. Open the invitation or start link again on another browser.",
    ],
    tips: ["Nobody can self-assign Admin. An Admin assigns roles in Users & roles."],
  },
  {
    id: "portal",
    title: "Client portal",
    group: "Portal",
    href: "/portal",
    audience: "both",
    keywords: ["portal", "client", "signoff", "raise ticket", "my projects"],
    summary:
      "The client portal is for company contacts. They see shared projects, tickets, billing, and retainers for their company only.",
    steps: [
      "Sign in as a client contact an admin has invited.",
      "Projects shows shared work and pending signoffs.",
      "Raise a Ticket from the portal home.",
      "Billing and Retainers show that company's commercial records.",
    ],
    tips: ["Internal users cannot stay in the portal. Clients cannot enter /app."],
  },
  {
    id: "portal-projects",
    title: "Portal projects",
    group: "Portal",
    href: "/portal",
    audience: "portal",
    keywords: ["my projects", "signoff", "shared project", "status", "approve work"],
    summary:
      "Portal Projects shows only the work your company is invited to see. Pending signoffs sit on this page so you can approve or request changes.",
    steps: [
      "Open Projects in the portal nav.",
      "Read status, next date, and any pending signoff.",
      "Approve a signoff when the phase is ready, or send a note back to the team.",
      "Use Search to jump to a named project.",
    ],
    tips: ["If a project is missing, ask your account manager to mark it portal shared."],
  },
  {
    id: "portal-tickets",
    title: "Portal tickets",
    group: "Portal",
    href: "/portal/tickets",
    audience: "portal",
    keywords: ["raise ticket", "support", "service request", "reply"],
    summary:
      "Portal Tickets is how your company asks for help. New tickets land on the internal Tickets list for the delivery team.",
    steps: [
      "Open Tickets in the portal.",
      "Raise a ticket with subject, priority, and detail.",
      "Reply on the thread when the team asks a question.",
      "Watch status as the team works the request.",
    ],
    tips: ["Keep one ticket per request so SLA and replies stay easy to follow."],
  },
  {
    id: "portal-billing",
    title: "Portal billing",
    group: "Portal",
    href: "/portal/billing",
    audience: "portal",
    keywords: ["invoice", "amount due", "pay", "statement"],
    summary:
      "Portal Billing lists invoices for your company. You can open an invoice and see amount, status, and the work it covers.",
    steps: [
      "Open Billing in the portal.",
      "Click an invoice to read lines and status.",
      "Follow up with Finance if a payment status looks wrong.",
    ],
    tips: ["Internal Staff cannot see Billing. Your portal login is the client view of the same invoices."],
  },
  {
    id: "portal-retainers",
    title: "Portal retainers",
    group: "Portal",
    href: "/portal/retainers",
    audience: "portal",
    keywords: ["retainer", "hours used", "period", "prepaid"],
    summary:
      "Portal Retainers shows your recurring contracts, remaining hours, and open periods.",
    steps: [
      "Open Retainers in the portal.",
      "Read used versus budget hours on the current period.",
      "Open Billing if a period produced an invoice.",
    ],
    tips: ["Hours come from approved timesheets on that retainer."],
  },
];

export const HELP_GROUPS = ["Overview", "Deliver", "Clients", "Value", "Align", "Service", "Admin", "Portal"];

export function articlesForAudience(audience: HelpAudience) {
  return HELP_ARTICLES.filter(
    (article) => (article.audience === audience || article.audience === "both") && liveHelpHref(article.href),
  );
}

export function findArticle(id: string) {
  return HELP_ARTICLES.find((article) => article.id === id);
}

export const ROLE_HELP: Record<Role, string> = {
  admin:
    "Admin has every right: every module, capability packs, user management, lifecycle, invoices, payments, and automations.",
  leadership:
    "Leadership can see almost the whole workspace, edit ideas, and see financials. Leadership cannot manage users, run automations, or record invoice payment.",
  pm: "Project Managers own delivery: projects, plan, team, files, invoices, time approval, and ideas. They can view Users & roles but cannot add or edit people. They cannot configure lifecycle or automations.",
  finance:
    "Finance owns companies commercially: billing, retainers, expenses, payments, and time approval. Finance cannot open Ideas, Work, Tickets, or Automations, and cannot edit a project plan.",
  staff:
    "Staff works assigned tasks, tickets, and their own timesheets. They can submit ideas and expenses. They cannot create projects or companies, open Billing or Reports, or manage users. Budgets stay Hidden unless an Admin grants rates and budgets.",
  client:
    "Client contacts use the portal only: shared projects, tickets, billing, and retainers for their company.",
};
