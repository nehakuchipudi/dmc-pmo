import { initialsFromName } from "./seed";
import type {
  ActivityItem,
  Company,
  CompanyAddress,
  CompanyAsset,
  Contact,
  Expense,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  Milestone,
  Project,
  ProjectFile,
  ProjectNote,
  ProjectStatus,
  ResourceAllocation,
  Task,
  TeamMember,
  Ticket,
  TicketPriority,
  TicketStatus,
  TimeEntry,
} from "./types";

export const ACCELO_DEPLOYMENT = "dillon-morgan-consulting";
export const ACCELO_CLIENT_ID = "6e410b11e1@dillon-morgan-consulting.accelo.com";

export const ACCELO_RESOURCES = [
  "staff",
  "companies",
  "contacts",
  "affiliations",
  "jobs",
  "milestones",
  "tasks",
  "contributors",
  "issues",
  "invoices",
  "invoice_lines",
  "expenses",
  "resources",
  "assets",
  "streams",
  "activities",
] as const;

export type AcceloResource = (typeof ACCELO_RESOURCES)[number];

export type AcceloCompanyRow = {
  id: string;
  name: string;
  website?: string;
  phone?: string;
  fax?: string;
  notes?: string;
  status: Company["status"];
  statusTitle?: string;
  address?: string;
  addressParts?: CompanyAddress | null;
  accountManager?: string;
  createdAt?: string;
  customId?: string;
};
export type AcceloStaffRow = {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  title?: string;
  timezone?: string;
  active: boolean;
};
export type AcceloContactRow = {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  salutation?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  title?: string;
  notes?: string;
  companyId?: string;
  defaultAffiliationId?: string;
};
export type AcceloAffiliationRow = {
  id?: string;
  contactId: string;
  companyId: string;
  email?: string;
  phone?: string;
  mobile?: string;
  title?: string;
  address?: string;
  portal?: Contact["portal"];
};
export type AcceloStreamRow = {
  id: string;
  projectId?: string;
  companyId?: string;
  milestoneId?: string;
  subject: string;
  body?: string;
  medium?: string;
  actor?: string;
  date?: string;
};
export type AcceloJobRow = {
  id: string;
  number?: number;
  name: string;
  companyId?: string;
  companyName?: string;
  manager?: string;
  projectType?: string;
  status: ProjectStatus;
  start?: string;
  due?: string;
  description?: string;
  budgetAmount?: number;
  budgetHours?: number;
  loggedHours?: number;
  earnedAmount?: number;
  progress?: number;
  managerId?: string;
  contactId?: string;
  contactName?: string;
  contactTitle?: string;
};
export type AcceloInvoiceRow = {
  id: string;
  number: string;
  title?: string;
  companyId?: string;
  companyName?: string;
  projectId?: string;
  projectName?: string;
  amount: number;
  outstanding: number;
  tax?: number;
  raised?: string;
  due?: string;
  status: InvoiceStatus;
  owner?: string;
  modifiedBy?: string;
  modifiedAt?: string;
  billToContactId?: string;
  billToName?: string;
  notes?: string;
};
export type AcceloInvoiceLineRow = {
  id: string;
  invoiceId: string;
  description: string;
  quantity?: number;
  rate?: number;
  amount: number;
  tax?: number;
  kind: InvoiceLineItem["kind"];
  ordering?: number;
};
export type AcceloMilestoneRow = {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  start?: string;
  due?: string;
  status: Milestone["status"];
  kind: Milestone["kind"];
  parentId?: string;
  sortOrder?: number;
  assignee?: string;
  assigneeId?: string;
  awardAmount?: number;
};
export type AcceloTaskRow = {
  id: string;
  name: string;
  projectId?: string;
  milestoneId?: string;
  assignee?: string;
  status: Task["status"];
  priority: Task["priority"];
  start?: string;
  due?: string;
  estimateHours?: number;
  hourlyRate?: number;
  sortOrder?: number;
  progress?: number;
};
export type AcceloContributorRow = {
  id: string;
  projectId: string;
  memberId?: string;
  contactId?: string;
  role?: string;
  description?: string;
};
export type AcceloExpenseRow = {
  id: string;
  projectId: string;
  title?: string;
  vendor: string;
  amount: number;
  date?: string;
  status: Expense["status"];
  note?: string;
  owner?: string;
};
export type AcceloFileRow = {
  id: string;
  name: string;
  kind: ProjectFile["kind"];
  sizeKb: number;
  folder?: string;
  projectId?: string;
  companyId?: string;
  invoiceId?: string;
  milestoneId?: string;
};
export type AcceloAssetRow = {
  id: string;
  companyId: string;
  name: string;
  kind: CompanyAsset["kind"];
  status: CompanyAsset["status"];
  owner?: string;
  projectId?: string;
  note?: string;
};
export type AcceloIssueRow = {
  id: string;
  number: number;
  subject: string;
  companyId?: string;
  companyName?: string;
  projectId?: string;
  priority: TicketPriority;
  assignee: string;
  status: TicketStatus;
  submitted?: string;
};
export type AcceloTimeRow = {
  id: string;
  staffId?: string;
  userName?: string;
  projectId?: string;
  projectName?: string;
  date?: string;
  hours: number;
  billable: boolean;
  note: string;
};

export type AcceloBatch = {
  companies?: AcceloCompanyRow[];
  staff?: AcceloStaffRow[];
  contacts?: AcceloContactRow[];
  affiliations?: AcceloAffiliationRow[];
  jobs?: AcceloJobRow[];
  milestones?: AcceloMilestoneRow[];
  tasks?: AcceloTaskRow[];
  contributors?: AcceloContributorRow[];
  invoices?: AcceloInvoiceRow[];
  invoiceLines?: AcceloInvoiceLineRow[];
  expenses?: AcceloExpenseRow[];
  resources?: AcceloFileRow[];
  assets?: AcceloAssetRow[];
  streams?: AcceloStreamRow[];
  issues?: AcceloIssueRow[];
  activities?: AcceloTimeRow[];
};

export type AcceloWorkspace = {
  companies: Company[];
  contacts: Contact[];
  projects: Project[];
  invoices: Invoice[];
  tickets: Ticket[];
  timeEntries: TimeEntry[];
  team: TeamMember[];
  milestones?: Milestone[];
  tasks?: Task[];
  allocations?: ResourceAllocation[];
  expenses?: Expense[];
  activities?: ActivityItem[];
  companyAssets?: CompanyAsset[];
};

function upsert<T extends { id: string }>(rows: T[], incoming: T[]): T[] {
  const map = new Map(rows.map((row) => [row.id, row]));
  for (const row of incoming) map.set(row.id, { ...map.get(row.id), ...row });
  return [...map.values()];
}

function companyStub(id: string, name: string): Company {
  const label = name.trim() || "Untitled company";
  return {
    id,
    name: label,
    initials: initialsFromName(label),
    status: "Active",
    companyKind: "Client",
    accountManager: "",
    openProjects: 0,
    openTickets: 0,
    lastActivity: "",
    industry: "",
    billingTerms: "Net 30",
    portalContacts: 0,
    tags: [],
    notes: "",
  };
}

function customField(fields: Company["customFields"], label: string, value?: string) {
  const text = (value || "").trim();
  const id = `accelo-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const next = (fields || []).filter((field) => field.id !== id);
  if (text) next.push({ id, label, value: text });
  return next;
}

const PLACEHOLDER_COMPANY_NAME = /^(accelo( company)?|untitled company)$/i;

export function realCompanyName(name?: string) {
  const text = (name || "").trim();
  if (!text || PLACEHOLDER_COMPANY_NAME.test(text)) return "";
  return text;
}

function ensureCompany(companies: Company[], id: string, name?: string) {
  if (!id) return companies;
  const incoming = realCompanyName(name);
  const existing = companies.find((company) => company.id === id);
  if (!existing) return [companyStub(id, incoming || "Untitled company"), ...companies];
  if (!incoming || realCompanyName(existing.name)) return companies;
  return companies.map((company) => (company.id === id ? { ...company, name: incoming, initials: initialsFromName(incoming) } : company));
}

function labelFromCompany(companyName: string | undefined, fallback?: string) {
  return realCompanyName(companyName) || realCompanyName(fallback) || "";
}

function commentNote(id: string, author: string | undefined, body: string | undefined, notes: ProjectNote[]) {
  const text = (body || "").trim();
  if (!text) return notes;
  const note: ProjectNote = {
    id: `${id}-comment`,
    author: author || "Staff",
    body: text,
    createdAt: "",
    visibility: "internal",
  };
  return upsert(notes, [note]);
}

function placeOnProject(allocations: ResourceAllocation[], project: Project, member: TeamMember | undefined, role: string) {
  if (!member) return allocations;
  const existing = allocations.find((row) => row.projectId === project.id && row.memberId === member.id);
  const next: ResourceAllocation = {
    id: existing?.id || `accelo-alloc-${project.id}-${member.id}`,
    memberId: member.id,
    memberName: member.name,
    projectId: project.id,
    projectName: project.name,
    allocationPct: existing?.allocationPct ?? 0,
    hoursPerWeek: existing?.hoursPerWeek ?? 0,
    start: project.start || existing?.start || "",
    end: project.due || existing?.end || "",
    projectRole: existing?.projectRole || role,
    responsibility: existing?.responsibility || "",
  };
  return upsert(allocations, [next]);
}

function fillAcceloBudgets(projects: Project[], milestones: Milestone[], invoices: Invoice[]) {
  return projects.map((project) => {
    if (!project.id.startsWith("accelo-job-") || (project.budgetAmount || 0) > 0) return project;
    const phaseSum = milestones
      .filter((row) => row.projectId === project.id && !row.parentId)
      .reduce((sum, row) => sum + (row.awardAmount || 0), 0);
    const invoiceSum = invoices
      .filter((row) => row.projectId === project.id)
      .reduce((sum, row) => sum + (row.amount || 0), 0);
    const budgetAmount = Math.round((phaseSum || invoiceSum) * 100) / 100;
    if (!budgetAmount) return project;
    const earned = project.earnedAmount || 0;
    return { ...project, budgetAmount, progress: Math.min(100, Math.round((earned / budgetAmount) * 100)) };
  });
}

export function applyAcceloBatch(state: AcceloWorkspace, batch: AcceloBatch): AcceloWorkspace {
  let companies = state.companies;
  let contacts = state.contacts;
  let projects = state.projects;
  let invoices = state.invoices;
  let tickets = state.tickets;
  let timeEntries = state.timeEntries;
  let team = state.team;
  let milestones = state.milestones || [];
  let tasks = state.tasks || [];
  let allocations = state.allocations || [];
  let expenses = state.expenses || [];
  let activities = state.activities || [];
  let companyAssets = state.companyAssets || [];
  const defaultAffiliation = new Map<string, string>();

  if (batch.companies?.length) {
    companies = upsert(
      companies,
      batch.companies.filter((row) => row.name.trim()).map((row) => {
        const prior = companies.find((company) => company.id === row.id) || companyStub(row.id, realCompanyName(row.name) || "Untitled company");
        const name = realCompanyName(row.name) || realCompanyName(prior.name) || prior.name || "Untitled company";
        return {
        ...prior,
        id: row.id,
        name,
        initials: initialsFromName(name),
        status: row.status,
        website: row.website || "",
        phone: row.phone || "",
        fax: row.fax || "",
        notes: row.notes || "",
        address: row.address || prior.address || "",
        addresses: row.addressParts ? [row.addressParts] : prior.addresses || [],
        accountManager: row.accountManager || prior.accountManager || "",
        createdAt: row.createdAt || prior.createdAt || "",
        customFields: customField(customField(prior.customFields, "Accelo status", row.statusTitle), "Accelo id", row.customId),
      };
      }),
    );
  }

  if (batch.staff?.length) {
    const incoming: TeamMember[] = batch.staff
      .filter((row) => row.name.trim())
      .map((row) => {
        const existing = team.find((member) => member.id === row.id || (row.email && member.email.toLowerCase() === row.email.toLowerCase()));
        return {
          id: existing?.id || row.id,
          name: row.name.trim(),
          firstName: row.firstName || existing?.firstName,
          lastName: row.lastName || existing?.lastName,
          email: row.email || existing?.email || "",
          phone: row.phone || existing?.phone,
          mobile: row.mobile || existing?.mobile,
          timezone: row.timezone || existing?.timezone,
          title: row.title || existing?.title || "",
          initials: initialsFromName(row.name),
          role: existing?.role || "staff",
          active: row.active,
        };
      });
    team = upsert(team, incoming);
  }

  if (batch.contacts?.length) {
    for (const row of batch.contacts) {
      if (row.companyId) companies = ensureCompany(companies, row.companyId);
    }
    contacts = upsert(
      contacts,
      batch.contacts.filter((row) => row.name.trim()).map((row) => {
        if (row.defaultAffiliationId) defaultAffiliation.set(row.id, row.defaultAffiliationId);
        const company = companies.find((item) => item.id === row.companyId);
        const prior = contacts.find((item) => item.id === row.id);
        return {
          id: row.id,
          name: row.name.trim(),
          firstName: row.firstName || prior?.firstName,
          lastName: row.lastName || prior?.lastName,
          salutation: row.salutation || prior?.salutation,
          initials: initialsFromName(row.name),
          companyId: company?.id || prior?.companyId || "",
          companyName: labelFromCompany(company?.name, prior?.companyName),
          title: prior?.title || "",
          email: row.email || prior?.email || "",
          phone: row.phone || prior?.phone,
          mobile: row.mobile || prior?.mobile,
          notes: row.notes || prior?.notes || "",
          portal: prior?.portal || "Not Invited",
          lastInteraction: prior?.lastInteraction || "",
        };
      }),
    );
  }

  if (batch.affiliations?.length) {
    for (const row of batch.affiliations) companies = ensureCompany(companies, row.companyId);
    contacts = contacts.map((contact) => {
      const links = (batch.affiliations || []).filter((row) => row.contactId === contact.id);
      const preferred = links.find((row) => row.id && row.id === defaultAffiliation.get(contact.id)) || links.find((row) => !contact.companyId || row.companyId === contact.companyId) || links[0];
      if (!preferred) return contact;
      const company = companies.find((item) => item.id === preferred.companyId);
      const address = preferred.address && !(contact.notes || "").includes(preferred.address) ? preferred.address : "";
      return {
        ...contact,
        companyId: company?.id || contact.companyId,
        companyName: labelFromCompany(company?.name, contact.companyName),
        email: preferred.email || contact.email,
        phone: preferred.phone || contact.phone,
        mobile: preferred.mobile || contact.mobile,
        title: preferred.title || contact.title,
        portal: preferred.portal === "Enabled" ? "Enabled" : contact.portal,
        notes: [contact.notes, address].filter(Boolean).join("\n"),
      };
    });
  }

  if (batch.jobs?.length) {
    for (const row of batch.jobs) {
      if (row.companyId) companies = ensureCompany(companies, row.companyId, row.companyName);
    }
    projects = upsert(
      projects,
      batch.jobs.filter((row) => row.name.trim()).map((row) => {
        const company = companies.find((item) => item.id === row.companyId) || companies.find((item) => item.name.toLowerCase() === (row.companyName || "").toLowerCase());
        const prior = projects.find((item) => item.id === row.id);
        const next: Project = {
          id: row.id,
          number: row.number ?? prior?.number,
          name: row.name.trim(),
          companyId: company?.id || prior?.companyId || "",
          companyName: labelFromCompany(company?.name, row.companyName) || realCompanyName(prior?.companyName) || "",
          manager: row.manager ?? prior?.manager ?? "",
          progress: row.progress ?? prior?.progress ?? 0,
          status: row.status,
          due: row.due || prior?.due || "",
          start: row.start || prior?.start || "",
          budgetHours: row.budgetHours ?? prior?.budgetHours ?? 0,
          loggedHours: row.loggedHours ?? prior?.loggedHours ?? 0,
          marginPct: prior?.marginPct || 0,
          portalShared: prior?.portalShared || false,
          portalContacts: prior?.portalContacts || 0,
          projectType: row.projectType ?? prior?.projectType ?? "",
          description: row.description || prior?.description || "",
          budgetAmount: row.budgetAmount ?? prior?.budgetAmount ?? 0,
          earnedAmount: row.earnedAmount ?? prior?.earnedAmount,
          contactId: row.contactId || prior?.contactId,
          contactName: row.contactName || prior?.contactName,
          materials: prior?.materials || [],
          files: prior?.files || [],
          notes: commentNote(row.id, row.manager, row.description, prior?.notes || []),
          scope: prior?.scope || { objectives: "", inScope: [], outOfScope: [], deliverables: [], assumptions: [] },
        };
        return next;
      }),
    );
    for (const row of batch.jobs) {
      const project = projects.find((item) => item.id === row.id);
      if (!project) continue;
      if (row.contactId && project.companyId) {
        companies = companies.map((company) =>
          company.id === project.companyId && !company.primaryContactId ? { ...company, primaryContactId: row.contactId } : company,
        );
        contacts = contacts.map((contact) => {
          if (contact.id !== row.contactId) return contact;
          const ids = new Set(contact.projectIds || []);
          ids.add(project.id);
          return { ...contact, title: contact.title || row.contactTitle || "", projectIds: [...ids] };
        });
      }
      const manager = team.find((member) => member.id === row.managerId) || team.find((member) => row.manager && member.name.toLowerCase() === row.manager.toLowerCase());
      allocations = placeOnProject(allocations, project, manager, "Project Manager");
    }
  }

  if (batch.invoices?.length) {
    for (const row of batch.invoices) {
      if (row.companyId) companies = ensureCompany(companies, row.companyId, row.companyName);
    }
    invoices = upsert(
      invoices,
      batch.invoices.map((row) => {
        const project = projects.find((item) => item.id === row.projectId);
        const company = companies.find((item) => item.id === row.companyId) || companies.find((item) => item.id === project?.companyId);
        const paid = Math.max(0, row.amount - row.outstanding);
        const prior = invoices.find((item) => item.id === row.id);
        return {
          id: row.id,
          number: row.number,
          companyId: company?.id || prior?.companyId || "",
          companyName: labelFromCompany(company?.name, row.companyName) || realCompanyName(project?.companyName) || realCompanyName(prior?.companyName) || "",
          projectId: row.projectId || prior?.projectId || "",
          amount: row.amount,
          terms: "Imported",
          due: row.due || prior?.due || "",
          status: row.status,
          title: row.title || prior?.title,
          owner: row.owner || prior?.owner,
          manager: row.owner || prior?.manager,
          billToContactId: row.billToContactId || prior?.billToContactId,
          billToName: row.billToName || prior?.billToName,
          billToLines: row.billToName ? [row.billToName] : prior?.billToLines,
          reference: project?.name || row.projectName || prior?.reference,
          description: row.notes || prior?.description,
          modifiedBy: row.modifiedBy || prior?.modifiedBy,
          modifiedAt: row.modifiedAt || prior?.modifiedAt,
          taxAmount: row.tax ?? prior?.taxAmount,
          raised: row.raised || prior?.raised,
          currency: "USD",
          lineItems: prior?.lineItems?.length
            ? prior.lineItems
            : [{ id: `${row.id}-line`, kind: "service" as const, description: row.title || "Invoice", amount: row.amount, includeInPdf: true }],
          payments: paid > 0 ? [{ id: `${row.id}-pay`, date: row.raised || row.due || "", description: "Payment recorded in Accelo", amount: paid }] : prior?.payments || [],
          quickbooksError: undefined,
        };
      }),
    );
  }

  if (batch.invoiceLines?.length) {
    const grouped = new Map<string, AcceloInvoiceLineRow[]>();
    for (const line of batch.invoiceLines) {
      const rows = grouped.get(line.invoiceId) || [];
      rows.push(line);
      grouped.set(line.invoiceId, rows);
    }
    invoices = invoices.map((invoice) => {
      const lines = grouped.get(invoice.id);
      if (!lines?.length) return invoice;
      const lineItems: InvoiceLineItem[] = [...lines]
        .sort((a, b) => (a.ordering || 0) - (b.ordering || 0))
        .map((line) => ({
          id: line.id,
          kind: line.kind,
          description: line.description,
          quantity: line.quantity,
          rate: line.rate,
          amount: line.amount,
          taxPct: line.amount > 0 && line.tax ? Math.round((line.tax / line.amount) * 10000) / 100 : 0,
          includeInPdf: true,
        }));
      return { ...invoice, lineItems, amount: invoice.amount || lineItems.reduce((sum, line) => sum + line.amount, 0) };
    });
    for (const [invoiceId, lines] of grouped) {
      const invoice = invoices.find((item) => item.id === invoiceId);
      if (!invoice?.projectId) continue;
      const materials = lines
        .filter((line) => line.kind === "material")
        .map((line) => ({
          id: line.id,
          item: "Material",
          title: line.description,
          qty: line.quantity || 1,
          purchasePrice: 0,
          salePrice: line.rate || line.amount,
        }));
      if (!materials.length) continue;
      projects = projects.map((project) => (project.id === invoice.projectId ? { ...project, materials: upsert(project.materials || [], materials) } : project));
    }
  }

  if (batch.streams?.length) {
    const incoming: ActivityItem[] = batch.streams.map((row) => {
      const milestone = milestones.find((item) => item.id === row.milestoneId);
      const project = projects.find((item) => item.id === (row.projectId || milestone?.projectId));
      const date = row.date || "";
      const subject = row.subject || "Note";
      const body = row.body || "";
      const showBody = Boolean(body && body !== subject);
      return {
        id: row.id,
        companyId: row.companyId || project?.companyId,
        projectId: project?.id || row.projectId || milestone?.projectId,
        type: "comment",
        actor: row.actor || "Staff",
        action: showBody ? body : subject,
        text: body || subject,
        entityType: row.medium || "Note",
        entityLabel: showBody ? subject : row.medium || "Note",
        at: date ? `${date}T12:00:00` : undefined,
        when: date,
      };
    });
    activities = upsert(activities, incoming);
  }

  if (batch.milestones?.length) {
    milestones = upsert(
      milestones,
      batch.milestones.filter((row) => row.name.trim()).map((row) => {
        const prior = milestones.find((item) => item.id === row.id);
        const next: Milestone = {
          id: row.id,
          projectId: row.projectId,
          name: row.name.trim(),
          start: row.start || prior?.start || "",
          due: row.due || prior?.due || "",
          status: row.status,
          kind: row.kind,
          parentId: row.parentId || undefined,
          sortOrder: row.sortOrder ?? prior?.sortOrder,
          assignee: row.assignee || prior?.assignee,
          awardAmount: row.awardAmount ?? prior?.awardAmount,
        };
        return next;
      }),
    );
  }

  if (batch.tasks?.length) {
    tasks = upsert(
      tasks,
      batch.tasks.filter((row) => row.name.trim()).map((row) => {
        const milestone = milestones.find((item) => item.id === row.milestoneId);
        const project = projects.find((item) => item.id === (row.projectId || milestone?.projectId));
        const prior = tasks.find((item) => item.id === row.id);
        const next: Task = {
          id: row.id,
          name: row.name.trim(),
          projectId: project?.id || row.projectId || milestone?.projectId || prior?.projectId || "",
          projectName: project?.name || prior?.projectName || "",
          milestoneId: row.milestoneId || prior?.milestoneId,
          assignee: row.assignee || prior?.assignee || "Unassigned",
          assigneeInitials: initialsFromName(row.assignee || prior?.assignee || ""),
          status: row.status,
          priority: row.priority,
          progress: row.progress ?? prior?.progress ?? 0,
          due: row.due || prior?.due || "",
          start: row.start || prior?.start || "",
          clientEditable: prior?.clientEditable || false,
          estimateHours: row.estimateHours ?? prior?.estimateHours ?? 0,
          hourlyRate: row.hourlyRate || prior?.hourlyRate,
          sortOrder: row.sortOrder ?? prior?.sortOrder,
          links: prior?.links || [],
        };
        return next;
      }),
    );
  }

  if (batch.contributors?.length) {
    for (const row of batch.contributors) {
      const project = projects.find((item) => item.id === row.projectId);
      const member = team.find((item) => item.id === row.memberId);
      if (!project || !member) continue;
      allocations = placeOnProject(allocations, project, member, row.role || "Specialist");
    }
  }

  if (batch.expenses?.length) {
    expenses = upsert(
      expenses,
      batch.expenses.map((row) => {
        const project = projects.find((item) => item.id === row.projectId);
        const prior = expenses.find((item) => item.id === row.id);
        const next: Expense = {
          id: row.id,
          vendor: row.vendor,
          projectId: row.projectId,
          projectName: project?.name || prior?.projectName || "",
          companyId: project?.companyId,
          companyName: project?.companyName,
          amount: row.amount,
          status: row.status,
          date: row.date || prior?.date || "",
          note: row.note || prior?.note || "",
          title: row.title || prior?.title,
          owner: row.owner || prior?.owner,
        };
        return next;
      }),
    );
  }

  if (batch.resources?.length) {
    for (const row of batch.resources) {
      const file: ProjectFile = { id: row.id, folder: row.folder || "Accelo", name: row.name, kind: row.kind, sizeKb: row.sizeKb };
      const milestone = milestones.find((item) => item.id === row.milestoneId);
      const invoice = invoices.find((item) => item.id === row.invoiceId);
      const projectId = row.projectId || milestone?.projectId || invoice?.projectId || "";
      if (projectId) {
        projects = projects.map((project) => (project.id === projectId ? { ...project, files: upsert(project.files || [], [file]) } : project));
      }
      if (row.companyId) {
        companies = companies.map((company) => (company.id === row.companyId ? { ...company, files: upsert(company.files || [], [file]) } : company));
      }
      if (row.invoiceId) {
        invoices = invoices.map((item) =>
          item.id === row.invoiceId
            ? {
                ...item,
                deliverableDocs: upsert(item.deliverableDocs || [], [{ id: row.id, name: row.name, kind: row.kind, sizeKb: row.sizeKb, folder: row.folder, source: "project" as const, fileId: row.id }]),
              }
            : item,
        );
      }
    }
  }

  if (batch.assets?.length) {
    companyAssets = upsert(
      companyAssets,
      batch.assets.filter((row) => row.name.trim()).map((row) => {
        const prior = companyAssets.find((item) => item.id === row.id);
        const next: CompanyAsset = {
          id: row.id,
          companyId: row.companyId,
          name: row.name.trim(),
          kind: row.kind,
          status: row.status,
          owner: row.owner || prior?.owner || "",
          projectId: row.projectId || prior?.projectId,
          note: row.note || prior?.note || "",
        };
        return next;
      }),
    );
  }

  if (batch.issues?.length) {
    for (const row of batch.issues) {
      if (row.companyId) companies = ensureCompany(companies, row.companyId, row.companyName);
    }
    tickets = upsert(
      tickets,
      batch.issues.map((row) => {
        const company = companies.find((item) => item.id === row.companyId);
        return {
          id: row.id,
          number: row.number,
          subject: row.subject,
          companyId: company?.id || "",
          companyName: labelFromCompany(company?.name, row.companyName),
          projectId: row.projectId,
          priority: row.priority,
          assignee: row.assignee || "Unassigned",
          slaDue: row.submitted || "",
          status: row.status,
          submitted: row.submitted || "",
        };
      }),
    );
  }

  if (batch.activities?.length) {
    timeEntries = upsert(
      timeEntries,
      batch.activities
        .filter((row) => row.hours > 0)
        .map((row) => {
          const staff = team.find((member) => member.id === `accelo-staff-${row.staffId}` || (row.userName && member.name === row.userName));
          const project = projects.find((item) => item.id === row.projectId);
          return {
            id: row.id,
            userName: staff?.name || row.userName || "Accelo",
            projectId: project?.id || row.projectId || "",
            projectName: project?.name || row.projectName || "Accelo",
            date: row.date || "",
            hours: row.hours,
            billable: row.billable,
            note: row.note,
            status: "Approved" as const,
          };
        }),
    );
  }

  projects = fillAcceloBudgets(projects, milestones, invoices);
  const healed = healCompanyNames({ companies, contacts, projects, invoices, tickets });
  return { companies: healed.companies, contacts: healed.contacts, projects: healed.projects, invoices: healed.invoices, tickets: healed.tickets, timeEntries, team, milestones, tasks, allocations, expenses, activities, companyAssets };
}

export function repairPlaceholderCompanies(state: Pick<AcceloWorkspace, "companies" | "contacts" | "projects" | "invoices" | "tickets">) {
  const healed = healCompanyNames(state);
  if (!healed.changed) return null;
  return {
    companies: healed.companies,
    contacts: healed.contacts,
    projects: healed.projects,
    invoices: healed.invoices,
    tickets: healed.tickets,
  };
}

function healCompanyNames(state: Pick<AcceloWorkspace, "companies" | "contacts" | "projects" | "invoices" | "tickets">) {
  const learned = new Map<string, string>();
  const remember = (id: string | undefined, name: string | undefined) => {
    const label = realCompanyName(name);
    if (id && label && !learned.has(id)) learned.set(id, label);
  };
  for (const company of state.companies) remember(company.id, company.name);
  for (const project of state.projects) remember(project.companyId, project.companyName);
  for (const contact of state.contacts) remember(contact.companyId, contact.companyName);
  for (const invoice of state.invoices) remember(invoice.companyId, invoice.companyName);
  for (const ticket of state.tickets) remember(ticket.companyId, ticket.companyName);

  let changed = false;
  const companies = state.companies.map((company) => {
    const label = realCompanyName(company.name) || learned.get(company.id) || "";
    const nextName = label || company.name;
    const openProjects = company.id.startsWith("accelo-co-")
      ? state.projects.filter((project) => project.companyId === company.id && project.status !== "Completed" && project.status !== "Cancelled").length
      : company.openProjects;
    const openTickets = company.id.startsWith("accelo-co-")
      ? state.tickets.filter((ticket) => ticket.companyId === company.id && ticket.status !== "Resolved").length
      : company.openTickets;
    if (nextName === company.name && company.initials === initialsFromName(nextName) && openProjects === company.openProjects && openTickets === company.openTickets) return company;
    changed = true;
    return { ...company, name: nextName, initials: initialsFromName(nextName), openProjects, openTickets };
  });
  const names = new Map(companies.map((company) => [company.id, realCompanyName(company.name)]));
  const relabel = <T extends { companyId?: string; companyName?: string }>(rows: T[]) =>
    rows.map((row) => {
      const label = row.companyId ? names.get(row.companyId) : "";
      if (!label || row.companyName === label) return row;
      changed = true;
      return { ...row, companyName: label };
    });
  const contacts = relabel(state.contacts);
  const projects = relabel(state.projects);
  const invoices = relabel(state.invoices);
  const tickets = relabel(state.tickets);
  return { companies, contacts, projects, invoices, tickets, changed };
}

export async function connectAccelo(secret: string) {
  const res = await fetch("/api/accelo/connect", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; connected?: boolean };
  if (res.status === 404) return { ok: false as const, error: "The Accelo API is not on this host." };
  if (!res.ok) return { ok: false as const, error: data.error || "Accelo did not accept the client secret." };
  return { ok: true as const };
}

export function acceloImportEnabled(connected: boolean, busy: "count" | "import" | null) {
  return connected && busy !== "import";
}

export async function countAcceloPage(resource: AcceloResource, page: number, pass = "") {
  const extra = pass ? `&pass=${encodeURIComponent(pass)}` : "";
  const res = await fetch(`/api/accelo/count?resource=${resource}&page=${page}${extra}`, { credentials: "include" });
  const data = (await res.json().catch(() => ({}))) as { count?: number; done?: boolean; error?: string };
  if (!res.ok) return { ok: false as const, error: data.error || "Accelo could not be counted." };
  return { ok: true as const, count: data.count || 0, done: Boolean(data.done) };
}

export async function pullAcceloPage(resource: AcceloResource, page: number, pass = "") {
  const extra = pass ? `&pass=${encodeURIComponent(pass)}` : "";
  const res = await fetch(`/api/accelo/pull?resource=${resource}&page=${page}${extra}`, { credentials: "include" });
  const data = (await res.json().catch(() => ({}))) as { rows?: AcceloBatch[keyof AcceloBatch]; done?: boolean; error?: string };
  if (!res.ok) return { ok: false as const, error: data.error || "Accelo could not be read." };
  return { ok: true as const, rows: data.rows || [], done: Boolean(data.done) };
}
