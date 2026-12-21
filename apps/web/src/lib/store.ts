"use client";

import { create } from "zustand";
import {
  initialsFromName,
  seedActivities,
  seedAutomations,
  seedCompanies,
  seedCompanyAssets,
  seedContacts,
  seedEmailOutbox,
  seedBillMaterials,
  seedExpenses,
  seedInvoices,
  seedInvoiceTemplates,
  seedMilestones,
  seedNotifications,
  seedOpportunities,
  seedProjects,
  seedPurchases,
  seedRetainers,
  seedRetainerPeriods,
  seedTasks,
  seedTeam,
  seedTicketMessages,
  seedTickets,
  seedTimeEntries,
  uid,
  users,
} from "./seed";
import { adjustOpenTickets } from "./ticket-counts";
import { isSuperAdminEmail, roleForNewSession, sameRosterEmail } from "./access";
import { activeInstanceId, isDmcInstance, readActiveInstance } from "./instances";
import { DMC_INSTANCE_NAME } from "./service-ops";
import { allAccounts, findAccount, findAccountByEmail, readAccountExtras, upsertDirectoryUser, writeAccountExtras } from "./directory";
import { applyTeamRole, bindRoleGrants, bindUserGrants, can, defaultRoleGrants, isAssignedName, roleGrantList, withRoleGrant, withUserGrant, withoutUserGrants, type Capability, type EditableRole, type RoleGrants, type UserGrants } from "./rbac";
import { makeActivity } from "./activity";
import {
  DEFAULT_PROJECT_WORKFLOW,
  canChangeProjectStatus,
  isValidProjectTransition,
  normalizeProjectStatus,
  toggleWorkflowTransition,
} from "./project-lifecycle";
import { weeklyHoursFromAllocation } from "./project-team";
import { mentionedPeople } from "./mentions";
import {
  OWNER_ROLE,
  memberAssignmentBody,
  memberAssignmentSubject,
  projectAssignmentBody,
  projectAssignmentSubject,
  projectHref,
  resolveNotifyEmail,
} from "./project-notify";
import {
  inviteLandingHref,
  userInviteBody,
  userInviteSubject,
} from "./user-invite";
import { deliverMail, type MailDelivery } from "./deliver-mail";
import { feedbackMail, type FeedbackSender } from "./feedback";
import {
  seedAllocations,
  seedBenefits,
  seedDependencies,
  seedGates,
  seedIdeas,
  seedIssues,
  seedObjectives,
  seedPortfolios,
  seedRisks,
} from "./ppm-seed";
import { EMPTY_WORKSPACE_GENERATION } from "./workspace-snapshot";
import {
  childTasksOutsideMilestone,
  childTasksOutsideTask,
  defaultDatesInWindow,
  outsideParentMessage,
  projectDateConflict,
  validateMilestoneDates,
  validateTaskDates,
  windowForTask,
  type TimelineError,
} from "./plan-timeline";
import { validateProjectCaps, validateTaskAllocation } from "./plan-allocation";
import {
  PRICING_SEED_GENERATION,
  seedBillingRates,
  seedCatalogItems,
  seedInvoiceLedgers,
  seedPaymentMethods,
  seedTaxCodes,
} from "./invoice-pricing";
import { memberRate } from "./project-workspace";
import { ideaCanConvert, ideaComposite, nextProjectNumber, normalizeIdeaStage, projectTemplateById } from "./ppm";
import {
  buildDnsRecords,
  domainStatus,
  inspectDnsRecords,
  loadEmailDomains,
  localPart,
  normalizeDomain,
  persistEmailDomains,
} from "./email-domain";
import type {
  ActivityItem,
  ActivityType,
  AutomationRule,
  Benefit,
  Company,
  CompanyAsset,
  CompanyFile,
  Contact,
  ContactNote,
  CrossDependency,
  EmailDomain,
  BillMaterial,
  EmailOutboxItem,
  Expense,
  GateStatus,
  GovernanceGate,
  Idea,
  IdeaStage,
  BillingRate,
  CatalogItem,
  Invoice,
  InvoiceLedger,
  InvoiceLineItem,
  InvoiceTemplate,
  PaymentMethod,
  TaxCode,
  IssueItem,
  Milestone,
  NotificationItem,
  Opportunity,
  Portfolio,
  Project,
  ProjectFile,
  Purchase,
  ProjectNote,
  ProjectScope,
  ProjectStatus,
  ProjectStatusChange,
  ProjectWorkflow,
  Role,
  ResourceAllocation,
  PersonalTodo,
  ReportRun,
  ReportRunAction,
  SavedReport,
  Retainer,
  RetainerPeriod,
  RetainerType,
  RiskItem,
  RiskStatus,
  StrategicObjective,
  Task,
  TaskLink,
  TaskPriority,
  TaskStatus,
  TeamMember,
  Ticket,
  User,
  TicketMessage,
  TimeEntry,
  TimeTimer,
} from "./types";
import {
  blankInvoiceTemplate,
  computeLineAmount,
  dueFromTerms,
  emptyInvoiceLine,
  invoiceSendDraft,
  invoiceTotals,
  nextInvoiceNumber,
} from "./invoice";
import { applyAcceloBatch as mergeAcceloBatch, type AcceloBatch } from "./accelo";
import {
  defaultQuickBooksPrefs,
  mergeImportedCatalog,
  mergeImportedLedgers,
  mergeImportedTaxCodes,
  planCompanyImport,
  planInvoiceImport,
  type QuickBooksAccount,
  type QuickBooksCatalogItem,
  type QuickBooksInvoiceImport,
  type QuickBooksParty,
  type QuickBooksPrefs,
  type QuickBooksTaxCode,
} from "./quickbooks";
import {
  DEFAULT_RETAINER_INVOICE_LINE,
  DEFAULT_RETAINER_RATE,
  formatRetainerInvoiceLine,
} from "./retainers";
import { addDays } from "./timesheet";
import { DEFAULT_PACKS, NAV_MODULES, type PackId } from "./modules";
import {
  DEFAULT_INSTANCES,
  DEFAULT_ROLE_PACKS,
  DEFAULT_TRIAL,
  withDmcInstanceIdentity,
  clockHours,
  nextFromFrequency,
  ensureWorkOrderNumbers,
  nextWorkOrderNumber,
  type FieldClock,
  type PromotionalTrial,
  type RecurringFrequency,
  type RecurringService,
  type RolePacks,
  type ServiceDocument,
  type WorkOrder,
  type WorkOrderPriority,
  type WorkspaceInstance,
} from "./service-ops";

type CreateCompanyInput = {
  name: string;
  status: Company["status"];
  companyKind?: Company["companyKind"];
  accountManager: string;
  accountManagers?: string[];
  teamMembers?: string[];
  industry: string;
  billingTerms: string;
  website?: string;
  phone?: string;
  fax?: string;
  email?: string;
  address?: string;
  addresses?: Company["addresses"];
  tags?: string[];
  privacy?: Company["privacy"];
  customFields?: Company["customFields"];
  notes?: string;
};

type CreateProjectInput = {
  name: string;
  companyId?: string;
  manager: string;
  ownerEmail?: string;
  due: string;
  start?: string;
  budgetHours: number;
  description?: string;
  projectType?: string;
  status?: Project["status"];
  contactId?: string;
  templateId?: string;
  customFields?: Project["customFields"];
  location?: string;
  fundingSource?: string;
  actualStart?: string;
  actualDue?: string;
};

type CreateTicketInput = {
  subject: string;
  companyId: string;
  priority: Ticket["priority"];
  assignee: string;
  projectId?: string;
  slaDue?: string;
  status?: Ticket["status"];
};

type CreateTaskInput = {
  name: string;
  projectId: string;
  assignee: string;
  due: string;
  start?: string;
  status?: TaskStatus;
  milestoneId?: string;
  parentTaskId?: string;
  estimateHours?: number;
  budgetAmount?: number;
  priority?: TaskPriority;
  progress?: number;
  category?: string;
  notes?: string;
  attachmentName?: string;
};

type CreateTimeInput = {
  userName: string;
  projectId: string;
  milestoneId?: string;
  taskId?: string;
  workKind?: TimeEntry["workKind"];
  date: string;
  start?: string;
  hours: number;
  billable: boolean;
  note: string;
};

export type CreateInvoiceInput = {
  projectId?: string;
  retainerId?: string;
  amount?: number;
  description?: string;
  title?: string;
  owner?: string;
  billToContactId?: string;
  billToName?: string;
  currency?: string;
  raised?: string;
  due?: string;
  billingThrough?: string;
  poNumber?: string;
  internalDescription?: string;
  templateId?: string;
  milestoneId?: string;
  invoiceFor?: Invoice["invoiceFor"];
  terms?: string;
  number?: string;
  lineItems?: InvoiceLineItem[];
  deliverableDocs?: Invoice["deliverableDocs"];
  attachDeliverables?: boolean;
  send?: boolean;
};

type Toast = { id: string; message: string; tone?: "success" | "info" | "danger" };

type AppState = {
  companies: Company[];
  companyAssets: CompanyAsset[];
  contacts: Contact[];
  projects: Project[];
  milestones: Milestone[];
  tickets: Ticket[];
  ticketMessages: TicketMessage[];
  tasks: Task[];
  invoices: Invoice[];
  invoiceTemplates: InvoiceTemplate[];
  billingRates: BillingRate[];
  taxCodes: TaxCode[];
  paymentMethods: PaymentMethod[];
  invoiceLedgers: InvoiceLedger[];
  catalogItems: CatalogItem[];
  quickbooksPrefs: QuickBooksPrefs;
  pricingSeedGeneration: string;
  timeEntries: TimeEntry[];
  timeTimers: TimeTimer[];
  showTimeTimers: boolean;
  notifications: NotificationItem[];
  activities: ActivityItem[];
  retainers: Retainer[];
  retainerPeriods: RetainerPeriod[];
  automations: AutomationRule[];
  emailOutbox: EmailOutboxItem[];
  emailDomains: EmailDomain[];
  expenses: Expense[];
  purchases: Purchase[];
  billMaterials: BillMaterial[];
  opportunities: Opportunity[];
  objectives: StrategicObjective[];
  ideas: Idea[];
  portfolios: Portfolio[];
  risks: RiskItem[];
  issues: IssueItem[];
  dependencies: CrossDependency[];
  benefits: Benefit[];
  gates: GovernanceGate[];
  allocations: ResourceAllocation[];
  toasts: Toast[];
  planError: TimelineError | null;
  seedGeneration: string;
  demoWorkspaceGeneration?: string;
  accessLockGeneration?: string;
  recentlyViewed: { type: string; id: string; label: string }[];
  focusCompanyId: string | null;
  projectWorkflow: ProjectWorkflow;
  enabledPacks: PackId[];
  disabledModules: string[];
  rolePacks: RolePacks;
  roleGrants: RoleGrants | null;
  userGrants: UserGrants | null;
  workOrders: WorkOrder[];
  recurringServices: RecurringService[];
  serviceDocuments: ServiceDocument[];
  fieldClocks: FieldClock[];
  workspaceInstances: WorkspaceInstance[];
  promotionalTrial: PromotionalTrial;
  savedReports: SavedReport[];
  reportRuns: ReportRun[];
  personalTodos: PersonalTodo[];

  pushToast: (message: string, tone?: Toast["tone"]) => void;
  setPlanError: (error: TimelineError | null) => void;
  clearPlanError: () => void;
  setFocusCompanyId: (id: string | null) => void;
  dismissToast: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  trackView: (type: string, id: string, label: string) => void;
  addActivityNote: (companyId: string, text: string, projectId?: string) => void;
  logActivity: (input: {
    companyId?: string;
    projectId?: string;
    type: ActivityType;
    actor?: string;
    action: string;
    entityType?: string;
    entityId?: string;
    entityLabel?: string;
    href?: string;
    text?: string;
  }) => void;

  createCompany: (input: CreateCompanyInput) => string;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  addCompanyFile: (companyId: string, file: Omit<CompanyFile, "id">) => void;
  deleteCompanyFile: (companyId: string, fileId: string) => void;
  createCompanyAsset: (input: Omit<CompanyAsset, "id">) => string;
  updateCompanyAsset: (id: string, patch: Partial<CompanyAsset>) => void;
  deleteCompanyAsset: (id: string) => void;
  createContact: (input: Omit<Contact, "id" | "initials" | "lastInteraction"> & { primary?: boolean }) => string;
  updateContact: (id: string, patch: Partial<Contact> & { primary?: boolean }) => void;
  addContactNote: (contactId: string, body: string, author?: string) => void;
  setPrimaryContact: (contactId: string) => void;
  linkContactProject: (contactId: string, projectId: string) => void;
  unlinkContactProject: (contactId: string, projectId: string) => void;
  createProject: (input: CreateProjectInput) => string;
  updateProject: (id: string, patch: Partial<Project>) => boolean;
  setProjectStatus: (projectId: string, next: ProjectStatus) => boolean;
  setProjectWorkflowTransition: (from: ProjectStatus, to: ProjectStatus, allowed: boolean) => void;
  setProjectWorkflowRoles: (roles: Role[]) => void;
  setProjectRate: (projectId: string, memberName: string, hourlyRate: number) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => string;
  deleteProjectFile: (projectId: string, fileId: string) => void;
  moveProjectFile: (projectId: string, fileId: string, folder: string) => void;
  deleteRetainerFile: (retainerId: string, fileId: string) => void;
  moveRetainerFile: (retainerId: string, fileId: string, folder: string) => void;
  createTicket: (input: CreateTicketInput) => string;
  deleteTicket: (ticketId: string) => void;
  createTask: (input: CreateTaskInput) => string;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (orderedIds: string[]) => void;
  reorderMilestones: (orderedIds: string[]) => void;
  createMilestone: (
    projectId: string,
    name: string,
    due: string,
    opts?: { kind?: "phase" | "group"; parentId?: string; start?: string },
  ) => string;
  updateMilestone: (id: string, patch: Partial<Milestone>) => void;
  deleteMilestone: (id: string) => void;
  addTaskLink: (taskId: string, link: Omit<TaskLink, "id">) => void;
  removeTaskLink: (taskId: string, linkId: string) => void;
  linkFileToTask: (projectId: string, fileId: string, taskId: string) => void;
  updateProjectScope: (projectId: string, scope: ProjectScope) => void;
  team: TeamMember[];
  addTeamMember: (
    input: Omit<TeamMember, "id" | "initials" | "active"> & { active?: boolean; sendInvite?: boolean },
  ) => string;
  inviteTeamMember: (id: string) => void;
  registerAccount: (input: {
    name: string;
    email: string;
    role?: Role;
    companyId?: string;
    entraOid?: string;
    notifyEmail?: boolean;
    instanceId?: string;
    acceptInvite?: boolean;
  }) => User;
  updateTeamMember: (id: string, patch: Partial<TeamMember>) => void;
  setTeamMemberActive: (id: string, active: boolean) => void;
  addProjectMember: (input: {
    projectId: string;
    memberId: string;
    projectRole: string;
    responsibility: string;
    allocationPct: number;
  }) => string;
  updateProjectMember: (
    id: string,
    patch: Partial<Pick<ResourceAllocation, "projectRole" | "responsibility" | "allocationPct" | "hoursPerWeek" | "start" | "end">>,
  ) => void;
  removeProjectMember: (id: string) => void;
  createTimeEntry: (input: CreateTimeInput) => string;
  updateTimeEntry: (
    id: string,
    patch: Partial<Pick<TimeEntry, "hours" | "note" | "billable" | "start" | "date" | "milestoneId" | "taskId" | "workKind">>,
  ) => void;
  deleteTimeEntry: (id: string) => void;
  startTimeTimer: (input: Omit<TimeTimer, "id" | "startedAt">) => string;
  stopTimeTimer: (id: string) => TimeTimer | undefined;
  setShowTimeTimers: (show: boolean) => void;
  createExpense: (input: {
    vendor: string;
    projectId?: string;
    amount: number;
    note: string;
    title?: string;
    type?: Expense["type"];
    companyId?: string;
    retainerId?: string;
    belongLabel?: string;
    date?: string;
    owner?: string;
    attachmentName?: string;
    miles?: number;
    mileRate?: number;
  }) => string;
  createPurchase: (input: {
    title: string;
    vendor: string;
    amount: number;
    date: string;
    owner: string;
    note?: string;
    companyId?: string;
    projectId?: string;
  }) => string;
  createBillMaterial: (input: {
    title: string;
    qty: number;
    purchasePrice: number;
    salePrice: number;
    sku?: string;
    companyId?: string;
    projectId?: string;
  }) => string;
  createOpportunity: (input: { name: string; companyId: string; amount: number; close: string }) => string;
  advanceOpportunity: (id: string) => void;
  approveExpense: (id: string) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  updateTicketStatus: (ticketId: string, status: Ticket["status"]) => void;
  updateTicket: (ticketId: string, patch: Partial<Pick<Ticket, "assignee" | "priority" | "subject" | "slaDue" | "status" | "companyId">>) => void;
  addTicketMessage: (ticketId: string, author: string, body: string, visibility: "client" | "internal") => void;
  submitTimeEntry: (id: string) => void;
  approveTimeEntry: (id: string) => void;
  rejectTimeEntry: (id: string) => void;
  allocateRetainerHours: (id: string, hours: number) => void;
  createRetainer: (input: {
    name: string;
    companyId: string;
    type: RetainerType;
    manager: string;
    contactId?: string;
    budgetHours: number;
    expires: string;
    status?: Retainer["status"];
    started?: string;
    autoRenew?: boolean;
    rate?: number;
    tags?: string[];
    periodDurationKind?: Retainer["periodDurationKind"];
    periodLength?: number;
    periodUnit?: Retainer["periodUnit"];
    periodBilling?: Retainer["periodBilling"];
    prepaidPrice?: number;
    periodAllowance?: Retainer["periodAllowance"];
    renewDaysBefore?: number;
    rateMode?: Retainer["rateMode"];
    applyRateToLinkedWork?: boolean;
    billableContactId?: string;
    invoiceTemplateId?: string;
    serviceItem?: string;
    invoiceLineDescription?: string;
    customFields?: Retainer["customFields"];
    taskTemplate?: string;
    materialTemplate?: string;
  }) => string;
  updateRetainer: (id: string, patch: Partial<Retainer>) => void;
  deleteRetainer: (id: string) => void;
  addRetainerPeriod: (retainerId: string, start: string, end: string, budgetHours: number) => string;
  updateRetainerPeriod: (id: string, patch: Partial<Pick<RetainerPeriod, "status" | "usedHours" | "budgetHours" | "start" | "end">>) => void;
  createInvoiceDraft: (companyId: string, opts?: CreateInvoiceInput) => string;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  createInvoiceTemplate: (input: Omit<InvoiceTemplate, "id">) => string;
  updateInvoiceTemplate: (id: string, patch: Partial<InvoiceTemplate>) => void;
  deleteInvoiceTemplate: (id: string) => void;
  createBillingRate: (input: Omit<BillingRate, "id">) => string;
  updateBillingRate: (id: string, patch: Partial<BillingRate>) => void;
  setBillingRateActive: (id: string, active: boolean) => void;
  deleteBillingRate: (id: string) => void;
  createTaxCode: (input: Omit<TaxCode, "id">) => string;
  updateTaxCode: (id: string, patch: Partial<TaxCode>) => void;
  setTaxCodeActive: (id: string, active: boolean) => void;
  deleteTaxCode: (id: string) => void;
  importTaxCodes: (rows: { title: string; rate: number; invoices: boolean; purchases: boolean; active: boolean }[]) => {
    created: number;
    updated: number;
  };
  setQuickbooksPrefs: (patch: Partial<QuickBooksPrefs>) => void;
  importQuickBooksLedgers: (rows: QuickBooksAccount[], codes: QuickBooksTaxCode[]) => { ledgers: number; taxes: number };
  importQuickBooksCatalog: (rows: QuickBooksCatalogItem[]) => { created: number; updated: number };
  importQuickBooksCompanies: (rows: QuickBooksParty[]) => { created: number; updated: number };
  importQuickBooksInvoices: (rows: QuickBooksInvoiceImport[], prefs: QuickBooksPrefs) => { created: number; updated: number };
  applyAcceloBatch: (batch: AcceloBatch) => void;
  createPaymentMethod: (input: Omit<PaymentMethod, "id">) => string;
  updatePaymentMethod: (id: string, patch: Partial<PaymentMethod>) => void;
  setPaymentMethodActive: (id: string, active: boolean) => void;
  deletePaymentMethod: (id: string) => void;
  createInvoiceLedger: (input: Omit<InvoiceLedger, "id">) => string;
  updateInvoiceLedger: (id: string, patch: Partial<InvoiceLedger>) => void;
  setInvoiceLedgerActive: (id: string, active: boolean) => void;
  deleteInvoiceLedger: (id: string) => void;
  createCatalogItem: (input: Omit<CatalogItem, "id">) => string;
  updateCatalogItem: (id: string, patch: Partial<CatalogItem>) => void;
  setCatalogItemActive: (id: string, active: boolean) => void;
  deleteCatalogItem: (id: string) => void;
  generateProjectInvoice: (projectId: string) => string;
  generatePeriodInvoice: (periodId: string) => string;
  addProjectFile: (projectId: string, file: Omit<ProjectFile, "id">) => void;
  addProjectNote: (projectId: string, note: Omit<ProjectNote, "id" | "createdAt">) => void;
  addRetainerFile: (retainerId: string, file: Omit<ProjectFile, "id">) => void;
  addRetainerNote: (retainerId: string, note: Omit<ProjectNote, "id" | "createdAt">) => void;
  addMaterial: (projectId: string, title: string, salePrice: number) => void;
  sendInvoice: (id: string, opts?: { to?: string; skipMail?: boolean }) => void;
  payInvoice: (id: string) => void;
  requestSignoff: (projectId: string, milestoneName: string) => void;
  approveSignoff: (milestoneId: string) => void;
  toggleAutomation: (id: string) => void;
  runAutomation: (id: string) => void;
  queueEmail: (
    to: string,
    subject: string,
    body: string,
    status?: EmailOutboxItem["status"],
    extras?: { cc?: string; attachments?: import("./deliver-mail").MailAttachment[]; fromName?: string; fromEmail?: string },
  ) => string;
  sendFeedback: (message: string, sender: FeedbackSender) => Promise<MailDelivery>;
  addEmailDomain: (input: { domain: string; fromName: string; fromEmail: string }) => string | undefined;
  removeEmailDomain: (id: string) => void;
  setPrimaryEmailDomain: (id: string) => void;
  checkEmailDomain: (id: string) => Promise<EmailDomain | undefined>;
  createObjective: (input: { name: string; owner: string; horizon: string; target: string; description: string }) => string;
  updateObjective: (id: string, patch: Partial<StrategicObjective>) => void;
  createIdea: (input: { name: string; summary: string; submitter: string; requestedBudget: number; companyId?: string; objectiveId?: string; objectiveName?: string }) => string;
  updateIdea: (id: string, patch: Partial<Idea>) => void;
  advanceIdea: (id: string) => void;
  convertIdea: (id: string) => string | undefined;
  createPortfolio: (input: {
    name: string;
    owner: string;
    theme: string;
    budget: number;
    description: string;
    projectIds?: string[];
    objectiveIds?: string[];
  }) => string;
  updatePortfolio: (id: string, patch: Partial<Portfolio>) => void;
  createRisk: (input: { title: string; owner: string; projectId?: string; probability: RiskItem["probability"]; impact: RiskItem["impact"]; mitigation: string; due: string }) => string;
  updateRiskStatus: (id: string, status: RiskStatus) => void;
  updateIssueStatus: (id: string, status: IssueItem["status"]) => void;
  decideGate: (id: string, status: Extract<GateStatus, "Approved" | "Rejected">) => void;
  createDependency: (input: { predecessorProjectId: string; successorProjectId: string; type: CrossDependency["type"]; note: string }) => string;
  setEnabledPacks: (packs: PackId[]) => void;
  setPackEnabled: (pack: PackId, enabled: boolean) => void;
  setModuleEnabled: (href: string, enabled: boolean) => void;
  setRolePacks: (role: Role, packs: PackId[]) => void;
  setRoleCapability: (role: EditableRole, cap: Capability, enabled: boolean) => void;
  resetRoleGrants: (role: EditableRole) => void;
  setUserCapability: (userId: string, role: EditableRole, cap: Capability, enabled: boolean) => void;
  clearUserGrants: (userId: string) => void;
  createWorkOrder: (input: {
    title: string;
    companyId: string;
    assignee: string;
    assigneeNames?: string[];
    priority?: WorkOrderPriority;
    scheduled?: string;
    scheduledTime?: string;
    notes?: string;
    projectId?: string;
    location?: string;
    estimatedHours?: number;
    activity?: WorkOrder["activity"];
    approver?: string;
  }) => string;
  updateWorkOrder: (id: string, patch: Partial<WorkOrder>) => void;
  createRecurringService: (input: {
    title: string;
    companyId: string;
    frequency: RecurringFrequency;
    nextOn?: string;
    assignee: string;
  }) => string;
  toggleRecurringService: (id: string) => void;
  generateRecurringJob: (id: string) => string;
  addServiceDocument: (input: { name: string; companyId: string; kind: ServiceDocument["kind"] }) => string;
  deleteServiceDocument: (id: string) => void;
  clockInField: (memberName: string) => void;
  clockOutField: (memberName: string) => void;
  createInstance: (input: { name: string; owner: string; packs: PackId[]; status?: WorkspaceInstance["status"] }) => string;
  updateInstance: (id: string, patch: Partial<WorkspaceInstance>, quiet?: boolean) => void;
  saveTrial: (patch: Partial<PromotionalTrial>) => void;
  createSavedReport: (input: Omit<SavedReport, "id" | "createdAt" | "kind">) => string;
  setReportSchedule: (id: string, schedule: SavedReport["schedule"], builtin?: Omit<SavedReport, "id" | "createdAt" | "kind" | "schedule">) => void;
  deleteSavedReport: (id: string) => void;
  recordReportRun: (input: { reportId: string; reportName: string; action: ReportRunAction; actor: string; rows: number }) => void;
  addPersonalTodo: (input: { ownerId: string; title: string; due: string }) => string;
  setPersonalTodoDone: (id: string, ownerId: string, done: boolean) => void;
  deletePersonalTodo: (id: string, ownerId: string) => void;
  startTrial: () => void;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function displayNow() {
  return new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const WORKFLOW_KEY = "dmc-pmo-project-workflow";
const PACKS_KEY = "dmc-pmo-capability-packs";
const SERVICE_KEY = "dmc-pmo-service-records";

function loadCapabilityPacks(): { enabledPacks: PackId[]; rolePacks: RolePacks; disabledModules: string[] } {
  const empty = { enabledPacks: DEFAULT_PACKS, rolePacks: DEFAULT_ROLE_PACKS, disabledModules: [] as string[] };
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(PACKS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as { enabledPacks?: PackId[]; rolePacks?: RolePacks; disabledModules?: string[] };
    const known = new Set(NAV_MODULES.map((item) => item.href));
    return {
      enabledPacks: parsed.enabledPacks?.length ? parsed.enabledPacks : DEFAULT_PACKS,
      rolePacks: parsed.rolePacks ?? DEFAULT_ROLE_PACKS,
      disabledModules: (parsed.disabledModules ?? []).filter((href) => known.has(href)),
    };
  } catch {
    return empty;
  }
}

function persistCapabilityPacks(enabledPacks: PackId[], rolePacks: RolePacks, disabledModules: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PACKS_KEY, JSON.stringify({ enabledPacks, rolePacks, disabledModules }));
}

function loadServiceRecords() {
  if (typeof window === "undefined") {
    return {
      workOrders: [] as WorkOrder[],
      recurringServices: [] as RecurringService[],
      serviceDocuments: [] as ServiceDocument[],
      fieldClocks: [] as FieldClock[],
      workspaceInstances: withDmcInstanceIdentity(DEFAULT_INSTANCES),
      promotionalTrial: DEFAULT_TRIAL,
    };
  }
  try {
    const raw = window.localStorage.getItem(SERVICE_KEY);
    if (!raw) {
      return {
        workOrders: [] as WorkOrder[],
        recurringServices: [] as RecurringService[],
        serviceDocuments: [] as ServiceDocument[],
        fieldClocks: [] as FieldClock[],
        workspaceInstances: withDmcInstanceIdentity(DEFAULT_INSTANCES),
        promotionalTrial: DEFAULT_TRIAL,
      };
    }
    const parsed = JSON.parse(raw) as Partial<{
      workOrders: WorkOrder[];
      recurringServices: RecurringService[];
      serviceDocuments: ServiceDocument[];
      fieldClocks: FieldClock[];
      workspaceInstances: WorkspaceInstance[];
      promotionalTrial: PromotionalTrial;
    }>;
    const storedInstances = parsed.workspaceInstances ?? DEFAULT_INSTANCES;
    const workspaceInstances = withDmcInstanceIdentity(storedInstances);
    if (workspaceInstances !== storedInstances) {
      window.localStorage.setItem(SERVICE_KEY, JSON.stringify({ ...parsed, workspaceInstances }));
    }
    return {
      workOrders: ensureWorkOrderNumbers(parsed.workOrders ?? []),
      recurringServices: parsed.recurringServices ?? [],
      serviceDocuments: parsed.serviceDocuments ?? [],
      fieldClocks: parsed.fieldClocks ?? [],
      workspaceInstances,
      promotionalTrial: parsed.promotionalTrial ?? DEFAULT_TRIAL,
    };
  } catch {
    return {
      workOrders: [] as WorkOrder[],
      recurringServices: [] as RecurringService[],
      serviceDocuments: [] as ServiceDocument[],
      fieldClocks: [] as FieldClock[],
      workspaceInstances: withDmcInstanceIdentity(DEFAULT_INSTANCES),
      promotionalTrial: DEFAULT_TRIAL,
    };
  }
}

function persistServiceRecords(get: () => AppState) {
  if (typeof window === "undefined") return;
  const state = get();
  window.localStorage.setItem(
    SERVICE_KEY,
    JSON.stringify({
      workOrders: state.workOrders,
      recurringServices: state.recurringServices,
      serviceDocuments: state.serviceDocuments,
      fieldClocks: state.fieldClocks,
      workspaceInstances: state.workspaceInstances,
      promotionalTrial: state.promotionalTrial,
    }),
  );
}

function loadProjectWorkflow() {
  if (typeof window === "undefined") return DEFAULT_PROJECT_WORKFLOW;
  try {
    const raw = window.localStorage.getItem(WORKFLOW_KEY);
    if (!raw) return DEFAULT_PROJECT_WORKFLOW;
    const parsed = JSON.parse(raw) as ProjectWorkflow;
    if (!parsed?.transitions || !parsed?.changerRoles) return DEFAULT_PROJECT_WORKFLOW;
    return parsed;
  } catch {
    return DEFAULT_PROJECT_WORKFLOW;
  }
}

function persistProjectWorkflow(workflow: ProjectWorkflow) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(WORKFLOW_KEY, JSON.stringify(workflow));
  }
}

function mergeTeam() {
  const extras = readAccountExtras().team;
  const byEmail = new Map(extras.map((m) => [m.email.toLowerCase(), m]));
  const mergedSeed = seedTeam.map((s) => byEmail.get(s.email.toLowerCase()) ?? s);
  const extrasOnly = extras.filter((m) => !seedTeam.some((s) => s.email.toLowerCase() === m.email.toLowerCase()));
  return [...extrasOnly, ...mergedSeed];
}

function persistTeam(team: TeamMember[]) {
  const extras = readAccountExtras();
  writeAccountExtras({ ...extras, team });
}

function assignmentPeople(team: TeamMember[], contacts: Contact[] = []) {
  const seen = new Set<string>();
  const people: { name: string; email: string; notifyEmail?: boolean }[] = [];
  for (const row of [...team, ...allAccounts(), ...contacts]) {
    const email = row.email?.trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    people.push({
      name: row.name,
      email: row.email,
      notifyEmail: "notifyEmail" in row ? row.notifyEmail : undefined,
    });
  }
  return people;
}

function sendUserInviteMail(
  set: (fn: (s: AppState) => Partial<AppState>) => void,
  get: () => AppState,
  member: TeamMember,
) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://uhuruppm.com";
  const email = member.email.trim();
  const firstName = member.firstName ?? member.name.split(" ")[0];
  const lastName = member.lastName ?? member.name.split(" ").slice(1).join(" ");
  const instanceId = activeInstanceId();
  const workspaceName = isDmcInstance(instanceId) ? DMC_INSTANCE_NAME : readActiveInstance()?.name;
  const sender = get().emailDomains.find((row) => row.primary);
  recordAssignmentMail(set, get, {
    to: email,
    subject: userInviteSubject(),
    body: userInviteBody({
      name: member.name,
      email,
      role: member.role,
      inviterName: currentUser()?.name ?? "Your Uhuru admin",
      loginHref: inviteLandingHref({ email, firstName, lastName, role: member.role, origin, instanceId, firm: workspaceName }),
      workspaceName,
    }),
    title: `Invite queued for ${member.name}`,
    href: "/app/settings",
    fromName: sender?.fromName,
    fromEmail: sender?.fromEmail,
  });
}

function persistOutbox(get: () => AppState) {
  const extras = readAccountExtras();
  writeAccountExtras({
    ...extras,
    mail: get().emailOutbox,
    notes: get().notifications,
  });
}

function recordAssignmentMail(
  set: (fn: (s: AppState) => Partial<AppState>) => void,
  get: () => AppState,
  input: {
    to: string;
    subject: string;
    body: string;
    title: string;
    href: string;
    fromName?: string;
    fromEmail?: string;
  },
) {
  const mail: EmailOutboxItem = {
    id: uid("e"),
    to: input.to,
    subject: input.subject,
    body: input.body,
    sentAt: displayNow(),
    status: "Queued",
  };
  const note: NotificationItem = {
    id: uid("n"),
    title: input.title,
    body: `Queued for ${input.to}.`,
    createdAt: displayNow(),
    read: false,
    href: input.href,
  };
  set((s) => ({
    emailOutbox: [mail, ...s.emailOutbox],
    notifications: [note, ...s.notifications],
  }));
  persistOutbox(get);
  void deliverMail({
    to: input.to,
    subject: input.subject,
    body: input.body,
    fromName: input.fromName,
    fromEmail: input.fromEmail,
  }).then((result) => {
    const status: EmailOutboxItem["status"] = result.delivered ? "Sent" : "Failed";
    set((s) => ({
      emailOutbox: s.emailOutbox.map((row) =>
        row.id === mail.id ? { ...row, status, error: result.error, sentAt: displayNow() } : row,
      ),
    }));
    persistOutbox(get);
    get().pushToast(
      result.delivered ? `Email delivered to ${input.to}` : result.error ?? `Could not email ${input.to}`,
      result.delivered ? "success" : "danger",
    );
  });
}

function currentUser() {
  if (typeof window === "undefined") return undefined;
  const id = window.localStorage.getItem("dmc-pmo-user");
  const base = findAccount(id) ?? users.find((u) => u.id === id);
  if (!base) return undefined;
  try {
    return applyTeamRole(base, useAppStore.getState().team) ?? base;
  } catch {
    return base;
  }
}

function requireCap(get: () => Pick<AppState, "pushToast">, cap: Capability): boolean {
  const user = currentUser();
  if (can(user?.role, cap, user?.id)) return true;
  get().pushToast("Your role cannot do that.", "danger");
  return false;
}

function requireAny(get: () => Pick<AppState, "pushToast">, ...caps: Capability[]): boolean {
  const user = currentUser();
  if (caps.some((cap) => can(user?.role, cap, user?.id))) return true;
  get().pushToast("Your role cannot do that.", "danger");
  return false;
}

function canMutateTask(task: { assignee: string; assigneeInitials?: string }): boolean {
  const user = currentUser();
  if (can(user?.role, "manage_plan", user?.id)) return true;
  return can(user?.role, "edit_assigned_task", user?.id) && isAssignedName(user, task.assignee, task.assigneeInitials);
}

function currentActor() {
  return currentUser()?.name ?? "Staff";
}

function activityRecord(
  input: {
    companyId?: string;
    projectId?: string;
    type: ActivityType;
    actor?: string;
    action: string;
    entityType?: string;
    entityId?: string;
    entityLabel?: string;
    href?: string;
    text?: string;
  },
): ActivityItem {
  return makeActivity({
    ...input,
    id: uid("a"),
    actor: input.actor ?? currentActor(),
  });
}

export const useAppStore = create<AppState>((set, get) => ({
  companies: seedCompanies,
  companyAssets: seedCompanyAssets,
  contacts: seedContacts,
  projects: seedProjects,
  milestones: seedMilestones,
  tickets: seedTickets,
  ticketMessages: seedTicketMessages,
  tasks: seedTasks,
  team: mergeTeam(),
  invoices: seedInvoices,
  invoiceTemplates: seedInvoiceTemplates,
  billingRates: seedBillingRates.map((row) => ({ ...row })),
  taxCodes: seedTaxCodes.map((row) => ({ ...row })),
  paymentMethods: seedPaymentMethods.map((row) => ({ ...row })),
  invoiceLedgers: seedInvoiceLedgers.map((row) => ({ ...row })),
  catalogItems: seedCatalogItems.map((row) => ({ ...row })),
  quickbooksPrefs: defaultQuickBooksPrefs,
  pricingSeedGeneration: PRICING_SEED_GENERATION,
  timeEntries: seedTimeEntries,
  timeTimers: [],
  showTimeTimers: true,
  notifications: [...readAccountExtras().notes, ...seedNotifications],
  activities: seedActivities,
  retainers: seedRetainers,
  retainerPeriods: seedRetainerPeriods,
  automations: seedAutomations,
  emailOutbox: [...readAccountExtras().mail, ...seedEmailOutbox],
  emailDomains: loadEmailDomains(),
  expenses: seedExpenses,
  purchases: seedPurchases,
  billMaterials: seedBillMaterials,
  opportunities: seedOpportunities,
  objectives: seedObjectives,
  ideas: seedIdeas,
  portfolios: seedPortfolios,
  risks: seedRisks,
  issues: seedIssues,
  dependencies: seedDependencies,
  benefits: seedBenefits,
  gates: seedGates,
  allocations: seedAllocations,
  toasts: [],
  planError: null,
  seedGeneration: EMPTY_WORKSPACE_GENERATION,
  demoWorkspaceGeneration: undefined,
  accessLockGeneration: undefined,
  recentlyViewed: [],
  focusCompanyId: null,
  projectWorkflow: loadProjectWorkflow(),
  ...loadCapabilityPacks(),
  roleGrants: null,
  userGrants: null,
  ...loadServiceRecords(),
  savedReports: [],
  reportRuns: [],
  personalTodos: [],

  pushToast: (message, tone = "success") => {
    const id = uid("toast");
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    window.setTimeout(() => get().dismissToast(id), 3200);
  },
  setPlanError: (error) => set({ planError: error }),
  clearPlanError: () => set({ planError: null }),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setFocusCompanyId: (id) => {
    if (typeof window !== "undefined") {
      if (id) window.localStorage.setItem("dmc-pmo-focus-company", id);
      else window.localStorage.removeItem("dmc-pmo-focus-company");
    }
    set({ focusCompanyId: id });
  },
  markNotificationRead: (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    persistOutbox(get);
  },
  markAllNotificationsRead: () => {
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
    persistOutbox(get);
  },
  trackView: (type, id, label) =>
    set((s) => ({
      recentlyViewed: [{ type, id, label }, ...s.recentlyViewed.filter((r) => !(r.type === type && r.id === id))].slice(0, 8),
    })),

  addActivityNote: (companyId, text, projectId) => {
    if (!requireCap(get, "add_note")) return;
    const project = projectId ? get().projects.find((p) => p.id === projectId) : undefined;
    get().logActivity({
      type: "comment",
      action: text,
      companyId,
      projectId,
      entityType: project ? "project" : "company",
      entityId: projectId ?? companyId,
      entityLabel: project?.name ?? get().companies.find((c) => c.id === companyId)?.name,
      href: projectId ? `/app/projects/view/?id=${projectId}` : `/app/companies/view/?id=${companyId}`,
    });
    get().pushToast("Note saved to activity");
  },
  logActivity: (input) => {
    const event = activityRecord(input);
    set((s) => ({
      activities: [event, ...s.activities],
      companies: event.companyId
        ? s.companies.map((c) =>
            c.id === event.companyId ? { ...c, lastActivity: formatDisplayDate(todayIso()) } : c,
          )
        : s.companies,
    }));
  },

  createCompany: (input) => {
    if (!requireCap(get, "create_company")) return "";
    const id = uid("c");
    const managers = input.accountManagers?.filter(Boolean).length
      ? input.accountManagers.filter(Boolean)
      : [input.accountManager];
    const company: Company = {
      id,
      name: input.name,
      initials: initialsFromName(input.name),
      status: input.status,
      companyKind: input.companyKind ?? "Client",
      accountManager: managers[0] ?? input.accountManager,
      openProjects: 0,
      openTickets: 0,
      lastActivity: formatDisplayDate(todayIso()),
      industry: input.industry,
      billingTerms: input.billingTerms,
      portalContacts: 0,
      accountManagers: managers,
      teamMembers: input.teamMembers ?? [],
      website: input.website ?? "",
      phone: input.phone ?? "",
      fax: input.fax ?? "",
      email: input.email ?? "",
      address: input.address ?? "",
      addresses: input.addresses ?? [],
      tags: input.tags ?? (input.industry ? [input.industry] : []),
      privacy: input.privacy ?? "Standard",
      customFields: input.customFields ?? [],
      notes: input.notes ?? "",
      files: [],
      createdAt: todayIso(),
    };
    set((s) => ({
      companies: [company, ...s.companies],
      activities: [
        activityRecord({
          type: "status",
          actor: input.accountManager,
          action: "created the company",
          companyId: id,
          entityType: "company",
          entityId: id,
          entityLabel: company.name,
          href: `/app/companies/view/?id=${id}`,
        }),
        ...s.activities,
      ],
    }));
    get().pushToast(`Company ${company.name} created`);
    return id;
  },

  updateCompany: (id, patch) => {
    if (!requireCap(get, "edit_company")) return;
    const prev = get().companies.find((c) => c.id === id);
    set((s) => ({
      companies: s.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    if (prev && patch.status && patch.status !== prev.status) {
      get().logActivity({
        type: "status",
        action: `changed company status to ${patch.status}`,
        companyId: id,
        entityType: "company",
        entityId: id,
        entityLabel: prev.name,
        href: `/app/companies/view/?id=${id}`,
      });
    }
    get().pushToast("Company updated");
  },
  addCompanyFile: (companyId, file) => {
    if (!requireCap(get, "manage_files")) return;
    set((s) => ({
      companies: s.companies.map((c) =>
        c.id === companyId ? { ...c, files: [{ id: uid("cf"), ...file }, ...(c.files ?? [])] } : c,
      ),
      activities: [
        activityRecord({
          type: "file",
          action: "uploaded a file",
          companyId,
          entityType: "file",
          entityId: file.name,
          entityLabel: file.name,
          href: `/app/companies/view/?id=${companyId}`,
        }),
        ...s.activities,
      ],
    }));
    get().pushToast("Attachment added");
  },
  deleteCompanyFile: (companyId, fileId) => {
    if (!requireCap(get, "manage_files")) return;
    set((s) => ({
      companies: s.companies.map((c) =>
        c.id === companyId ? { ...c, files: (c.files ?? []).filter((f) => f.id !== fileId) } : c,
      ),
    }));
    get().pushToast("Attachment removed");
  },
  createCompanyAsset: (input) => {
    if (!requireCap(get, "edit_company")) return "";
    const id = uid("ca");
    const asset: CompanyAsset = { id, ...input };
    set((s) => ({
      companyAssets: [asset, ...s.companyAssets],
      activities: [
        activityRecord({
          type: "project",
          action: "added an asset",
          companyId: input.companyId,
          projectId: input.projectId,
          entityType: "asset",
          entityId: id,
          entityLabel: asset.name,
          href: `/app/companies/view/?id=${input.companyId}`,
        }),
        ...s.activities,
      ],
    }));
    get().pushToast(`Asset ${asset.name} added`);
    return id;
  },
  updateCompanyAsset: (id, patch) => {
    if (!requireCap(get, "edit_company")) return;
    set((s) => ({
      companyAssets: s.companyAssets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  },
  deleteCompanyAsset: (id) => {
    if (!requireCap(get, "edit_company")) return;
    const asset = get().companyAssets.find((a) => a.id === id);
    set((s) => ({ companyAssets: s.companyAssets.filter((a) => a.id !== id) }));
    if (asset) get().pushToast(`Asset ${asset.name} removed`);
  },

  createContact: (input) => {
    if (!requireCap(get, "create_contact")) return "";
    const id = uid("ct");
    const company = get().companies.find((c) => c.id === input.companyId);
    const { primary, ...fields } = input;
    const contact: Contact = {
      id,
      ...fields,
      companyName: company?.name ?? input.companyName,
      initials: initialsFromName(input.name),
      lastInteraction: formatDisplayDate(todayIso()),
      phone: input.phone ?? "",
      notes: input.notes ?? "",
      noteItems: input.noteItems ?? [],
      projectIds: input.projectIds,
    };
    set((s) => ({
      contacts: [contact, ...s.contacts],
      companies: s.companies.map((c) =>
        c.id === input.companyId
          ? {
              ...c,
              portalContacts: input.portal === "Enabled" ? c.portalContacts + 1 : c.portalContacts,
              lastActivity: formatDisplayDate(todayIso()),
              primaryContactId: primary || !c.primaryContactId ? id : c.primaryContactId,
            }
          : c,
      ),
    }));
    get().logActivity({
      type: "status",
      action: "created the contact",
      companyId: contact.companyId,
      entityType: "contact",
      entityId: id,
      entityLabel: contact.name,
      href: `/app/contacts/view/?id=${id}`,
    });
    get().pushToast(`Contact ${contact.name} created`);
    return id;
  },

  updateContact: (id, patch) => {
    if (!requireCap(get, "edit_contact")) return;
    const prev = get().contacts.find((c) => c.id === id);
    if (!prev) return;
    const { primary, ...fields } = patch;
    const nextCompany = fields.companyId ? get().companies.find((c) => c.id === fields.companyId) : undefined;
    const next: Contact = {
      ...prev,
      ...fields,
      initials: fields.name ? initialsFromName(fields.name) : prev.initials,
      companyName: nextCompany?.name ?? fields.companyName ?? prev.companyName,
      lastInteraction: formatDisplayDate(todayIso()),
    };
    set((s) => ({
      contacts: s.contacts.map((c) => (c.id === id ? next : c)),
      companies: s.companies.map((c) => {
        if (c.id === prev.companyId && prev.companyId !== next.companyId) {
          return {
            ...c,
            portalContacts:
              prev.portal === "Enabled" ? Math.max(0, c.portalContacts - 1) : c.portalContacts,
            primaryContactId: c.primaryContactId === id ? undefined : c.primaryContactId,
          };
        }
        if (c.id === next.companyId) {
          let portalContacts = c.portalContacts;
          if (prev.companyId !== next.companyId) {
            portalContacts = next.portal === "Enabled" ? portalContacts + 1 : portalContacts;
          } else if (fields.portal && fields.portal !== prev.portal) {
            portalContacts = fields.portal === "Enabled" ? portalContacts + 1 : Math.max(0, portalContacts - 1);
          }
          return {
            ...c,
            portalContacts,
            lastActivity: formatDisplayDate(todayIso()),
            primaryContactId: primary ? id : primary === false && c.primaryContactId === id ? undefined : c.primaryContactId,
          };
        }
        return c;
      }),
    }));
    if (fields.companyId && fields.companyId !== prev.companyId) {
      get().logActivity({
        type: "status",
        action: `moved contact to ${next.companyName}`,
        companyId: next.companyId,
        entityType: "contact",
        entityId: id,
        entityLabel: next.name,
        href: `/app/contacts/view/?id=${id}`,
      });
    } else {
      get().logActivity({
        type: "status",
        action: "updated contact details",
        companyId: next.companyId,
        entityType: "contact",
        entityId: id,
        entityLabel: next.name,
        href: `/app/contacts/view/?id=${id}`,
      });
    }
    get().pushToast("Contact updated");
  },

  addContactNote: (contactId, body, author) => {
    if (!requireAny(get, "edit_contact", "add_note")) return;
    const contact = get().contacts.find((c) => c.id === contactId);
    if (!contact || !body.trim()) return;
    const note: ContactNote = {
      id: uid("cn"),
      author: author ?? currentActor(),
      body: body.trim(),
      createdAt: formatDisplayDate(todayIso()),
    };
    set((s) => ({
      contacts: s.contacts.map((c) =>
        c.id === contactId
          ? { ...c, lastInteraction: note.createdAt, noteItems: [note, ...(c.noteItems ?? [])] }
          : c,
      ),
    }));
    get().logActivity({
      type: "comment",
      actor: note.author,
      action: note.body,
      companyId: contact.companyId,
      entityType: "contact",
      entityId: contactId,
      entityLabel: contact.name,
      href: `/app/contacts/view/?id=${contactId}`,
    });
    get().pushToast("Note saved to contact");
  },

  setPrimaryContact: (contactId) => {
    if (!requireCap(get, "edit_contact")) return;
    const contact = get().contacts.find((c) => c.id === contactId);
    if (!contact) return;
    set((s) => ({
      companies: s.companies.map((c) =>
        c.id === contact.companyId ? { ...c, primaryContactId: contactId } : c,
      ),
      contacts: s.contacts.map((c) =>
        c.id === contactId ? { ...c, lastInteraction: formatDisplayDate(todayIso()) } : c,
      ),
    }));
    get().logActivity({
      type: "status",
      action: "set as primary contact",
      companyId: contact.companyId,
      entityType: "contact",
      entityId: contactId,
      entityLabel: contact.name,
      href: `/app/contacts/view/?id=${contactId}`,
    });
    get().pushToast(`${contact.name} is now the primary contact`);
  },

  linkContactProject: (contactId, projectId) => {
    if (!requireCap(get, "edit_contact")) return;
    const contact = get().contacts.find((c) => c.id === contactId);
    const project = get().projects.find((p) => p.id === projectId);
    if (!contact || !project) return;
    const current = contact.projectIds?.length
      ? contact.projectIds
      : get().projects.filter((p) => p.companyId === contact.companyId).map((p) => p.id);
    if (current.includes(projectId)) return;
    set((s) => ({
      contacts: s.contacts.map((c) =>
        c.id === contactId
          ? { ...c, projectIds: [...current, projectId], lastInteraction: formatDisplayDate(todayIso()) }
          : c,
      ),
    }));
    get().logActivity({
      type: "project",
      action: `linked to ${project.name}`,
      companyId: contact.companyId,
      projectId,
      entityType: "contact",
      entityId: contactId,
      entityLabel: contact.name,
      href: `/app/contacts/view/?id=${contactId}`,
    });
    get().pushToast(`Linked ${project.name}`);
  },

  unlinkContactProject: (contactId, projectId) => {
    if (!requireCap(get, "edit_contact")) return;
    const contact = get().contacts.find((c) => c.id === contactId);
    const project = get().projects.find((p) => p.id === projectId);
    if (!contact) return;
    const current = contact.projectIds?.length
      ? contact.projectIds
      : get().projects.filter((p) => p.companyId === contact.companyId).map((p) => p.id);
    set((s) => ({
      contacts: s.contacts.map((c) =>
        c.id === contactId
          ? { ...c, projectIds: current.filter((id) => id !== projectId), lastInteraction: formatDisplayDate(todayIso()) }
          : c,
      ),
    }));
    if (project) get().pushToast(`Removed ${project.name}`);
  },

  createProject: (input) => {
    if (!requireCap(get, "create_project")) return "";
    const company = input.companyId ? get().companies.find((c) => c.id === input.companyId) : undefined;
    if (input.companyId && !company) return "";
    const id = uid("p");
    const contact = input.contactId ? get().contacts.find((row) => row.id === input.contactId) : undefined;
    const template = input.templateId ? projectTemplateById(input.templateId) : undefined;
    const budgetHours = input.budgetHours || template?.budgetHours || 120;
    const project: Project = {
      id,
      number: nextProjectNumber(get().projects),
      name: input.name,
      companyId: company?.id ?? "",
      companyName: company?.name ?? "Internal",
      manager: input.manager,
      progress: 0,
      status: normalizeProjectStatus(input.status || "Draft"),
      due: input.due,
      start: input.start || todayIso(),
      budgetHours,
      loggedHours: 0,
      marginPct: 35,
      portalShared: true,
      portalContacts: company?.portalContacts ?? 0,
      projectType:
        input.projectType?.trim() ||
        (company?.companyKind === "Agency" ? "Capital / PMO" : company ? "Client Work" : "Internal"),
      description: input.description ?? "",
      budgetAmount: budgetHours * 180,
      materials: [],
      files: [],
      notes: [],
      rates: [],
      statusHistory: [],
      scope: {
        objectives: "",
        inScope: [],
        outOfScope: [],
        deliverables: [],
        assumptions: [],
      },
      contactId: contact?.id,
      contactName: contact?.name,
      templateId: template?.id,
      templateName: template?.name,
      customFields: input.customFields ?? [],
      location: input.location,
      fundingSource: input.fundingSource,
      actualStart: input.actualStart,
      actualDue: input.actualDue,
    };
    const linkedIds = contact
      ? (contact.projectIds?.length
          ? contact.projectIds
          : get().projects.filter((row) => row.companyId === contact.companyId).map((row) => row.id))
      : [];
    const nextContactIds = contact && !linkedIds.includes(id) ? [...linkedIds, id] : linkedIds;
    set((s) => ({
      projects: [project, ...s.projects],
      contacts: contact
        ? s.contacts.map((row) =>
            row.id === contact.id ? { ...row, projectIds: nextContactIds, lastInteraction: formatDisplayDate(todayIso()) } : row,
          )
        : s.contacts,
      companies: company
        ? s.companies.map((c) =>
            c.id === company.id ? { ...c, openProjects: c.openProjects + 1, lastActivity: formatDisplayDate(todayIso()) } : c,
          )
        : s.companies,
    }));
    get().logActivity({
      type: "project",
      actor: input.manager,
      action: "created the project",
      companyId: company?.id,
      projectId: id,
      entityType: "project",
      entityId: id,
      entityLabel: project.name,
      href: `/app/projects/view/?id=${id}`,
    });
    const owner = resolveNotifyEmail({
      name: input.manager,
      email: input.ownerEmail,
      people: assignmentPeople(get().team, get().contacts),
    });
    const ownerMember = get().team.find(
      (member) =>
        member.name === input.manager ||
        (input.ownerEmail && member.email.toLowerCase() === input.ownerEmail.trim().toLowerCase()),
    );
    if (ownerMember && !get().allocations.some((row) => row.projectId === id && row.memberId === ownerMember.id)) {
      const allocation: ResourceAllocation = {
        id: uid("al"),
        memberId: ownerMember.id,
        memberName: ownerMember.name,
        projectId: id,
        projectName: project.name,
        allocationPct: 20,
        hoursPerWeek: weeklyHoursFromAllocation(20),
        start: project.start,
        end: project.due,
        projectRole: OWNER_ROLE,
        responsibility: "Project owner",
      };
      set((s) => ({ allocations: [allocation, ...s.allocations] }));
    }
    if (owner) {
      const href = projectHref(id);
      recordAssignmentMail(set, get, {
        to: owner.email,
        subject: projectAssignmentSubject(project.name),
        body: projectAssignmentBody({
          ownerName: owner.name,
          projectName: project.name,
          companyName: company?.name ?? "Internal",
          href,
          created: true,
        }),
        title: projectAssignmentSubject(project.name),
        href: `/app/projects/view/?id=${id}`,
      });
      get().pushToast(`Project ${project.name} created. Owner notified at ${owner.email}`);
    } else {
      get().pushToast(`Project ${project.name} created`);
    }
    return id;
  },

  setProjectStatus: (projectId, nextRaw) => {
    const project = get().projects.find((p) => p.id === projectId);
    if (!project) return false;
    const from = normalizeProjectStatus(project.status);
    const next = normalizeProjectStatus(nextRaw);
    if (from === next) return true;
    const user = currentUser();
    if (!canChangeProjectStatus(user?.role, get().projectWorkflow)) {
      get().pushToast("You are not allowed to change project status", "danger");
      return false;
    }
    if (!isValidProjectTransition(from, next, get().projectWorkflow)) {
      get().pushToast(`Cannot move from ${from} to ${next}`, "danger");
      return false;
    }
    const actor = user?.name ?? currentActor();
    const at = new Date().toISOString();
    const when = displayNow();
    const change: ProjectStatusChange = {
      id: uid("sh"),
      from,
      to: next,
      actor,
      at,
      when,
    };
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? { ...p, status: next, statusHistory: [...(p.statusHistory ?? []), change] }
          : p,
      ),
    }));
    get().logActivity({
      type: "status",
      actor,
      action: `moved status from ${from} to ${next}`,
      companyId: project.companyId,
      projectId,
      entityType: "project",
      entityId: projectId,
      entityLabel: project.name,
      href: `/app/projects/view/?id=${projectId}`,
    });
    get().pushToast(`Status moved to ${next}`);
    return true;
  },
  setProjectWorkflowTransition: (from, to, allowed) => {
    if (!requireCap(get, "configure_lifecycle")) return;
    const projectWorkflow = toggleWorkflowTransition(get().projectWorkflow, from, to, allowed);
    persistProjectWorkflow(projectWorkflow);
    set({ projectWorkflow });
    get().pushToast(allowed ? `Allowed ${from} to ${to}` : `Blocked ${from} to ${to}`);
  },
  setProjectWorkflowRoles: (roles) => {
    if (!requireCap(get, "configure_lifecycle")) return;
    const changerRoles: Role[] = roles.includes("admin") ? roles : ["admin", ...roles];
    const projectWorkflow = { ...get().projectWorkflow, changerRoles };
    persistProjectWorkflow(projectWorkflow);
    set({ projectWorkflow });
    get().pushToast("Lifecycle roles updated");
  },

  updateProject: (id, patch) => {
    if (!requireCap(get, "edit_project")) return false;
    const prev = get().projects.find((p) => p.id === id);
    const { status: nextStatus, ...rest } = patch;
    if (nextStatus && prev && normalizeProjectStatus(nextStatus) !== normalizeProjectStatus(prev.status)) {
      if (!get().setProjectStatus(id, nextStatus)) {
        if (!Object.keys(rest).length) return false;
      }
    }
    if (prev && (rest.start !== undefined || rest.due !== undefined)) {
      const nextStart = rest.start ?? prev.start;
      const nextDue = rest.due ?? prev.due;
      const conflict = projectDateConflict(
        nextStart,
        nextDue,
        get().milestones.filter((row) => row.projectId === id),
        get().tasks.filter((row) => row.projectId === id),
      );
      if (conflict) {
        set({ planError: conflict });
        delete rest.start;
        delete rest.due;
        if (!Object.keys(rest).length) return false;
      }
    }
    if (prev && (rest.budgetAmount !== undefined || rest.budgetHours !== undefined)) {
      const projectTasks = get().tasks.filter((row) => row.projectId === id);
      const capError = validateProjectCaps(
        rest.budgetAmount ?? prev.budgetAmount,
        rest.budgetHours ?? prev.budgetHours,
        projectTasks,
        (task) => memberRate(task.assignee, { ...prev, ...rest }, get().team),
      );
      if (capError) {
        set({ planError: capError });
        delete rest.budgetAmount;
        delete rest.budgetHours;
        if (!Object.keys(rest).length) return false;
      }
    }
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, ...rest } : p)),
    }));
    if (prev) {
      if (
        (patch.budgetAmount !== undefined && patch.budgetAmount !== prev.budgetAmount) ||
        (patch.budgetHours !== undefined && patch.budgetHours !== prev.budgetHours)
      ) {
        get().logActivity({
          type: "budget",
          action:
            patch.budgetAmount !== undefined
              ? `changed budget to $${patch.budgetAmount.toLocaleString()}`
              : `changed hour budget to ${patch.budgetHours}h`,
          companyId: prev.companyId,
          projectId: id,
          entityType: "project",
          entityId: id,
          entityLabel: prev.name,
          href: `/app/projects/view/?id=${id}`,
        });
      } else if (patch.name || patch.due || patch.start || patch.description) {
        get().logActivity({
          type: "project",
          action: "updated project details",
          companyId: prev.companyId,
          projectId: id,
          entityType: "project",
          entityId: id,
          entityLabel: patch.name ?? prev.name,
          href: `/app/projects/view/?id=${id}`,
        });
      }
      if (patch.manager && patch.manager !== prev.manager) {
        const next = get().projects.find((row) => row.id === id) ?? { ...prev, manager: patch.manager };
        const owner = resolveNotifyEmail({
          name: patch.manager,
          people: assignmentPeople(get().team, get().contacts),
        });
        if (owner) {
          const href = projectHref(id);
          recordAssignmentMail(set, get, {
            to: owner.email,
            subject: projectAssignmentSubject(next.name),
            body: projectAssignmentBody({
              ownerName: owner.name,
              projectName: next.name,
              companyName: next.companyName,
              requestId: next.requestId,
              href,
              created: false,
            }),
            title: projectAssignmentSubject(next.name),
            href: `/app/projects/view/?id=${id}`,
          });
          get().pushToast(`Project updated. Owner notified at ${owner.email}`);
          return true;
        }
      }
    }
    get().pushToast("Project updated");
    return true;
  },

  deleteProject: (id) => {
    if (!requireCap(get, "delete_project")) return;
    const project = get().projects.find((p) => p.id === id);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
      milestones: s.milestones.filter((m) => m.projectId !== id),
      companies: project
        ? s.companies.map((c) =>
            c.id === project.companyId ? { ...c, openProjects: Math.max(0, c.openProjects - 1) } : c,
          )
        : s.companies,
    }));
    get().pushToast("Project deleted", "danger");
  },

  duplicateProject: (id) => {
    if (!requireCap(get, "create_project")) return "";
    const source = get().projects.find((p) => p.id === id);
    if (!source) return "";
    const newId = uid("p");
    const msMap = new Map<string, string>();
    get()
      .milestones.filter((m) => m.projectId === id)
      .forEach((m) => msMap.set(m.id, uid("m")));
    const newMilestones = get()
      .milestones.filter((m) => m.projectId === id)
      .map((m) => ({
        ...m,
        id: msMap.get(m.id)!,
        projectId: newId,
        parentId: m.parentId ? msMap.get(m.parentId) : undefined,
        status: "Not Started" as const,
      }));
    const newTasks = get()
      .tasks.filter((t) => t.projectId === id)
      .map((t) => ({
        ...t,
        id: uid("tk"),
        projectId: newId,
        projectName: `${source.name} (copy)`,
        milestoneId: t.milestoneId ? msMap.get(t.milestoneId) : undefined,
        status: "Not Started" as const,
        progress: 0,
        links: t.links.map((l) => ({ ...l, id: uid("tl") })),
      }));
    const project: Project = {
      ...source,
      id: newId,
      number: nextProjectNumber(get().projects),
      name: `${source.name} (copy)`,
      progress: 0,
      status: "Draft",
      loggedHours: 0,
      materials: source.materials.map((m) => ({ ...m, id: uid("mat") })),
      files: [],
      notes: [],
      statusHistory: [],
      scope: { ...source.scope, inScope: [...source.scope.inScope], outOfScope: [...source.scope.outOfScope], deliverables: [...source.scope.deliverables], assumptions: [...source.scope.assumptions] },
    };
    set((s) => ({
      projects: [project, ...s.projects],
      milestones: [...newMilestones, ...s.milestones],
      tasks: [...newTasks, ...s.tasks],
      companies: s.companies.map((c) =>
        c.id === source.companyId ? { ...c, openProjects: c.openProjects + 1 } : c,
      ),
    }));
    get().pushToast("Project duplicated");
    return newId;
  },

  createTicket: (input) => {
    if (!requireCap(get, "create_ticket")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    if (!company) return "";
    const number = Math.max(...get().tickets.map((t) => t.number), 1000) + 1;
    const id = uid("t");
    const status = input.status ?? "Open";
    const ticket: Ticket = {
      id,
      number,
      subject: input.subject,
      companyId: company.id,
      companyName: company.name,
      projectId: input.projectId,
      priority: input.priority,
      assignee: input.assignee,
      slaDue: input.slaDue?.trim() || "1d",
      status,
      submitted: todayIso(),
    };
    set((s) => ({
      tickets: [ticket, ...s.tickets],
      companies: status === "Resolved"
        ? s.companies
        : s.companies.map((c) =>
            c.id === company.id ? { ...c, openTickets: c.openTickets + 1 } : c,
          ),
      notifications: [
        {
          id: uid("n"),
          title: "New ticket",
          body: `#${number} ${input.subject}`,
          createdAt: displayNow(),
          read: false,
          href: `/app/tickets/view/?id=${id}`,
        },
        ...s.notifications,
      ],
    }));
    get().pushToast(`Ticket #${number} created`);
    return id;
  },

  createTask: (input) => {
    if (!requireCap(get, "create_task")) return "";
    const project = get().projects.find((p) => p.id === input.projectId);
    if (!project) return "";
    const id = uid("tk");
    const task: Task = {
      id,
      name: input.name,
      projectId: project.id,
      projectName: project.name,
      milestoneId: input.milestoneId,
      assignee: input.assignee,
      assigneeInitials: initialsFromName(input.assignee),
      status: input.status ?? "Not Started",
      priority: input.priority ?? "Med",
      progress: input.progress ?? (input.status === "Done" ? 100 : 0),
      category: input.category?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      due: input.due || defaultDatesInWindow(
        windowForTask(
          { milestoneId: input.milestoneId, parentTaskId: input.parentTaskId },
          project,
          get().milestones,
          get().tasks,
        ).window,
        { start: project.start, end: project.due },
      ).due,
      start: input.start ?? defaultDatesInWindow(
        windowForTask(
          { milestoneId: input.milestoneId, parentTaskId: input.parentTaskId },
          project,
          get().milestones,
          get().tasks,
        ).window,
        { start: project.start, end: project.due },
      ).start,
      clientEditable: false,
      estimateHours: input.estimateHours ?? 4,
      budgetAmount: input.budgetAmount,
      parentTaskId: input.parentTaskId,
      sortOrder: get().tasks.filter((t) =>
        input.parentTaskId
          ? t.parentTaskId === input.parentTaskId
          : t.projectId === project.id && t.milestoneId === input.milestoneId && !t.parentTaskId,
      ).length,
      links: input.attachmentName?.trim()
        ? [{ id: uid("lnk"), type: "file" as const, label: input.attachmentName.trim(), href: "" }]
        : [],
    };
    const timelineError = validateTaskDates(task, project, get().milestones, get().tasks);
    if (timelineError) {
      set({ planError: timelineError });
      return "";
    }
    const allocationError = validateTaskAllocation(
      task,
      project,
      get().tasks.filter((row) => row.projectId === project.id),
      (row) => memberRate(row.assignee, project, get().team),
    );
    if (allocationError) {
      set({ planError: allocationError });
      return "";
    }
    set((s) => ({ tasks: [task, ...s.tasks] }));
    get().logActivity({
      type: "task",
      actor: input.assignee,
      action: "created a task",
      companyId: project.companyId,
      projectId: project.id,
      entityType: "task",
      entityId: id,
      entityLabel: task.name,
      href: `/app/projects/view/?id=${project.id}`,
    });
    get().pushToast(`Task created on ${project.name}`);
    return id;
  },

  updateTask: (id, patch) => {
    const prev = get().tasks.find((t) => t.id === id);
    if (!prev || !canMutateTask(prev)) {
      get().pushToast("Your role cannot do that.", "danger");
      return;
    }
    const next = { ...prev, ...patch };
    const project = get().projects.find((p) => p.id === next.projectId);
    if (
      project &&
      (patch.start !== undefined ||
        patch.due !== undefined ||
        patch.milestoneId !== undefined ||
        patch.parentTaskId !== undefined)
    ) {
      const timelineError = validateTaskDates(next, project, get().milestones, get().tasks);
      if (timelineError) {
        set({ planError: timelineError });
        return;
      }
      const stuckChildren = childTasksOutsideTask(next, get().tasks);
      if (stuckChildren.length) {
        const mapped = get().tasks.map((row) => (row.id === next.id ? next : row));
        set({
          planError:
            validateTaskDates(stuckChildren[0], project, get().milestones, mapped) ??
            outsideParentMessage(next.name, { start: next.start, end: next.due }),
        });
        return;
      }
    }
    if (
      project &&
      (patch.budgetAmount !== undefined ||
        patch.estimateHours !== undefined ||
        patch.estimateMinutes !== undefined ||
        patch.hourlyRate !== undefined ||
        patch.budgetMode !== undefined ||
        patch.materials !== undefined)
    ) {
      const allocationError = validateTaskAllocation(
        next,
        project,
        get().tasks.filter((row) => row.projectId === next.projectId),
        (task) => memberRate(task.assignee, project, get().team),
      );
      if (allocationError) {
        set({ planError: allocationError });
        return;
      }
    }
    set((s) => {
      const tasks = s.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if (patch.status === "Done") next.progress = 100;
        if (patch.assignee) next.assigneeInitials = initialsFromName(patch.assignee);
        return next;
      });
      const task = tasks.find((t) => t.id === id);
      if (!task) return { tasks };
      const projectTasks = tasks.filter((t) => t.projectId === task.projectId);
      const progress = projectTasks.length
        ? Math.round(projectTasks.reduce((sum, t) => sum + t.progress, 0) / projectTasks.length)
        : 0;
      return {
        tasks,
        projects: s.projects.map((p) => (p.id === task.projectId ? { ...p, progress } : p)),
      };
    });
    if (prev) {
      const project = get().projects.find((p) => p.id === prev.projectId);
      if (patch.status && patch.status !== prev.status) {
        get().logActivity({
          type: "task",
          actor: prev.assignee,
          action: `moved task to ${patch.status}`,
          companyId: project?.companyId,
          projectId: prev.projectId,
          entityType: "task",
          entityId: id,
          entityLabel: prev.name,
          href: `/app/projects/view/?id=${prev.projectId}`,
        });
      } else if (patch.name || patch.assignee || patch.due) {
        get().logActivity({
          type: "task",
          action: "updated a task",
          companyId: project?.companyId,
          projectId: prev.projectId,
          entityType: "task",
          entityId: id,
          entityLabel: patch.name ?? prev.name,
          href: `/app/projects/view/?id=${prev.projectId}`,
        });
      }
    }
  },

  deleteTask: (id) => {
    if (!requireCap(get, "manage_plan")) return;
    set((s) => {
      const remove = new Set([id, ...s.tasks.filter((t) => t.parentTaskId === id).map((t) => t.id)]);
      return { tasks: s.tasks.filter((t) => !remove.has(t.id)) };
    });
    get().pushToast("Task deleted", "danger");
  },

  reorderTasks: (orderedIds) => {
    if (!requireCap(get, "manage_plan")) return;
    set((s) => ({
      tasks: s.tasks.map((task) => {
        const index = orderedIds.indexOf(task.id);
        return index >= 0 ? { ...task, sortOrder: index } : task;
      }),
    }));
  },

  reorderMilestones: (orderedIds) => {
    if (!requireCap(get, "manage_plan")) return;
    set((s) => ({
      milestones: s.milestones.map((milestone) => {
        const index = orderedIds.indexOf(milestone.id);
        return index >= 0 ? { ...milestone, sortOrder: index } : milestone;
      }),
    }));
  },

  createMilestone: (projectId, name, due, opts) => {
    if (!requireCap(get, "manage_plan")) return "";
    const project = get().projects.find((p) => p.id === projectId);
    const id = uid("m");
    const kind = opts?.kind ?? (opts?.parentId ? "group" : "phase");
    const parentId = opts?.parentId;
    const start = opts?.start ?? project?.start ?? todayIso();
    const nextDue = due || project?.due || start;
    if (project) {
      const timelineError = validateMilestoneDates(
        { name, start, due: nextDue, parentId },
        project,
        get().milestones,
      );
      if (timelineError) {
        set({ planError: timelineError });
        return "";
      }
    }
    set((s) => {
      const siblings = s.milestones.filter(
        (row) => row.projectId === projectId && (row.parentId ?? "") === (parentId ?? ""),
      );
      const sortOrder = siblings.reduce((max, row) => Math.max(max, row.sortOrder ?? -1), -1) + 1;
      return {
        milestones: [
          ...s.milestones,
          {
            id,
            projectId,
            name,
            due: nextDue,
            start,
            status: "Not Started",
            kind,
            parentId,
            sortOrder,
            assignee: project?.manager,
          },
        ],
      };
    });
    get().logActivity({
      type: "milestone",
      action: kind === "phase" ? "added a phase" : "added a workstream",
      companyId: project?.companyId,
      projectId,
      entityType: "milestone",
      entityId: id,
      entityLabel: name,
      href: `/app/projects/view/?id=${projectId}`,
    });
    get().pushToast(kind === "phase" ? "Phase added" : "Workstream added");
    return id;
  },

  updateMilestone: (id, patch) => {
    if (!requireCap(get, "manage_plan")) return;
    const prev = get().milestones.find((m) => m.id === id);
    if (prev && (patch.start !== undefined || patch.due !== undefined || patch.parentId !== undefined)) {
      const next = { ...prev, ...patch };
      const project = get().projects.find((p) => p.id === next.projectId);
      if (project) {
        const timelineError = validateMilestoneDates(next, project, get().milestones);
        if (timelineError) {
          set({ planError: timelineError });
          return;
        }
        const stuck = childTasksOutsideMilestone(next, get().milestones, get().tasks);
        if (stuck.length) {
          const mapped = get().milestones.map((row) => (row.id === next.id ? next : row));
          set({
            planError:
              validateTaskDates(stuck[0], project, mapped, get().tasks) ??
              outsideParentMessage(next.name, { start: next.start, end: next.due }),
          });
          return;
        }
      }
    }
    set((s) => ({
      milestones: s.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
    if (prev && (patch.name || patch.status || patch.due || patch.start)) {
      const project = get().projects.find((p) => p.id === prev.projectId);
      get().logActivity({
        type: "milestone",
        action: patch.status && patch.status !== prev.status ? `updated milestone to ${patch.status}` : "updated a milestone",
        companyId: project?.companyId,
        projectId: prev.projectId,
        entityType: "milestone",
        entityId: id,
        entityLabel: patch.name ?? prev.name,
        href: `/app/projects/view/?id=${prev.projectId}`,
      });
    }
  },

  deleteMilestone: (id) => {
    if (!requireCap(get, "manage_plan")) return;
    set((s) => {
      const childIds = s.milestones.filter((m) => m.parentId === id).map((m) => m.id);
      const remove = new Set([id, ...childIds]);
      return {
        milestones: s.milestones.filter((m) => !remove.has(m.id)),
        tasks: s.tasks.map((t) =>
          t.milestoneId && remove.has(t.milestoneId) ? { ...t, milestoneId: undefined } : t,
        ),
      };
    });
    get().pushToast("Plan item deleted", "danger");
  },

  addTaskLink: (taskId, link) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task || !canMutateTask(task)) {
      get().pushToast("Your role cannot do that.", "danger");
      return;
    }
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, links: [{ id: uid("tl"), ...link }, ...t.links] } : t,
      ),
    }));
    get().pushToast("Link added to task");
  },

  removeTaskLink: (taskId, linkId) => {
    if (!requireCap(get, "manage_plan")) return;
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, links: t.links.filter((l) => l.id !== linkId) } : t,
      ),
    }));
  },

  linkFileToTask: (projectId, fileId, taskId) => {
    if (!requireAny(get, "manage_plan", "manage_files")) return;
    const file = get().projects.find((p) => p.id === projectId)?.files.find((f) => f.id === fileId);
    if (!file) return;
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              files: p.files.map((f) =>
                f.id === fileId
                  ? { ...f, linkedTaskIds: Array.from(new Set([...(f.linkedTaskIds ?? []), taskId])) }
                  : f,
              ),
            }
          : p,
      ),
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              links: t.links.some((l) => l.fileId === fileId)
                ? t.links
                : [
                    {
                      id: uid("tl"),
                      type: file.kind === "img" ? "image" : "file",
                      label: file.name,
                      href: `#${fileId}`,
                      fileId,
                    },
                    ...t.links,
                  ],
            }
          : t,
      ),
    }));
    get().pushToast(`Linked ${file.name} to task`);
  },

  updateProjectScope: (projectId, scope) => {
    if (!requireCap(get, "edit_project")) return;
    set((s) => ({
      projects: s.projects.map((p) => (p.id === projectId ? { ...p, scope } : p)),
    }));
    get().pushToast("Scope updated");
  },

  setProjectRate: (projectId, memberName, hourlyRate) => {
    if (!requireCap(get, "manage_rates")) return;
    const project = get().projects.find((p) => p.id === projectId);
    if (!project) return;
    const rates = [
      ...(project.rates ?? []).filter((row) => row.memberName !== memberName),
      { memberName, hourlyRate },
    ];
    set((s) => ({
      projects: s.projects.map((p) => (p.id === projectId ? { ...p, rates } : p)),
    }));
    get().logActivity({
      type: "budget",
      action: `set ${memberName} rate to $${hourlyRate}/h`,
      companyId: project.companyId,
      projectId,
      entityType: "project",
      entityId: projectId,
      entityLabel: project.name,
      href: `/app/projects/view/?id=${projectId}`,
    });
    get().pushToast(`Rate updated for ${memberName}`);
  },

  addTeamMember: (input) => {
    if (currentUser() && !requireCap(get, "manage_users")) return "";
    if (typeof window !== "undefined") {
      const active = window.localStorage.getItem("dmc-pmo-active-instance");
      if (active && active !== "inst-dmc") {
        const inst = get().workspaceInstances.find((row) => row.id === active) ?? get().workspaceInstances[0];
        const limit = inst?.seats ?? 5;
        const used = get().team.filter((row) => row.active !== false).length;
        if (used >= limit) {
          get().pushToast(`This workspace includes ${limit} seats. Add seats before inviting another person.`, "danger");
          return "";
        }
      }
    }
    const id = uid("tm");
    const sendInvite = input.sendInvite === true;
    const member: TeamMember = {
      id,
      name: input.name,
      firstName: input.firstName,
      lastName: input.lastName,
      title: input.title,
      email: input.email,
      phone: input.phone,
      mobile: input.mobile,
      role: input.role,
      initials: initialsFromName(input.name),
      active: input.active ?? true,
      billRate: input.billRate,
      costRate: input.costRate,
      managerId: input.managerId,
      department: input.department,
      skills: input.skills,
      timezone: input.timezone,
      startDate: input.startDate,
      username: input.username,
      financialVisibility: input.financialVisibility,
      avatarUrl: undefined,
      notifyEmail: input.notifyEmail,
      invitedAt: sendInvite ? displayNow() : input.invitedAt,
      roleUpdatedAt: new Date().toISOString(),
    };
    set((s) => ({ team: [member, ...s.team] }));
    persistTeam(get().team);
    if (sendInvite) {
      sendUserInviteMail(set, get, member);
      get().pushToast(`Sending invite to ${member.email}`);
    } else {
      get().pushToast(`${member.name} added`);
    }
    return id;
  },

  inviteTeamMember: (id) => {
    if (!requireCap(get, "manage_users")) return;
    const member = get().team.find((row) => row.id === id);
    if (!member?.email) {
      get().pushToast("This person needs an email before you can invite them.", "danger");
      return;
    }
    const invited = { ...member, invitedAt: displayNow() };
    set((s) => ({
      team: s.team.map((row) => (row.id === id ? invited : row)),
    }));
    persistTeam(get().team);
    sendUserInviteMail(set, get, invited);
    get().pushToast(`Sending invite to ${invited.email}`);
  },

  registerAccount: (input) => {
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim() || email;
    if (input.instanceId && input.instanceId !== "inst-dmc") {
      const joining = Boolean(input.acceptInvite);
      return upsertDirectoryUser({
        name,
        email,
        role: joining ? roleForNewSession(email, [], input.role) : "admin",
        entraOid: input.entraOid,
        notifyEmail: input.notifyEmail ?? true,
        signInAllowed: true,
        instanceId: input.instanceId,
      });
    }
    const role = roleForNewSession(email, get().team, input.role);
    const notifyEmail = input.notifyEmail ?? true;
    const existingAccount = findAccountByEmail(email);
    const isNew = !existingAccount;
    const alreadyOnTeam = get().team.some((m) => sameRosterEmail(m.email, email) && m.active !== false);
    if (
      existingAccount?.instanceId &&
      existingAccount.instanceId !== "inst-dmc" &&
      existingAccount.signInAllowed !== false &&
      !input.instanceId
    ) {
      return upsertDirectoryUser({
        name,
        email,
        role: existingAccount.role || "admin",
        entraOid: input.entraOid,
        notifyEmail,
        signInAllowed: true,
        instanceId: existingAccount.instanceId,
      });
    }
    if (input.acceptInvite && !isSuperAdminEmail(email)) {
      const user = upsertDirectoryUser({
        name,
        email,
        role,
        companyId: input.companyId,
        entraOid: input.entraOid,
        notifyEmail,
        signInAllowed: true,
      });
      if (!alreadyOnTeam) {
        const [firstName, ...rest] = name.split(" ");
        set((s) => ({
          team: [
            ...s.team,
            {
              id: uid("tm"),
              name,
              firstName,
              lastName: rest.join(" "),
              title: "Team member",
              email,
              role,
              initials: user.initials,
              active: true,
              billRate: 0,
              costRate: 0,
              username: email.split("@")[0],
              invitedAt: displayNow(),
            },
          ],
        }));
        persistTeam(get().team);
      }
      return user;
    }
    if (!isSuperAdminEmail(email) && !alreadyOnTeam) {
      return upsertDirectoryUser({
        name,
        email,
        role: "staff",
        entraOid: input.entraOid,
        notifyEmail,
        signInAllowed: false,
      });
    }
    const user = upsertDirectoryUser({
      name,
      email,
      role,
      companyId: input.companyId,
      entraOid: input.entraOid,
      notifyEmail,
      signInAllowed: true,
    });
    if (role !== "client" && !alreadyOnTeam) {
      const [firstName, ...rest] = name.split(" ");
      get().addTeamMember({
        name,
        firstName,
        lastName: rest.join(" "),
        title: role === "admin" ? "Administrator" : "Team member",
        email,
        role,
        billRate: 0,
        costRate: 0,
        department: "PMO",
        username: email.split("@")[0],
        financialVisibility: "hours",
        avatarUrl: user.avatarUrl,
      });
    }
    if (isNew && notifyEmail) {
      get().queueEmail(
        email,
        "Welcome to Uhuru",
        `Hi ${name.split(" ")[0] || "there"},\n\nYour Uhuru account is ready. We will send workspace notifications to ${email}. Sign in with Microsoft Entra ID using this same address.\n\nOpen the workspace: ${typeof window !== "undefined" ? window.location.origin : ""}/login/\n`,
      );
      set((s) => ({
        notifications: [
          {
            id: uid("n"),
            title: "Welcome to Uhuru",
            body: `Account created for ${email}. Notifications will go to this address.`,
            createdAt: displayNow(),
            read: false,
            href: "/app/settings",
          },
          ...s.notifications,
        ],
      }));
    }
    writeAccountExtras({
      team: get().team,
      mail: get().emailOutbox,
      notes: get().notifications,
    });
    get().pushToast(isNew ? `Account ready for ${email}` : `Signed in as ${email}`);
    return user;
  },

  updateTeamMember: (id, patch) => {
    if (!requireCap(get, "manage_users")) return;
    const stamped = patch.role ? { ...patch, roleUpdatedAt: new Date().toISOString() } : patch;
    set((s) => ({
      team: s.team.map((m) => (m.id === id ? { ...m, ...stamped, initials: stamped.name ? initialsFromName(stamped.name) : m.initials } : m)),
    }));
    persistTeam(get().team);
    get().pushToast("Team member updated");
  },

  setTeamMemberActive: (id, active) => {
    if (!requireCap(get, "manage_users")) return;
    set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, active } : m)) }));
    persistTeam(get().team);
    get().pushToast(active ? "Member reactivated" : "Member deactivated", active ? "success" : "danger");
  },
  addProjectMember: (input) => {
    if (!requireCap(get, "manage_project_team")) return "";
    const project = get().projects.find((p) => p.id === input.projectId);
    const teamMember = get().team.find((m) => m.id === input.memberId);
    const contact = teamMember ? undefined : get().contacts.find((c) => c.id === input.memberId);
    const member = teamMember
      ? { id: teamMember.id, name: teamMember.name, email: teamMember.email }
      : contact
        ? { id: contact.id, name: contact.name, email: contact.email }
        : undefined;
    if (!project || !member) return "";
    if (get().allocations.some((row) => row.projectId === project.id && row.memberId === member.id)) {
      get().pushToast(`${member.name} is already on this team`, "info");
      return "";
    }
    const id = uid("al");
    const allocationPct = Math.max(0, input.allocationPct);
    const allocation: ResourceAllocation = {
      id,
      memberId: member.id,
      memberName: member.name,
      projectId: project.id,
      projectName: project.name,
      allocationPct,
      hoursPerWeek: weeklyHoursFromAllocation(allocationPct),
      start: project.start,
      end: project.due,
      projectRole: input.projectRole,
      responsibility: input.responsibility,
    };
    set((s) => ({ allocations: [allocation, ...s.allocations] }));
    get().logActivity({
      type: "project",
      action: `added ${member.name} to the team`,
      companyId: project.companyId,
      projectId: project.id,
      entityType: "project",
      entityId: project.id,
      entityLabel: project.name,
      href: `/app/projects/view/?id=${project.id}`,
    });
    if (input.projectRole === OWNER_ROLE && project.manager !== member.name) {
      set((s) => ({
        projects: s.projects.map((row) => (row.id === project.id ? { ...row, manager: member.name } : row)),
      }));
    }
    const notified = resolveNotifyEmail({
      name: member.name,
      email: member.email,
      people: assignmentPeople(get().team, get().contacts),
    });
    if (notified) {
      const href = projectHref(project.id);
      const owner = input.projectRole === OWNER_ROLE;
      recordAssignmentMail(set, get, {
        to: notified.email,
        subject: owner ? projectAssignmentSubject(project.name) : memberAssignmentSubject(project.name, input.projectRole),
        body: owner
          ? projectAssignmentBody({
              ownerName: notified.name,
              projectName: project.name,
              companyName: project.companyName,
              requestId: project.requestId,
              href,
              created: false,
            })
          : memberAssignmentBody({
              memberName: notified.name,
              projectName: project.name,
              companyName: project.companyName,
              role: input.projectRole,
              href,
            }),
        title: owner ? projectAssignmentSubject(project.name) : memberAssignmentSubject(project.name, input.projectRole),
        href: `/app/projects/view/?id=${project.id}`,
      });
      get().pushToast(`${member.name} added to the team. Notified at ${notified.email}`);
    } else {
      get().pushToast(`${member.name} added to the team`);
    }
    return id;
  },
  updateProjectMember: (id, patch) => {
    if (!requireCap(get, "manage_project_team")) return;
    const prev = get().allocations.find((row) => row.id === id);
    const nextPatch = { ...patch };
    if (nextPatch.allocationPct !== undefined) {
      nextPatch.hoursPerWeek = weeklyHoursFromAllocation(nextPatch.allocationPct);
    }
    set((s) => ({
      allocations: s.allocations.map((row) => (row.id === id ? { ...row, ...nextPatch } : row)),
    }));
    if (prev) {
      const project = get().projects.find((p) => p.id === prev.projectId);
      get().logActivity({
        type: "project",
        action: `updated ${prev.memberName} on the team`,
        companyId: project?.companyId,
        projectId: prev.projectId,
        entityType: "project",
        entityId: prev.projectId,
        entityLabel: project?.name ?? prev.projectName,
        href: `/app/projects/view/?id=${prev.projectId}`,
      });
    }
    get().pushToast("Team assignment updated");
  },
  removeProjectMember: (id) => {
    if (!requireCap(get, "manage_project_team")) return;
    const prev = get().allocations.find((row) => row.id === id);
    set((s) => ({ allocations: s.allocations.filter((row) => row.id !== id) }));
    if (prev) {
      const project = get().projects.find((p) => p.id === prev.projectId);
      get().logActivity({
        type: "project",
        action: `removed ${prev.memberName} from the team`,
        companyId: project?.companyId,
        projectId: prev.projectId,
        entityType: "project",
        entityId: prev.projectId,
        entityLabel: project?.name ?? prev.projectName,
        href: `/app/projects/view/?id=${prev.projectId}`,
      });
      get().pushToast(`${prev.memberName} removed from the team`);
    }
  },

  createTimeEntry: (input) => {
    if (!requireCap(get, "log_time")) return "";
    const actor = currentUser();
    if (actor?.role === "staff" && input.userName !== actor.name && input.userName !== "J. Kim") {
      get().pushToast("Staff can only log their own time.", "danger");
      return "";
    }
    const project = get().projects.find((p) => p.id === input.projectId);
    if (!project) return "";
    const task = get().tasks.find((t) => t.id === input.taskId);
    const milestone =
      get().milestones.find((item) => item.id === input.milestoneId) ??
      get().milestones.find((item) => item.id === task?.milestoneId);
    const workKind = input.workKind ?? (task?.parentTaskId ? "subtask" : task ? "task" : milestone ? "phase" : "project");
    const id = uid("te");
    const entry: TimeEntry = {
      id,
      userName: input.userName,
      projectId: project.id,
      projectName: project.name,
      milestoneId: milestone?.id,
      milestoneName: milestone?.name,
      taskId: task?.id,
      taskName: task?.name,
      workKind,
      date: input.date,
      start: input.start,
      hours: input.hours,
      billable: input.billable,
      note: input.note,
      status: "Draft",
    };
    set((s) => ({
      timeEntries: [entry, ...s.timeEntries],
      projects: s.projects.map((p) =>
        p.id === project.id ? { ...p, loggedHours: p.loggedHours + input.hours } : p,
      ),
      activities: [
        activityRecord({
          type: "time",
          actor: input.userName,
          action: `logged ${input.hours}h`,
          companyId: project.companyId,
          projectId: project.id,
          entityType: task ? "task" : milestone ? "milestone" : "project",
          entityId: id,
          entityLabel: task?.name ?? milestone?.name ?? project.name,
          href: `/app/projects/view/?id=${project.id}`,
          text: `${input.userName} logged ${input.hours}h on ${project.name}.`,
        }),
        ...s.activities,
      ],
    }));
    get().pushToast("Time entry saved");
    return id;
  },

  updateTimeEntry: (id, patch) => {
    if (!requireCap(get, "log_time")) return;
    const prev = get().timeEntries.find((item) => item.id === id);
    if (!prev) return;
    const actor = currentUser();
    const own = prev.userName === actor?.name || prev.userName === "J. Kim";
    if (actor?.role === "staff" && !own) {
      get().pushToast("Staff can only edit their own time.", "danger");
      return;
    }
    if (prev.status === "Approved" && !can(actor?.role, "approve_time", actor?.id)) {
      get().pushToast("Approved time needs an approver to change.", "danger");
      return;
    }
    const task = get().tasks.find((item) => item.id === (patch.taskId ?? prev.taskId));
    const milestone =
      get().milestones.find((item) => item.id === (patch.milestoneId ?? prev.milestoneId)) ??
      get().milestones.find((item) => item.id === task?.milestoneId);
    const nextHours = patch.hours ?? prev.hours;
    const hoursDelta = nextHours - prev.hours;
    set((s) => ({
      timeEntries: s.timeEntries.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              taskId: patch.taskId !== undefined ? task?.id : item.taskId,
              taskName: patch.taskId !== undefined ? task?.name : item.taskName,
              milestoneId: patch.milestoneId !== undefined ? milestone?.id : item.milestoneId,
              milestoneName: patch.milestoneId !== undefined ? milestone?.name : item.milestoneName,
              workKind: patch.workKind ?? item.workKind,
              status: item.status === "Approved" ? item.status : "Draft",
            }
          : item,
      ),
      projects: hoursDelta
        ? s.projects.map((project) =>
            project.id === prev.projectId ? { ...project, loggedHours: project.loggedHours + hoursDelta } : project,
          )
        : s.projects,
    }));
    get().pushToast("Time entry updated");
  },

  deleteTimeEntry: (id) => {
    if (!requireCap(get, "log_time")) return;
    const prev = get().timeEntries.find((item) => item.id === id);
    if (!prev) return;
    const actor = currentUser();
    const own = prev.userName === actor?.name || prev.userName === "J. Kim";
    if (actor?.role === "staff" && !own) {
      get().pushToast("Staff can only delete their own time.", "danger");
      return;
    }
    if (prev.status === "Approved" && !can(actor?.role, "approve_time", actor?.id)) {
      get().pushToast("Approved time needs an approver to delete.", "danger");
      return;
    }
    set((s) => ({
      timeEntries: s.timeEntries.filter((item) => item.id !== id),
      projects: s.projects.map((project) =>
        project.id === prev.projectId ? { ...project, loggedHours: Math.max(0, project.loggedHours - prev.hours) } : project,
      ),
    }));
    get().pushToast("Time entry deleted");
  },

  startTimeTimer: (input) => {
    if (!requireCap(get, "log_time")) return "";
    const id = uid("tmr");
    const timer: TimeTimer = { ...input, id, startedAt: Date.now() };
    set((s) => ({ timeTimers: [timer, ...s.timeTimers], showTimeTimers: true }));
    get().pushToast(`Timer started on ${input.label}`);
    return id;
  },

  stopTimeTimer: (id) => {
    const timer = get().timeTimers.find((item) => item.id === id);
    set((s) => ({ timeTimers: s.timeTimers.filter((item) => item.id !== id) }));
    return timer;
  },

  setShowTimeTimers: (show) => set({ showTimeTimers: show }),

  createExpense: (input) => {
    if (!requireCap(get, "create_expense")) return "";
    const project = input.projectId ? get().projects.find((p) => p.id === input.projectId) : undefined;
    const company = input.companyId
      ? get().companies.find((c) => c.id === input.companyId)
      : project
        ? get().companies.find((c) => c.id === project.companyId)
        : undefined;
    const retainer = input.retainerId ? get().retainers.find((r) => r.id === input.retainerId) : undefined;
    const belongLabel =
      input.belongLabel || project?.name || company?.name || retainer?.name || "Unassigned";
    if (!project && !company && !retainer) return "";
    const id = uid("ex");
    const expense: Expense = {
      id,
      vendor: input.vendor,
      projectId: project?.id ?? "",
      projectName: project?.name || belongLabel,
      amount: input.amount,
      status: "Pending",
      date: input.date || todayIso(),
      note: input.note,
      userName: input.owner || currentActor(),
      title: input.title || input.vendor,
      type: input.type,
      companyId: company?.id ?? retainer?.companyId,
      companyName: company?.name ?? retainer?.companyName,
      retainerId: retainer?.id,
      belongLabel,
      owner: input.owner || currentActor(),
      attachmentName: input.attachmentName,
      miles: input.miles,
      mileRate: input.mileRate,
    };
    set((s) => ({ expenses: [expense, ...s.expenses] }));
    get().pushToast("Expense submitted for approval");
    return id;
  },

  createPurchase: (input) => {
    if (!requireCap(get, "create_expense")) return "";
    const company = input.companyId ? get().companies.find((c) => c.id === input.companyId) : undefined;
    const project = input.projectId ? get().projects.find((p) => p.id === input.projectId) : undefined;
    const id = uid("po");
    const purchase: Purchase = {
      id,
      title: input.title,
      vendor: input.vendor,
      amount: input.amount,
      date: input.date,
      status: "Open",
      owner: input.owner,
      note: input.note,
      companyId: company?.id ?? project?.companyId,
      companyName: company?.name ?? project?.companyName,
      projectId: project?.id,
      projectName: project?.name,
    };
    set((s) => ({ purchases: [purchase, ...s.purchases] }));
    get().pushToast("Purchase added");
    return id;
  },

  createBillMaterial: (input) => {
    if (!requireAny(get, "create_invoice", "edit_project")) return "";
    const company = input.companyId ? get().companies.find((c) => c.id === input.companyId) : undefined;
    const project = input.projectId ? get().projects.find((p) => p.id === input.projectId) : undefined;
    const id = uid("bmat");
    const material: BillMaterial = {
      id,
      title: input.title,
      qty: input.qty,
      purchasePrice: input.purchasePrice,
      salePrice: input.salePrice,
      date: todayIso(),
      sku: input.sku,
      companyId: company?.id ?? project?.companyId,
      companyName: company?.name ?? project?.companyName,
      projectId: project?.id,
      projectName: project?.name,
    };
    set((s) => ({ billMaterials: [material, ...s.billMaterials] }));
    get().pushToast("Material added");
    return id;
  },

  createOpportunity: (input) => {
    if (!requireCap(get, "create_opportunity")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    if (!company) return "";
    const id = uid("o");
    const opp: Opportunity = {
      id,
      name: input.name,
      companyId: company.id,
      companyName: company.name,
      stage: "Qualify",
      amount: input.amount,
      close: input.close,
    };
    set((s) => ({ opportunities: [opp, ...s.opportunities] }));
    get().pushToast("Opportunity added");
    return id;
  },

  advanceOpportunity: (id) => {
    if (!requireCap(get, "advance_opportunity")) return;
    const order: Opportunity["stage"][] = ["Qualify", "Propose", "Negotiate", "Won"];
    const opp = get().opportunities.find((o) => o.id === id);
    if (!opp || opp.stage === "Won" || opp.stage === "Lost") return;
    const idx = order.indexOf(opp.stage);
    const next = order[Math.min(idx + 1, order.length - 1)];
    set((s) => ({
      opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, stage: next } : o)),
    }));
    if (next === "Won") {
      get().createProject({
        name: opp.name,
        companyId: opp.companyId,
        manager: "M. Doyle",
        due: opp.close,
        budgetHours: 80,
      });
      get().pushToast(`${opp.name} won and converted to a project`);
    } else {
      get().pushToast(`Moved to ${next}`);
    }
  },

  approveExpense: (id) => {
    if (!requireCap(get, "approve_expense")) return;
    set((s) => ({
      expenses: s.expenses.map((e) => (e.id === id ? { ...e, status: "Approved" } : e)),
    }));
    const expense = get().expenses.find((e) => e.id === id);
    const project = expense ? get().projects.find((p) => p.id === expense.projectId) : undefined;
    if (expense) {
      get().logActivity({
        type: "approval",
        action: "approved an expense",
        companyId: project?.companyId,
        projectId: expense.projectId,
        entityType: "expense",
        entityId: id,
        entityLabel: `${expense.vendor} · $${expense.amount}`,
        href: `/app/projects/view/?id=${expense.projectId}`,
      });
    }
    get().pushToast("Expense approved");
  },

  updateTaskStatus: (taskId, status) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task || !canMutateTask(task)) {
      get().pushToast("Your role cannot do that.", "danger");
      return;
    }
    set((s) => {
      const tasks = s.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status, dueLabel: status === "Done" ? `Completed ${formatDisplayDate(todayIso())}` : t.dueLabel }
          : t,
      );
      if (!task) return { tasks };
      const projectTasks = tasks.filter((t) => t.projectId === task.projectId);
      const done = projectTasks.filter((t) => t.status === "Done").length;
      const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
      return {
        tasks,
        projects: s.projects.map((p) => (p.id === task.projectId ? { ...p, progress } : p)),
      };
    });
    if (task) {
      const project = get().projects.find((p) => p.id === task.projectId);
      get().logActivity({
        type: "task",
        actor: task.assignee,
        action: `moved task to ${status}`,
        companyId: project?.companyId,
        projectId: task.projectId,
        entityType: "task",
        entityId: taskId,
        entityLabel: task.name,
        href: `/app/projects/view/?id=${task.projectId}`,
      });
    }
  },

  updateTicketStatus: (ticketId, status) => {
    get().updateTicket(ticketId, { status });
  },

  updateTicket: (ticketId, patch) => {
    if (!requireCap(get, "update_ticket")) return;
    const prev = get().tickets.find((t) => t.id === ticketId);
    if (!prev) return;
    const actor = currentUser();
    if (actor?.role === "staff" && !isAssignedName(actor, prev.assignee)) {
      get().pushToast("Staff can only update tickets assigned to them.", "danger");
      return;
    }
    const nextCompany = patch.companyId ? get().companies.find((company) => company.id === patch.companyId) : undefined;
    if (patch.companyId && !nextCompany) return;
    set((s) => {
      const companyId = nextCompany?.id ?? prev.companyId;
      const tickets = s.tickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket;
        return {
          ...ticket,
          ...patch,
          companyId,
          companyName: nextCompany?.name ?? ticket.companyName,
        };
      });
      const nextStatus = patch.status ?? prev.status;
      const companies = adjustOpenTickets(s.companies, prev, { companyId, status: nextStatus });
      return { tickets, companies };
    });
    if (patch.status && Object.keys(patch).every((key) => key === "status")) {
      get().pushToast(`Ticket marked ${patch.status}`);
      return;
    }
    get().pushToast(patch.assignee && Object.keys(patch).length === 1 ? `Ticket assigned to ${patch.assignee}` : "Ticket updated");
  },

  deleteTicket: (ticketId) => {
    if (!requireCap(get, "update_ticket")) return;
    const prev = get().tickets.find((ticket) => ticket.id === ticketId);
    if (!prev) return;
    const actor = currentUser();
    if (actor?.role === "staff" && !isAssignedName(actor, prev.assignee)) {
      get().pushToast("Staff can only update tickets assigned to them.", "danger");
      return;
    }
    set((s) => ({
      tickets: s.tickets.filter((ticket) => ticket.id !== ticketId),
      ticketMessages: s.ticketMessages.filter((message) => message.ticketId !== ticketId),
      companies: prev.status === "Resolved"
        ? s.companies
        : s.companies.map((company) =>
            company.id === prev.companyId ? { ...company, openTickets: Math.max(0, company.openTickets - 1) } : company,
          ),
    }));
    get().pushToast(`Ticket #${prev.number} deleted`);
  },

  addTicketMessage: (ticketId, author, body, visibility) => {
    if (!requireAny(get, "update_ticket", "add_note")) return;
    set((s) => ({
      ticketMessages: [
        {
          id: uid("tm"),
          ticketId,
          author,
          body,
          createdAt: displayNow(),
          visibility,
        },
        ...s.ticketMessages,
      ],
    }));
    get().pushToast(visibility === "internal" ? "Internal note added" : "Reply sent");
  },

  submitTimeEntry: (id) => {
    if (!requireCap(get, "log_time")) return;
    const entry = get().timeEntries.find((t) => t.id === id);
    const actor = currentUser();
    if (actor?.role === "staff" && entry && entry.userName !== actor.name && entry.userName !== "J. Kim") {
      get().pushToast("Staff can only submit their own time.", "danger");
      return;
    }
    set((s) => ({
      timeEntries: s.timeEntries.map((t) => (t.id === id ? { ...t, status: "Submitted" } : t)),
    }));
    get().pushToast("Timesheet line submitted");
  },

  approveTimeEntry: (id) => {
    if (!requireCap(get, "approve_time")) return;
    set((s) => ({
      timeEntries: s.timeEntries.map((t) => (t.id === id ? { ...t, status: "Approved" } : t)),
    }));
    const entry = get().timeEntries.find((t) => t.id === id);
    const project = entry ? get().projects.find((p) => p.id === entry.projectId) : undefined;
    if (entry) {
      get().logActivity({
        type: "approval",
        action: "approved time",
        companyId: project?.companyId,
        projectId: entry.projectId,
        entityType: "time",
        entityId: id,
        entityLabel: `${entry.hours}h · ${entry.projectName}`,
        href: "/app/timesheets",
      });
    }
    get().pushToast("Time approved");
  },

  rejectTimeEntry: (id) => {
    if (!requireCap(get, "approve_time")) return;
    set((s) => ({
      timeEntries: s.timeEntries.map((t) => (t.id === id ? { ...t, status: "Rejected" } : t)),
    }));
    get().pushToast("Time rejected", "danger");
  },

  allocateRetainerHours: (id, hours) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => {
      const retainers = s.retainers.map((r) =>
        r.id === id ? { ...r, usedHours: Math.max(0, r.usedHours + hours) } : r,
      );
      const open = s.retainerPeriods.find((p) => p.retainerId === id && p.status === "Opened");
      const retainerPeriods = open
        ? s.retainerPeriods.map((p) =>
            p.id === open.id ? { ...p, usedHours: Math.max(0, p.usedHours + hours) } : p,
          )
        : s.retainerPeriods;
      return { retainers, retainerPeriods };
    });
    get().pushToast(hours >= 0 ? `Allocated ${hours}h to retainer` : `Removed ${Math.abs(hours)}h from retainer`);
  },

  createInvoiceDraft: (companyId, opts) => {
    if (!requireCap(get, "create_invoice")) return "";
    const company = get().companies.find((c) => c.id === companyId);
    if (!company) return "";
    const project = opts?.projectId ? get().projects.find((p) => p.id === opts.projectId) : undefined;
    const retainer = opts?.retainerId ? get().retainers.find((r) => r.id === opts.retainerId) : undefined;
    const contact = opts?.billToContactId ? get().contacts.find((c) => c.id === opts.billToContactId) : undefined;
    const id = uid("inv");
    const raised = opts?.raised ?? todayIso();
    const terms = opts?.terms ?? company.billingTerms;
    const lineItems =
      opts?.lineItems?.map((line) => ({
        ...line,
        id: line.id || uid("il"),
        amount: computeLineAmount(line),
      })) ?? [emptyInvoiceLine("service", { description: opts?.description ?? "Professional services", amount: opts?.amount ?? 2500 })];
    const totals = invoiceTotals(lineItems);
    const amount = opts?.amount ?? totals.total;
    const number = opts?.number?.trim() || nextInvoiceNumber(get().invoices.length);
    const invoice: Invoice = {
      id,
      number,
      companyId: company.id,
      companyName: company.name,
      amount,
      terms,
      due: opts?.due ?? dueFromTerms(raised, terms),
      status: "Draft",
      lineItems,
      projectId: project?.id,
      retainerId: retainer?.id,
      title: opts?.title ?? opts?.description ?? (project ? `${project.name} invoice` : `Invoice for ${company.name}`),
      owner: opts?.owner,
      creator: currentUser()?.name,
      manager: opts?.owner,
      billToContactId: contact?.id ?? opts?.billToContactId,
      billToName: contact?.name ?? opts?.billToName,
      currency: opts?.currency ?? "USD",
      raised,
      billingThrough: opts?.billingThrough,
      poNumber: opts?.poNumber,
      description: opts?.description,
      internalDescription: opts?.internalDescription,
      templateId: opts?.templateId,
      milestoneId: opts?.milestoneId,
      invoiceFor: opts?.invoiceFor,
      taxAmount: totals.tax,
      deliverableDocs: opts?.deliverableDocs,
      attachDeliverables: opts?.attachDeliverables,
    };
    set((s) => ({ invoices: [invoice, ...s.invoices] }));
    get().pushToast(`${number} draft created`);
    if (opts?.send) get().sendInvoice(id);
    return id;
  },

  updateInvoice: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    const actor = currentUser()?.name;
    set((s) => ({
      invoices: s.invoices.map((invoice) => {
        if (invoice.id !== id) return invoice;
        const next = {
          ...invoice,
          ...patch,
          modifiedBy: patch.modifiedBy ?? actor,
          modifiedAt: patch.modifiedAt ?? todayIso(),
        };
        if (patch.lineItems) {
          const totals = invoiceTotals(patch.lineItems);
          next.amount = totals.total;
          next.taxAmount = totals.tax;
        }
        return next;
      }),
    }));
  },

  deleteInvoice: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const invoice = get().invoices.find((row) => row.id === id);
    if (!invoice) return;
    set((s) => ({ invoices: s.invoices.filter((row) => row.id !== id) }));
    get().pushToast(`${invoice.number} deleted`, "danger");
  },

  createInvoiceTemplate: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("tpl");
    const template: InvoiceTemplate = blankInvoiceTemplate({ ...input, id, summary: "" });
    set((s) => ({ invoiceTemplates: [template, ...s.invoiceTemplates] }));
    get().pushToast(`${template.name} saved as a template`);
    return id;
  },

  updateInvoiceTemplate: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      invoiceTemplates: s.invoiceTemplates.map((template) =>
        template.id === id ? blankInvoiceTemplate({ ...template, ...patch, summary: "" }) : template,
      ),
    }));
    get().pushToast("Invoice template updated");
  },

  deleteInvoiceTemplate: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const template = get().invoiceTemplates.find((row) => row.id === id);
    set((s) => ({ invoiceTemplates: s.invoiceTemplates.filter((row) => row.id !== id) }));
    if (template) get().pushToast(`${template.name} removed`);
  },

  createBillingRate: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("rate");
    const row: BillingRate = { ...input, id, title: input.title.trim() || "Untitled rate" };
    set((s) => ({ billingRates: [...s.billingRates, row] }));
    get().pushToast(`${row.title} saved`);
    return id;
  },
  updateBillingRate: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      billingRates: s.billingRates.map((row) => (row.id === id ? { ...row, ...patch, title: (patch.title ?? row.title).trim() || row.title } : row)),
    }));
    get().pushToast("Rate updated");
  },
  setBillingRateActive: (id, active) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().billingRates.find((item) => item.id === id);
    set((s) => ({ billingRates: s.billingRates.map((item) => (item.id === id ? { ...item, active } : item)) }));
    if (row) get().pushToast(active ? `${row.title} is active` : `${row.title} is inactive`);
  },
  deleteBillingRate: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().billingRates.find((item) => item.id === id);
    set((s) => ({ billingRates: s.billingRates.filter((item) => item.id !== id) }));
    if (row) get().pushToast(`${row.title} removed`);
  },

  createTaxCode: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("tax");
    const row: TaxCode = { ...input, id, title: input.title.trim() || "Untitled tax" };
    set((s) => ({ taxCodes: [...s.taxCodes, row] }));
    get().pushToast(`${row.title} saved`);
    return id;
  },
  importTaxCodes: (rows) => {
    if (!requireCap(get, "manage_invoice")) return { created: 0, updated: 0 };
    const plan = mergeImportedTaxCodes(get().taxCodes, rows);
    set((s) => {
      let taxCodes = s.taxCodes;
      for (const row of plan.update) {
        taxCodes = taxCodes.map((item) => (item.id === row.id ? { ...item, ...row.patch } : item));
      }
      const created = plan.create.map((row) => ({ ...row, id: uid("tax") }));
      return { taxCodes: [...taxCodes, ...created] };
    });
    const created = plan.create.length;
    const updated = plan.update.length;
    if (created || updated) get().pushToast(`Imported ${created + updated} tax codes from QuickBooks`);
    else get().pushToast("QuickBooks had no new tax codes", "info");
    return { created, updated };
  },
  setQuickbooksPrefs: (patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({ quickbooksPrefs: { ...s.quickbooksPrefs, ...patch } }));
  },
  importQuickBooksLedgers: (rows, codes) => {
    if (!requireCap(get, "manage_invoice")) return { ledgers: 0, taxes: 0 };
    const ledgerPlan = mergeImportedLedgers(get().invoiceLedgers, rows);
    const taxPlan = mergeImportedTaxCodes(get().taxCodes, codes);
    set((s) => {
      let invoiceLedgers = s.invoiceLedgers;
      for (const row of ledgerPlan.update) {
        invoiceLedgers = invoiceLedgers.map((item) => (item.id === row.id ? { ...item, ...row.patch } : item));
      }
      let taxCodes = s.taxCodes;
      for (const row of taxPlan.update) {
        taxCodes = taxCodes.map((item) => (item.id === row.id ? { ...item, ...row.patch } : item));
      }
      return {
        invoiceLedgers: [...invoiceLedgers, ...ledgerPlan.create.map((row) => ({ ...row, id: uid("led") }))],
        taxCodes: [...taxCodes, ...taxPlan.create.map((row) => ({ ...row, id: uid("tax") }))],
      };
    });
    const ledgers = ledgerPlan.create.length + ledgerPlan.update.length;
    const taxes = taxPlan.create.length + taxPlan.update.length;
    get().pushToast(
      ledgers || taxes ? `Imported ${ledgers} ledgers and ${taxes} tax codes from QuickBooks` : "QuickBooks had no ledgers or tax codes",
      ledgers || taxes ? "success" : "info",
    );
    return { ledgers, taxes };
  },
  importQuickBooksCatalog: (rows) => {
    if (!requireCap(get, "manage_invoice")) return { created: 0, updated: 0 };
    const plan = mergeImportedCatalog(get().catalogItems, rows);
    set((s) => {
      let catalogItems = s.catalogItems;
      for (const row of plan.update) {
        catalogItems = catalogItems.map((item) => (item.id === row.id ? { ...item, ...row.patch } : item));
      }
      return { catalogItems: [...catalogItems, ...plan.create.map((row) => ({ ...row, id: uid("cat") }))] };
    });
    const created = plan.create.length;
    const updated = plan.update.length;
    get().pushToast(
      created || updated ? `Imported ${created + updated} products and services from QuickBooks` : "QuickBooks had no products or services",
      created || updated ? "success" : "info",
    );
    return { created, updated };
  },
  importQuickBooksCompanies: (rows) => {
    if (!requireCap(get, "manage_invoice")) return { created: 0, updated: 0 };
    const plan = planCompanyImport(get().companies, rows);
    const manager = currentActor();
    set((s) => ({
      companies: [
        ...plan.create.map((row) => ({
          id: uid("c"),
          name: row.name,
          initials: initialsFromName(row.name),
          status: "Active" as const,
          companyKind: row.kind,
          accountManager: manager,
          accountManagers: [manager],
          openProjects: 0,
          openTickets: 0,
          lastActivity: formatDisplayDate(todayIso()),
          industry: "QuickBooks",
          billingTerms: "Net 30",
          portalContacts: 0,
          website: row.website || "",
          phone: row.phone || "",
          email: row.email || "",
          address: row.address || "",
          tags: ["QuickBooks"],
          notes: "",
          createdAt: todayIso(),
          quickbooksId: row.quickbooksId,
        })),
        ...s.companies.map((company) => {
          const hit = plan.update.find((row) => row.id === company.id);
          return hit ? { ...company, ...hit.patch } : company;
        }),
      ],
    }));
    const created = plan.create.length;
    const updated = plan.update.length;
    get().pushToast(
      created || updated ? `Imported ${created} companies and updated ${updated} from QuickBooks` : "QuickBooks had no companies to import",
      created || updated ? "success" : "info",
    );
    return { created, updated };
  },
  importQuickBooksInvoices: (rows, prefs) => {
    if (!requireCap(get, "manage_invoice")) return { created: 0, updated: 0 };
    const syncedAt = new Date().toISOString();
    const plan = planInvoiceImport(get().invoices, get().companies, get().contacts, rows, prefs, syncedAt);
    const manager = currentActor();
    const companyIds = new Map<string, string>();
    const freshCompanies: Company[] = [];
    for (const row of [...plan.create, ...plan.update]) {
      const party = "ensureCompany" in row ? row.ensureCompany : undefined;
      if (!party || companyIds.has(party.quickbooksId)) continue;
      const existing = get().companies.find((company) => company.name.toLowerCase() === party.name.toLowerCase());
      if (existing) {
        companyIds.set(party.quickbooksId, existing.id);
        continue;
      }
      const id = uid("c");
      companyIds.set(party.quickbooksId, id);
      freshCompanies.push({
        id,
        name: party.name,
        initials: initialsFromName(party.name),
        status: "Active",
        companyKind: "Client",
        accountManager: manager,
        accountManagers: [manager],
        openProjects: 0,
        openTickets: 0,
        lastActivity: formatDisplayDate(todayIso()),
        industry: "QuickBooks",
        billingTerms: "Net 30",
        portalContacts: 0,
        email: party.email || "",
        tags: ["QuickBooks"],
        notes: "",
        createdAt: todayIso(),
        quickbooksId: party.quickbooksId,
      });
    }
    const createdInvoices: Invoice[] = plan.create.map((row) => {
      const companyId = row.companyId || (row.ensureCompany ? companyIds.get(row.ensureCompany.quickbooksId) : "") || "";
      const lineItems = row.lines.map((line) => emptyInvoiceLine("service", { description: line.description, amount: line.amount }));
      return {
        id: uid("inv"),
        number: row.number,
        companyId,
        companyName: row.companyName,
        amount: row.total,
        terms: "Imported",
        due: row.dueDate,
        status: row.status,
        lineItems,
        title: row.title,
        owner: manager,
        billToName: row.billToName,
        billToContactId: row.billToContactId,
        currency: "USD",
        raised: row.txnDate,
        description: row.title,
        payments: row.payments.map((payment) => ({ ...payment, id: uid("pay") })),
        quickbooksId: row.quickbooksId,
        quickbooksDocNumber: row.number,
        quickbooksHref: row.href,
        quickbooksSyncedAt: syncedAt,
      };
    });
    set((s) => ({
      companies: [...freshCompanies, ...s.companies],
      invoices: [
        ...createdInvoices,
        ...s.invoices.map((invoice) => {
          const hit = plan.update.find((row) => row.id === invoice.id);
          if (!hit) return invoice;
          const companyId = hit.patch.companyId || (hit.ensureCompany ? companyIds.get(hit.ensureCompany.quickbooksId) : invoice.companyId);
          return { ...invoice, ...hit.patch, companyId: companyId || invoice.companyId };
        }),
      ],
    }));
    const created = plan.create.length;
    const updated = plan.update.length;
    get().pushToast(
      created || updated ? `Imported ${created} invoices and updated ${updated} from QuickBooks` : "QuickBooks had no invoices to import",
      created || updated ? "success" : "info",
    );
    return { created, updated };
  },
  applyAcceloBatch: (batch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set(mergeAcceloBatch({
      companies: get().companies,
      contacts: get().contacts,
      projects: get().projects,
      invoices: get().invoices,
      tickets: get().tickets,
      timeEntries: get().timeEntries,
      team: get().team,
      milestones: get().milestones,
      tasks: get().tasks,
      allocations: get().allocations,
      expenses: get().expenses,
      activities: get().activities,
      companyAssets: get().companyAssets,
    }, batch));
  },
  updateTaxCode: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      taxCodes: s.taxCodes.map((row) => (row.id === id ? { ...row, ...patch, title: (patch.title ?? row.title).trim() || row.title } : row)),
    }));
    get().pushToast("Tax code updated");
  },
  setTaxCodeActive: (id, active) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().taxCodes.find((item) => item.id === id);
    set((s) => ({ taxCodes: s.taxCodes.map((item) => (item.id === id ? { ...item, active } : item)) }));
    if (row) get().pushToast(active ? `${row.title} is active` : `${row.title} is inactive`);
  },
  deleteTaxCode: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().taxCodes.find((item) => item.id === id);
    set((s) => ({ taxCodes: s.taxCodes.filter((item) => item.id !== id) }));
    if (row) get().pushToast(`${row.title} removed`);
  },

  createPaymentMethod: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("pay");
    const row: PaymentMethod = { ...input, id, title: input.title.trim() || "Untitled payment" };
    set((s) => ({ paymentMethods: [...s.paymentMethods, row] }));
    get().pushToast(`${row.title} saved`);
    return id;
  },
  updatePaymentMethod: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      paymentMethods: s.paymentMethods.map((row) => (row.id === id ? { ...row, ...patch, title: (patch.title ?? row.title).trim() || row.title } : row)),
    }));
    get().pushToast("Payment method updated");
  },
  setPaymentMethodActive: (id, active) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().paymentMethods.find((item) => item.id === id);
    set((s) => ({ paymentMethods: s.paymentMethods.map((item) => (item.id === id ? { ...item, active } : item)) }));
    if (row) get().pushToast(active ? `${row.title} is active` : `${row.title} is inactive`);
  },
  deletePaymentMethod: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().paymentMethods.find((item) => item.id === id);
    set((s) => ({ paymentMethods: s.paymentMethods.filter((item) => item.id !== id) }));
    if (row) get().pushToast(`${row.title} removed`);
  },

  createInvoiceLedger: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("led");
    const row: InvoiceLedger = { ...input, id, title: input.title.trim() || "Untitled ledger", code: input.code.trim() };
    set((s) => ({ invoiceLedgers: [...s.invoiceLedgers, row] }));
    get().pushToast(`${row.title} saved`);
    return id;
  },
  updateInvoiceLedger: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      invoiceLedgers: s.invoiceLedgers.map((row) =>
        row.id === id
          ? { ...row, ...patch, title: (patch.title ?? row.title).trim() || row.title, code: (patch.code ?? row.code).trim() }
          : row,
      ),
    }));
    get().pushToast("Invoice ledger updated");
  },
  setInvoiceLedgerActive: (id, active) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().invoiceLedgers.find((item) => item.id === id);
    set((s) => ({ invoiceLedgers: s.invoiceLedgers.map((item) => (item.id === id ? { ...item, active } : item)) }));
    if (row) get().pushToast(active ? `${row.title} is active` : `${row.title} is inactive`);
  },
  deleteInvoiceLedger: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().invoiceLedgers.find((item) => item.id === id);
    set((s) => ({ invoiceLedgers: s.invoiceLedgers.filter((item) => item.id !== id) }));
    if (row) get().pushToast(`${row.title} removed`);
  },

  createCatalogItem: (input) => {
    if (!requireCap(get, "manage_invoice")) return "";
    const id = uid("cat");
    const row: CatalogItem = { ...input, id, title: input.title.trim() || "Untitled item", code: input.code.trim() };
    set((s) => ({ catalogItems: [...s.catalogItems, row] }));
    get().pushToast(`${row.title} saved`);
    return id;
  },
  updateCatalogItem: (id, patch) => {
    if (!requireCap(get, "manage_invoice")) return;
    set((s) => ({
      catalogItems: s.catalogItems.map((row) =>
        row.id === id
          ? { ...row, ...patch, title: (patch.title ?? row.title).trim() || row.title, code: (patch.code ?? row.code).trim() }
          : row,
      ),
    }));
    get().pushToast("Catalog item updated");
  },
  setCatalogItemActive: (id, active) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().catalogItems.find((item) => item.id === id);
    set((s) => ({ catalogItems: s.catalogItems.map((item) => (item.id === id ? { ...item, active } : item)) }));
    if (row) get().pushToast(active ? `${row.title} is active` : `${row.title} is inactive`);
  },
  deleteCatalogItem: (id) => {
    if (!requireCap(get, "manage_invoice")) return;
    const row = get().catalogItems.find((item) => item.id === id);
    set((s) => ({ catalogItems: s.catalogItems.filter((item) => item.id !== id) }));
    if (row) get().pushToast(`${row.title} removed`);
  },

  generateProjectInvoice: (projectId) => {
    if (!requireCap(get, "create_invoice")) return "";
    const project = get().projects.find((p) => p.id === projectId);
    if (!project) return "";
    const materialLines = project.materials.map((m) =>
      emptyInvoiceLine("material", {
        description: m.title,
        quantity: m.qty,
        rate: m.salePrice,
        amount: m.salePrice * m.qty,
      }),
    );
    const materials = materialLines.reduce((sum, line) => sum + line.amount, 0);
    const services = Math.max(project.budgetAmount - materials, project.loggedHours * 180);
    const serviceLine = emptyInvoiceLine("service", {
      description: `${project.name} progress billing`,
      amount: services,
    });
    return get().createInvoiceDraft(project.companyId, {
      projectId,
      title: `${project.name} progress billing`,
      description: `${project.name} progress billing`,
      templateId: "tpl-progress",
      lineItems: [serviceLine, ...materialLines],
    });
  },

  generatePeriodInvoice: (periodId) => {
    if (!requireCap(get, "create_invoice")) return "";
    const period = get().retainerPeriods.find((p) => p.id === periodId);
    const retainer = period ? get().retainers.find((r) => r.id === period.retainerId) : undefined;
    if (!period || !retainer) return "";
    const prepaid = retainer.periodBilling === "Pre-paid" && (retainer.prepaidPrice ?? 0) > 0;
    const hours = prepaid ? undefined : period.usedHours;
    const rate = prepaid ? undefined : retainer.rate && retainer.rate > 0 ? retainer.rate : DEFAULT_RETAINER_RATE;
    const amount = prepaid
      ? Math.round(retainer.prepaidPrice ?? 0)
      : Math.round((period.usedHours) * (rate ?? DEFAULT_RETAINER_RATE));
    const description = formatRetainerInvoiceLine(
      retainer.invoiceLineDescription || DEFAULT_RETAINER_INVOICE_LINE,
      period.start,
      period.end,
    );
    const serviceLine = emptyInvoiceLine("service", {
      description,
      hours,
      rate,
      amount,
    });
    const invId = get().createInvoiceDraft(retainer.companyId, {
      retainerId: retainer.id,
      title: `${retainer.name} period invoice`,
      description,
      templateId: retainer.invoiceTemplateId || "tpl-retainer",
      billToContactId: retainer.billableContactId,
      billToName: retainer.billableContactName,
      lineItems: [serviceLine],
    });
    set((s) => ({
      retainerPeriods: s.retainerPeriods.map((p) =>
        p.id === periodId ? { ...p, status: "Invoiced", invoiceId: invId } : p,
      ),
      retainers:
        period.status === "Opened"
          ? s.retainers.map((r) =>
              r.id === retainer.id ? { ...r, openPeriods: Math.max(0, r.openPeriods - 1) } : r,
            )
          : s.retainers,
    }));
    return invId;
  },

  createRetainer: (input) => {
    if (!requireCap(get, "create_retainer")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    if (!company) return "";
    const contact = input.contactId ? get().contacts.find((c) => c.id === input.contactId) : undefined;
    const billable = input.billableContactId
      ? get().contacts.find((c) => c.id === input.billableContactId)
      : contact;
    const started = input.started || todayIso();
    const autoRenew = input.autoRenew ?? true;
    const renewDaysBefore = Math.max(0, input.renewDaysBefore ?? 0);
    const nextRenew = autoRenew && renewDaysBefore > 0 ? addDays(input.expires, -renewDaysBefore) : input.expires;
    const rateMode = input.rateMode ?? "Use staff rates";
    const rate =
      rateMode === "Retainer rate" && input.rate && input.rate > 0 ? input.rate : DEFAULT_RETAINER_RATE;
    const id = uid("r");
    const retainer: Retainer = {
      id,
      companyId: company.id,
      companyName: company.name,
      name: input.name,
      type: input.type,
      manager: input.manager,
      contactId: contact?.id,
      contactName: contact?.name,
      periodLabel: `Current period to ${input.expires}`,
      usedHours: 0,
      budgetHours: input.budgetHours,
      status: input.status ?? "Active",
      autoRenew,
      started,
      nextRenew,
      rate,
      expires: input.expires,
      openPeriods: 1,
      files: [],
      notes: [],
      tags: input.tags?.filter(Boolean),
      periodDurationKind: input.periodDurationKind,
      periodLength: input.periodLength,
      periodUnit: input.periodUnit,
      periodBilling: input.periodBilling,
      prepaidPrice: input.prepaidPrice,
      periodAllowance: input.periodAllowance,
      renewDaysBefore,
      rateMode,
      applyRateToLinkedWork: Boolean(input.applyRateToLinkedWork),
      billableContactId: billable?.id,
      billableContactName: billable?.name,
      invoiceTemplateId: input.invoiceTemplateId,
      serviceItem: input.serviceItem,
      invoiceLineDescription: input.invoiceLineDescription,
      customFields: input.customFields,
      taskTemplate: input.taskTemplate,
      materialTemplate: input.materialTemplate,
    };
    const period: RetainerPeriod = {
      id: uid("rp"),
      retainerId: id,
      start: started,
      end: input.expires,
      status: "Opened",
      usedHours: 0,
      budgetHours: input.budgetHours,
    };
    set((s) => ({
      retainers: [retainer, ...s.retainers],
      retainerPeriods: [period, ...s.retainerPeriods],
    }));
    get().pushToast(`Retainer ${retainer.name} created`);
    return id;
  },

  updateRetainer: (id, patch) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if ("contactId" in patch) {
          if (patch.contactId) {
            const contact = get().contacts.find((c) => c.id === patch.contactId);
            next.contactName = contact?.name;
          } else {
            next.contactId = undefined;
            next.contactName = undefined;
          }
        }
        return next;
      }),
    }));
    get().pushToast("Retainer updated");
  },

  deleteRetainer: (id) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.filter((r) => r.id !== id),
      retainerPeriods: s.retainerPeriods.filter((p) => p.retainerId !== id),
    }));
    get().pushToast("Retainer deleted", "danger");
  },

  addRetainerPeriod: (retainerId, start, end, budgetHours) => {
    if (!requireCap(get, "manage_retainer")) return "";
    const id = uid("rp");
    set((s) => ({
      retainerPeriods: [
        { id, retainerId, start, end, status: "Opened", usedHours: 0, budgetHours },
        ...s.retainerPeriods,
      ],
      retainers: s.retainers.map((r) =>
        r.id === retainerId
          ? {
              ...r,
              openPeriods: r.openPeriods + 1,
              periodLabel: `${start} to ${end}`,
              expires: end > r.expires ? end : r.expires,
            }
          : r,
      ),
    }));
    get().pushToast("Period added");
    return id;
  },

  updateRetainerPeriod: (id, patch) => {
    if (!requireCap(get, "manage_retainer")) return;
    const prev = get().retainerPeriods.find((item) => item.id === id);
    if (!prev) return;
    set((s) => ({
      retainerPeriods: s.retainerPeriods.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      retainers:
        patch.status && patch.status !== "Opened" && prev.status === "Opened"
          ? s.retainers.map((item) =>
              item.id === prev.retainerId ? { ...item, openPeriods: Math.max(0, item.openPeriods - 1) } : item,
            )
          : s.retainers,
    }));
    get().pushToast(patch.status === "Closed" ? "Period closed" : "Period updated");
  },

  addProjectFile: (projectId, file) => {
    if (!requireCap(get, "manage_files")) return;
    const project = get().projects.find((p) => p.id === projectId);
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, files: [{ id: uid("f"), ...file }, ...p.files] } : p,
      ),
    }));
    if (project) {
      get().logActivity({
        type: "file",
        action: "uploaded a file",
        companyId: project.companyId,
        projectId,
        entityType: "file",
        entityId: file.name,
        entityLabel: file.name,
        href: `/app/projects/view/?id=${projectId}`,
      });
    }
    get().pushToast("File uploaded");
  },

  deleteProjectFile: (projectId, fileId) => {
    if (!requireCap(get, "manage_files")) return;
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, files: p.files.filter((f) => f.id !== fileId) } : p,
      ),
    }));
    get().pushToast("File removed", "danger");
  },

  moveProjectFile: (projectId, fileId, folder) => {
    if (!requireCap(get, "manage_files")) return;
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? { ...p, files: p.files.map((f) => (f.id === fileId ? { ...f, folder } : f)) }
          : p,
      ),
    }));
    get().pushToast(`Moved to ${folder}`);
  },

  addProjectNote: (projectId, note) => {
    if (!requireCap(get, "add_note")) return;
    const project = get().projects.find((p) => p.id === projectId);
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              notes: [{ id: uid("pn"), createdAt: formatDisplayDate(todayIso()), ...note }, ...p.notes],
            }
          : p,
      ),
    }));
    if (project) {
      get().logActivity({
        type: "comment",
        actor: note.author,
        action: note.body,
        companyId: project.companyId,
        projectId,
        entityType: "project",
        entityId: projectId,
        entityLabel: project.name,
        href: `/app/projects/view/?id=${projectId}`,
      });
      const tagged = mentionedPeople(note.body, get().team);
      if (tagged.length) {
        const href = `/app/projects/view/?id=${projectId}`;
        const notes = tagged.map((member) => ({
          id: uid("n"),
          title: `${note.author} tagged you`,
          body: `${note.author} mentioned @${member.name.replace(/\s+/g, "")} on ${project.name}.`,
          createdAt: displayNow(),
          read: false,
          href,
        }));
        set((s) => ({ notifications: [...notes, ...s.notifications] }));
        persistOutbox(get);
      }
    }
    get().pushToast("Note added");
  },

  addRetainerFile: (retainerId, file) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.map((r) =>
        r.id === retainerId ? { ...r, files: [{ id: uid("f"), ...file }, ...r.files] } : r,
      ),
    }));
    get().pushToast("File uploaded");
  },

  deleteRetainerFile: (retainerId, fileId) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.map((r) =>
        r.id === retainerId ? { ...r, files: r.files.filter((f) => f.id !== fileId) } : r,
      ),
    }));
    get().pushToast("File removed", "danger");
  },

  moveRetainerFile: (retainerId, fileId, folder) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.map((r) =>
        r.id === retainerId
          ? { ...r, files: r.files.map((f) => (f.id === fileId ? { ...f, folder } : f)) }
          : r,
      ),
    }));
    get().pushToast(`Moved to ${folder}`);
  },

  addRetainerNote: (retainerId, note) => {
    if (!requireCap(get, "manage_retainer")) return;
    set((s) => ({
      retainers: s.retainers.map((r) =>
        r.id === retainerId
          ? {
              ...r,
              notes: [{ id: uid("rn"), createdAt: formatDisplayDate(todayIso()), ...note }, ...r.notes],
            }
          : r,
      ),
    }));
    get().pushToast("Note added");
  },

  addMaterial: (projectId, title, salePrice) => {
    if (!requireCap(get, "edit_project")) return;
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              materials: [
                {
                  id: uid("mat"),
                  item: `MAT-${p.materials.length + 1}`,
                  title,
                  qty: 1,
                  purchasePrice: Math.round(salePrice * 0.7),
                  salePrice,
                },
                ...p.materials,
              ],
            }
          : p,
      ),
    }));
    get().pushToast("Material added");
  },

  sendInvoice: (id, opts) => {
    if (!requireCap(get, "manage_invoice")) return;
    const inv = get().invoices.find((i) => i.id === id);
    if (!inv) return;
    const company = get().companies.find((row) => row.id === inv.companyId);
    const project = inv.projectId ? get().projects.find((row) => row.id === inv.projectId) : undefined;
    const contact = inv.billToContactId ? get().contacts.find((row) => row.id === inv.billToContactId) : undefined;
    const draft = invoiceSendDraft({
      invoice: inv,
      project,
      company,
      contact,
      sender: { name: currentUser()?.name || inv.owner || "Dillon Morgan Consulting" },
    });
    const to = opts?.to || contact?.email || company?.email || "";
    set((s) => ({
      invoices: s.invoices.map((i) => (i.id === id ? { ...i, status: i.status === "Draft" ? "Sent" : i.status } : i)),
      notifications: [
        {
          id: uid("n"),
          title: "Invoice sent",
          body: `${inv.number} emailed to ${to || inv.companyName}.`,
          createdAt: displayNow(),
          read: false,
          href: `/app/billing/view/?id=${id}`,
        },
        ...s.notifications,
      ],
    }));
    if (!opts?.skipMail) {
      if (to) get().queueEmail(to, draft.subject, draft.body);
      else get().pushToast("Add a bill-to email before sending this invoice.", "danger");
    }
    get().pushToast(`${inv.number} sent`);
  },

  payInvoice: (id) => {
    if (!requireCap(get, "pay_invoice")) return;
    const inv = get().invoices.find((i) => i.id === id);
    if (!inv) return;
    if (inv.status === "Draft") {
      get().pushToast("Send the invoice before recording payment", "danger");
      return;
    }
    if (inv.status === "Paid") return;
    set((s) => ({
      invoices: s.invoices.map((i) =>
        i.id === id
          ? {
              ...i,
              status: "Paid",
              payments: i.payments?.length
                ? i.payments
                : [{ id: uid("pay"), date: todayIso(), description: "Payment", amount: i.amount }],
            }
          : i,
      ),
      notifications: [
        {
          id: uid("n"),
          title: "Payment received",
          body: `${inv.number} marked paid.`,
          createdAt: displayNow(),
          read: false,
          href: `/app/billing/view/?id=${id}`,
        },
        ...s.notifications,
      ],
    }));
    get().pushToast(`${inv.number} paid`);
  },

  requestSignoff: (projectId, milestoneName) => {
    if (!requireCap(get, "edit_project")) return;
    const project = get().projects.find((p) => p.id === projectId);
    const milestone = get().milestones.find(
      (m) => m.projectId === projectId && m.name === milestoneName && m.status !== "Approved",
    ) ?? get().milestones.find((m) => m.projectId === projectId && m.status !== "Approved");
    set((s) => ({
      milestones: milestone
        ? s.milestones.map((m) =>
            m.id === milestone.id ? { ...m, status: "Awaiting Signoff" } : m,
          )
        : s.milestones,
      notifications: [
        {
          id: uid("n"),
          title: "Signoff requested",
          body: `${milestoneName} on ${project?.name ?? "project"} awaits approval.`,
          createdAt: displayNow(),
          read: false,
          href: `/app/projects/view/?id=${projectId}`,
        },
        ...s.notifications,
      ],
      emailOutbox: [
        {
          id: uid("e"),
          to: "dana@cascadeventures.com",
          subject: `Signoff requested: ${milestoneName}`,
          body: `Please review and approve ${milestoneName} in the client portal.`,
          sentAt: displayNow(),
          status: "Sent",
        },
        ...s.emailOutbox,
      ],
    }));
    if (project) {
      get().logActivity({
        type: "approval",
        action: "requested signoff",
        companyId: project.companyId,
        projectId,
        entityType: "milestone",
        entityId: milestoneName,
        entityLabel: milestoneName,
        href: `/app/projects/view/?id=${projectId}`,
      });
    }
    get().pushToast("Signoff requested");
  },

  approveSignoff: (milestoneId) => {
    if (!requireCap(get, "approve_signoff")) return;
    const milestone = get().milestones.find((m) => m.id === milestoneId);
    const project = milestone ? get().projects.find((p) => p.id === milestone.projectId) : undefined;
    set((s) => ({
      milestones: s.milestones.map((m) =>
        m.id === milestoneId ? { ...m, status: "Approved" } : m,
      ),
    }));
    if (milestone && project) {
      get().logActivity({
        type: "approval",
        action: "approved milestone",
        companyId: project.companyId,
        projectId: project.id,
        entityType: "milestone",
        entityId: milestoneId,
        entityLabel: milestone.name,
        href: `/app/projects/view/?id=${project.id}`,
      });
    }
    get().pushToast("Signoff approved");
  },

  toggleAutomation: (id) => {
    if (!requireCap(get, "manage_automations")) return;
    set((s) => ({
      automations: s.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
  },

  runAutomation: (id) => {
    if (!requireCap(get, "manage_automations")) return;
    const rule = get().automations.find((a) => a.id === id);
    if (!rule) return;
    get().queueEmail("ops@dillonmorgan.com", `Automation ran: ${rule.name}`, rule.action);
    set((s) => ({
      notifications: [
        {
          id: uid("n"),
          title: "Automation ran",
          body: rule.name,
          createdAt: displayNow(),
          read: false,
          href: "/app/automations",
        },
        ...s.notifications,
      ],
    }));
    get().pushToast(`Ran ${rule.name}`);
  },

  addEmailDomain: (input) => {
    if (!requireAny(get, "manage_automations", "manage_users")) return undefined;
    const domain = normalizeDomain(input.domain);
    if (!domain) {
      get().pushToast("Enter a valid domain such as dillonmorgan.com.", "danger");
      return undefined;
    }
    if (get().emailDomains.some((row) => row.domain === domain)) {
      get().pushToast("That domain is already on the list.", "danger");
      return undefined;
    }
    const id = uid("ed");
    const row: EmailDomain = {
      id,
      domain,
      fromName: input.fromName.trim() || "Uhuru",
      fromEmail: `${localPart(input.fromEmail.split("@")[0] || "notifications")}@${domain}`,
      primary: get().emailDomains.length === 0,
      status: "Not checked",
      records: buildDnsRecords(domain),
    };
    set((s) => {
      const emailDomains = [...s.emailDomains, row];
      persistEmailDomains(emailDomains);
      return { emailDomains };
    });
    get().pushToast(`Added ${domain}`);
    return id;
  },

  removeEmailDomain: (id) => {
    if (!requireAny(get, "manage_automations", "manage_users")) return;
    set((s) => {
      const remaining = s.emailDomains.filter((row) => row.id !== id).map((row) => ({ ...row }));
      if (remaining.length && !remaining.some((row) => row.primary)) remaining[0] = { ...remaining[0], primary: true };
      persistEmailDomains(remaining);
      return { emailDomains: remaining };
    });
    get().pushToast("Email domain removed");
  },

  setPrimaryEmailDomain: (id) => {
    if (!requireAny(get, "manage_automations", "manage_users")) return;
    set((s) => {
      const emailDomains = s.emailDomains.map((row) => ({ ...row, primary: row.id === id }));
      persistEmailDomains(emailDomains);
      return { emailDomains };
    });
    get().pushToast("Sending domain updated");
  },

  checkEmailDomain: async (id) => {
    const current = get().emailDomains.find((row) => row.id === id);
    if (!current) return undefined;
    const records = await inspectDnsRecords(current.records);
    const status = domainStatus(records);
    const next: EmailDomain = { ...current, records, status, lastChecked: displayNow() };
    set((s) => {
      const emailDomains = s.emailDomains.map((row) => (row.id === id ? next : row));
      persistEmailDomains(emailDomains);
      return { emailDomains };
    });
    get().pushToast(
      status === "Verified" ? `${current.domain} is verified.` : `${current.domain} is ${status.toLowerCase()}.`,
      status === "Verified" ? "success" : status === "Partial" ? "info" : "danger",
    );
    return next;
  },

  queueEmail: (to, subject, body, status, extras) => {
    const id = uid("e");
    const sender = get().emailDomains.find((row) => row.primary);
    const fromName = extras?.fromName?.trim() || sender?.fromName;
    const fromEmail = extras?.fromEmail?.trim() || sender?.fromEmail;
    const draft = status === "Queued";
    set((s) => ({
      emailOutbox: [
        {
          id,
          to,
          cc: extras?.cc,
          subject,
          body,
          sentAt: displayNow(),
          status: "Queued",
          attachmentNames: extras?.attachments?.map((file) => file.name),
        },
        ...s.emailOutbox,
      ],
    }));
    persistOutbox(get);
    if (draft) {
      get().pushToast("Email drafted in the outbox");
      return id;
    }
    get().pushToast("Sending email");
    void deliverMail({
      to,
      subject,
      body,
      fromName,
      fromEmail,
      cc: extras?.cc,
      attachments: extras?.attachments,
    }).then((result) => {
      set((s) => ({
        emailOutbox: s.emailOutbox.map((row) =>
          row.id === id
            ? { ...row, status: result.delivered ? "Sent" : "Failed", error: result.error, sentAt: displayNow() }
            : row,
        ),
      }));
      persistOutbox(get);
      get().pushToast(
        result.delivered ? `Email delivered to ${to}` : result.error ?? `Could not email ${to}`,
        result.delivered ? "success" : "danger",
      );
    });
    return id;
  },

  sendFeedback: async (message, sender) => {
    const mail = feedbackMail(message, sender);
    if (!mail) {
      const error = "Write your feedback before sending.";
      get().pushToast(error, "danger");
      return { delivered: false, error };
    }
    const result = await deliverMail(mail);
    get().pushToast(
      result.delivered ? "Feedback sent. Thank you." : result.error ?? "Feedback could not be sent.",
      result.delivered ? "success" : "danger",
    );
    return result;
  },

  createObjective: (input) => {
    if (!requireCap(get, "create_objective")) return "";
    const id = uid("so");
    const objective: StrategicObjective = {
      id,
      code: `SO-${get().objectives.length + 1}`,
      name: input.name,
      owner: input.owner,
      horizon: input.horizon,
      status: "On Track",
      target: input.target,
      progress: 0,
      description: input.description,
    };
    set((s) => ({ objectives: [objective, ...s.objectives] }));
    get().pushToast("Objective added");
    return id;
  },

  updateObjective: (id, patch) => {
    if (!requireCap(get, "edit_objective")) return;
    const prev = get().objectives.find((o) => o.id === id);
    if (!prev) return;
    const progress =
      patch.progress == null ? prev.progress : Math.max(0, Math.min(100, Math.round(Number(patch.progress) || 0)));
    set((s) => ({
      objectives: s.objectives.map((o) => (o.id === id ? { ...o, ...patch, id: o.id, code: o.code, progress } : o)),
    }));
    get().pushToast("Objective updated");
  },

  createIdea: (input) => {
    if (!requireCap(get, "create_idea")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    const id = uid("idea");
    const idea: Idea = {
      id,
      name: input.name,
      companyId: company?.id,
      companyName: company?.name,
      submitter: input.submitter,
      stage: "Submitted",
      score: 50,
      strategicFit: 5,
      valueScore: 5,
      riskScore: 5,
      objectiveId: input.objectiveId,
      objectiveName: input.objectiveId ? undefined : input.objectiveName,
      requestedBudget: input.requestedBudget,
      summary: input.summary,
    };
    set((s) => ({ ideas: [idea, ...s.ideas] }));
    get().pushToast("Idea submitted");
    return id;
  },

  updateIdea: (id, patch) => {
    if (!requireCap(get, "edit_idea")) return;
    const prev = get().ideas.find((i) => i.id === id);
    if (!prev) return;
    const companyId = patch.companyId === "" ? undefined : (patch.companyId ?? prev.companyId);
    const company = companyId ? get().companies.find((c) => c.id === companyId) : undefined;
    const next: Idea = {
      ...prev,
      ...patch,
      companyId,
      companyName: companyId ? (company?.name ?? patch.companyName ?? prev.companyName) : undefined,
      stage: normalizeIdeaStage(patch.stage ?? prev.stage),
      objectiveId: patch.objectiveId === "" ? undefined : (patch.objectiveId ?? prev.objectiveId),
      objectiveName:
        patch.objectiveId && patch.objectiveId !== ""
          ? undefined
          : patch.objectiveName !== undefined
            ? patch.objectiveName || undefined
            : prev.objectiveName,
    };
    if (patch.score == null && (patch.strategicFit != null || patch.valueScore != null || patch.riskScore != null)) {
      next.score = ideaComposite(next);
    }
    set((s) => ({ ideas: s.ideas.map((i) => (i.id === id ? next : i)) }));
    get().pushToast("Idea updated");
  },

  advanceIdea: (id) => {
    if (!requireCap(get, "edit_idea")) return;
    const idea = get().ideas.find((i) => i.id === id);
    if (!idea) return;
    const current = normalizeIdeaStage(idea.stage);
    if (current === "Converted" || current === "Rejected") return;
    const order: IdeaStage[] = ["Submitted", "In Progress", "Approved"];
    const from = current === "On Hold" ? "Submitted" : current;
    const idx = Math.max(0, order.indexOf(from));
    const next = order[Math.min(idx + 1, order.length - 1)];
    if (next === current) return;
    set((s) => ({ ideas: s.ideas.map((i) => (i.id === id ? { ...i, stage: next } : i)) }));
    get().pushToast(`Idea moved to ${next}`);
  },

  convertIdea: (id) => {
    if (!requireCap(get, "convert_idea")) return;
    const idea = get().ideas.find((i) => i.id === id);
    if (!idea) return;
    if (idea.convertedProjectId) return idea.convertedProjectId;
    if (!ideaCanConvert(idea)) {
      get().pushToast("This idea cannot convert to a project");
      return;
    }
    const company = idea.companyId ? get().companies.find((c) => c.id === idea.companyId) : undefined;
    const projectId = get().createProject({
      name: idea.name,
      companyId: company?.id,
      manager: idea.submitter,
      due: todayIso(),
      budgetHours: Math.max(40, Math.round(idea.requestedBudget / 250) || 40),
      description: idea.summary,
      projectType: company ? "Client Work" : "Internal",
    });
    if (!projectId) {
      get().pushToast("Could not create a project from this idea");
      return;
    }
    set((s) => ({
      ideas: s.ideas.map((i) => (i.id === id ? { ...i, stage: "Converted", convertedProjectId: projectId } : i)),
      portfolios: s.portfolios.map((p) =>
        p.id === "pf-delivery" ? { ...p, projectIds: [...p.projectIds, projectId] } : p,
      ),
    }));
    get().pushToast("Idea converted to a project");
    return projectId;
  },

  createPortfolio: (input) => {
    if (!requireCap(get, "create_portfolio")) return "";
    const id = uid("pf");
    const portfolio: Portfolio = {
      id,
      name: input.name,
      owner: input.owner,
      theme: input.theme,
      budget: input.budget,
      projectIds: input.projectIds ?? [],
      objectiveIds: input.objectiveIds ?? [],
      description: input.description,
    };
    set((s) => ({ portfolios: [portfolio, ...s.portfolios] }));
    get().pushToast("Portfolio created");
    return id;
  },

  updatePortfolio: (id, patch) => {
    if (!requireCap(get, "edit_portfolio")) return;
    const prev = get().portfolios.find((p) => p.id === id);
    if (!prev) return;
    set((s) => ({
      portfolios: s.portfolios.map((p) => (p.id === id ? { ...p, ...patch, id: p.id } : p)),
    }));
    get().pushToast("Portfolio updated");
  },

  createRisk: (input) => {
    if (!requireCap(get, "create_risk")) return "";
    const id = uid("rk");
    const risk: RiskItem = {
      id,
      title: input.title,
      projectId: input.projectId,
      owner: input.owner,
      probability: input.probability,
      impact: input.impact,
      status: "Open",
      due: input.due,
      mitigation: input.mitigation,
    };
    set((s) => ({ risks: [risk, ...s.risks] }));
    get().pushToast("Risk logged");
    return id;
  },

  updateRiskStatus: (id, status) => {
    if (!requireCap(get, "update_risk")) return;
    set((s) => ({ risks: s.risks.map((r) => (r.id === id ? { ...r, status } : r)) }));
    get().pushToast(`Risk ${status.toLowerCase()}`);
  },

  updateIssueStatus: (id, status) => {
    if (!requireCap(get, "update_risk")) return;
    set((s) => ({ issues: s.issues.map((i) => (i.id === id ? { ...i, status } : i)) }));
    get().pushToast("Issue updated");
  },

  decideGate: (id, status) => {
    if (!requireCap(get, "decide_governance")) return;
    const gate = get().gates.find((g) => g.id === id);
    const project = gate ? get().projects.find((p) => p.id === gate.projectId) : undefined;
    set((s) => ({ gates: s.gates.map((g) => (g.id === id ? { ...g, status } : g)) }));
    if (gate && project) {
      get().addActivityNote(project.companyId, `Gate ${status.toLowerCase()}: ${gate.name}`, project.id);
    }
    get().pushToast(`Gate ${status.toLowerCase()}`);
  },

  createDependency: (input) => {
    if (!requireCap(get, "create_dependency")) return "";
    const id = uid("dep");
    set((s) => ({
      dependencies: [
        { id, ...input, status: "On Track" },
        ...s.dependencies,
      ],
    }));
    get().pushToast("Dependency recorded");
    return id;
  },

  setEnabledPacks: (packs) => {
    if (!requireAny(get, "manage_service_ops", "manage_users")) return;
    const next: PackId[] = packs.length ? packs : ["project_management"];
    set({ enabledPacks: next });
    persistCapabilityPacks(next, get().rolePacks, get().disabledModules);
    get().pushToast("Capabilities updated");
  },

  setPackEnabled: (pack, enabled) => {
    if (!requireAny(get, "manage_service_ops", "manage_users")) return;
    const hrefs = NAV_MODULES.filter((item) => item.pack === pack).map((item) => item.href);
    let packs = enabled
      ? Array.from(new Set([...get().enabledPacks, pack]))
      : get().enabledPacks.filter((id) => id !== pack);
    if (!packs.length) packs = ["project_management"];
    const disabledModules = get().disabledModules.filter((href) => !hrefs.includes(href));
    set({ enabledPacks: packs, disabledModules });
    persistCapabilityPacks(packs, get().rolePacks, disabledModules);
    get().pushToast("Capabilities updated");
  },

  setModuleEnabled: (href, enabled) => {
    if (!requireAny(get, "manage_service_ops", "manage_users")) return;
    const item = NAV_MODULES.find((row) => row.href === href);
    if (!item?.pack) return;
    const pack = item.pack;
    const hrefs = NAV_MODULES.filter((row) => row.pack === pack).map((row) => row.href);
    let packs = [...get().enabledPacks];
    let disabled = get().disabledModules.filter((row) => row !== href);
    if (!packs.includes(pack)) {
      if (!enabled) return;
      packs = [...packs, pack];
      disabled = [...disabled.filter((row) => !hrefs.includes(row)), ...hrefs.filter((row) => row !== href)];
    } else if (!enabled) {
      disabled = [...disabled, href];
    }
    if (!hrefs.some((row) => !disabled.includes(row))) {
      packs = packs.filter((id) => id !== pack);
      disabled = disabled.filter((row) => !hrefs.includes(row));
    }
    if (!packs.length) packs = ["project_management"];
    set({ enabledPacks: packs, disabledModules: disabled });
    persistCapabilityPacks(packs, get().rolePacks, disabled);
    get().pushToast("Capabilities updated");
  },

  setRolePacks: (role, packs) => {
    if (!requireCap(get, "manage_users")) return;
    set((s) => ({ rolePacks: { ...s.rolePacks, [role]: packs } }));
    persistCapabilityPacks(get().enabledPacks, get().rolePacks, get().disabledModules);
    get().pushToast("Role access updated");
  },

  setRoleCapability: (role, cap, enabled) => {
    if (!requireCap(get, "manage_users")) return;
    set({ roleGrants: withRoleGrant(get().roleGrants, role, cap, enabled) });
  },

  resetRoleGrants: (role) => {
    if (!requireCap(get, "manage_users")) return;
    const base = get().roleGrants ?? defaultRoleGrants();
    const fresh = defaultRoleGrants();
    set({ roleGrants: { ...base, [role]: fresh[role] } });
    get().pushToast("Role permissions restored");
  },

  setUserCapability: (userId, role, cap, enabled) => {
    if (!requireCap(get, "manage_users")) return;
    const base = roleGrantList(get().roleGrants, role);
    set({ userGrants: withUserGrant(get().userGrants, userId, base, cap, enabled) });
  },

  clearUserGrants: (userId) => {
    if (!requireCap(get, "manage_users")) return;
    set({ userGrants: withoutUserGrants(get().userGrants, userId) });
    get().pushToast("This person now follows the role");
  },

  createWorkOrder: (input) => {
    if (!requireCap(get, "view_service_ops")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    const id = uid("wo");
    const crew = (input.assigneeNames ?? []).map((name) => name.trim()).filter(Boolean);
    const order: WorkOrder = {
      id,
      number: nextWorkOrderNumber(get().workOrders),
      title: input.title.trim() || "Site visit",
      companyId: input.companyId,
      companyName: company?.name ?? "Company",
      assignee: crew[0] || input.assignee,
      assigneeNames: crew.length ? crew : input.assignee ? [input.assignee] : [],
      priority: input.priority ?? "Medium",
      status: "Scheduled",
      scheduled: input.scheduled ?? todayIso(),
      scheduledTime: input.scheduledTime,
      notes: input.notes ?? "",
      projectId: input.projectId,
      location: input.location,
      estimatedHours: input.estimatedHours,
      activity: input.activity,
      approver: input.approver,
      lines: [],
    };
    set((s) => ({ workOrders: [order, ...s.workOrders] }));
    persistServiceRecords(get);
    get().pushToast("Work order scheduled");
    return id;
  },

  updateWorkOrder: (id, patch) => {
    if (!requireCap(get, "view_service_ops")) return;
    set((s) => ({ workOrders: s.workOrders.map((row) => (row.id === id ? { ...row, ...patch } : row)) }));
    persistServiceRecords(get);
    get().pushToast("Work order updated");
  },

  createRecurringService: (input) => {
    if (!requireAny(get, "manage_service_ops", "view_service_ops")) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    const id = uid("rs");
    const row: RecurringService = {
      id,
      title: input.title.trim() || "Recurring visit",
      companyId: input.companyId,
      companyName: company?.name ?? "Company",
      frequency: input.frequency,
      nextOn: input.nextOn ?? todayIso(),
      assignee: input.assignee,
      paused: false,
    };
    set((s) => ({ recurringServices: [row, ...s.recurringServices] }));
    persistServiceRecords(get);
    get().pushToast("Recurring service added");
    return id;
  },

  toggleRecurringService: (id) => {
    set((s) => ({
      recurringServices: s.recurringServices.map((row) => (row.id === id ? { ...row, paused: !row.paused } : row)),
    }));
    persistServiceRecords(get);
    get().pushToast("Recurring service updated");
  },

  generateRecurringJob: (id) => {
    const service = get().recurringServices.find((row) => row.id === id);
    if (!service || service.paused) return "";
    const workId = get().createWorkOrder({
      title: service.title,
      companyId: service.companyId,
      assignee: service.assignee,
      scheduled: service.nextOn,
    });
    set((s) => ({
      recurringServices: s.recurringServices.map((row) =>
        row.id === id ? { ...row, nextOn: nextFromFrequency(row.nextOn, row.frequency) } : row,
      ),
    }));
    persistServiceRecords(get);
    return workId;
  },

  addServiceDocument: (input) => {
    if (!input.name.trim()) return "";
    const company = get().companies.find((c) => c.id === input.companyId);
    const id = uid("doc");
    set((s) => ({
      serviceDocuments: [
        {
          id,
          name: input.name.trim(),
          companyId: input.companyId,
          companyName: company?.name ?? "Company",
          kind: input.kind,
          added: todayIso(),
        },
        ...s.serviceDocuments,
      ],
    }));
    get().pushToast("Document added");
    persistServiceRecords(get);
    return id;
  },

  deleteServiceDocument: (id) => {
    set((s) => ({ serviceDocuments: s.serviceDocuments.filter((row) => row.id !== id) }));
    persistServiceRecords(get);
    get().pushToast("Document removed");
  },

  clockInField: (memberName) => {
    if (get().fieldClocks.some((row) => row.memberName === memberName && !row.stoppedAt)) return;
    set((s) => ({
      fieldClocks: [{ id: uid("clk"), memberName, startedAt: new Date().toISOString() }, ...s.fieldClocks],
    }));
    persistServiceRecords(get);
    get().pushToast("Clocked in");
  },

  clockOutField: (memberName) => {
    const open = get().fieldClocks.find((row) => row.memberName === memberName && !row.stoppedAt);
    if (!open) return;
    const stoppedAt = new Date().toISOString();
    set((s) => ({
      fieldClocks: s.fieldClocks.map((row) =>
        row.id === open.id ? { ...row, stoppedAt, hours: clockHours(row.startedAt, Date.parse(stoppedAt)) } : row,
      ),
    }));
    persistServiceRecords(get);
    get().pushToast("Clocked out");
  },

  createInstance: (input) => {
    if (!requireAny(get, "manage_users", "manage_service_ops")) return "";
    const id = uid("inst");
    set((s) => ({
      workspaceInstances: [
        { id, name: input.name.trim() || "New instance", owner: input.owner, packs: input.packs, status: input.status ?? "Trial" },
        ...s.workspaceInstances,
      ],
    }));
    persistServiceRecords(get);
    get().pushToast("Instance created");
    return id;
  },

  updateInstance: (id, patch, quiet) => {
    set((s) => ({ workspaceInstances: s.workspaceInstances.map((row) => (row.id === id ? { ...row, ...patch } : row)) }));
    persistServiceRecords(get);
    if (!quiet) get().pushToast(patch.cancelAtPeriodEnd ? "The trial will end without a charge." : "Instance updated");
  },

  saveTrial: (patch) => {
    if (!requireAny(get, "manage_users", "manage_service_ops")) return;
    set((s) => ({ promotionalTrial: { ...s.promotionalTrial, ...patch } }));
    persistServiceRecords(get);
    get().pushToast("Trial saved");
  },

  createSavedReport: (input: Omit<SavedReport, "id" | "createdAt" | "kind">) => {
    if (!requireCap(get, "view_reports")) return "";
    const id = uid("rpt");
    const report: SavedReport = { ...input, id, createdAt: new Date().toISOString(), kind: "custom" };
    set((s) => ({ savedReports: [report, ...s.savedReports] }));
    get().pushToast("Report created");
    return id;
  },

  setReportSchedule: (id: string, schedule: SavedReport["schedule"], builtin?: Omit<SavedReport, "id" | "createdAt" | "kind" | "schedule">) => {
    if (!requireCap(get, "view_reports")) return;
    set((s) => {
      const existing = s.savedReports.find((row) => row.id === id);
      if (existing) {
        return { savedReports: s.savedReports.map((row) => (row.id === id ? { ...row, schedule } : row)) };
      }
      if (!builtin) return {};
      const report: SavedReport = { ...builtin, id, schedule, createdAt: new Date().toISOString(), kind: "schedule" };
      return { savedReports: [report, ...s.savedReports] };
    });
    get().pushToast("Schedule saved");
  },

  deleteSavedReport: (id: string) => {
    if (!requireCap(get, "view_reports")) return;
    const report = get().savedReports.find((row) => row.id === id);
    if (!report || report.kind !== "custom") return;
    set((s) => ({ savedReports: s.savedReports.filter((row) => row.id !== id) }));
    get().pushToast("Report deleted");
  },

  recordReportRun: (input: { reportId: string; reportName: string; action: ReportRunAction; actor: string; rows: number }) => {
    if (!requireCap(get, "view_reports")) return;
    const run: ReportRun = { ...input, id: uid("rr"), at: new Date().toISOString() };
    set((s) => ({ reportRuns: [run, ...s.reportRuns].slice(0, 40) }));
  },

  addPersonalTodo: ({ ownerId, title, due }) => {
    const text = title.trim();
    if (!ownerId || !text || !due) return "";
    const id = uid("todo");
    const row: PersonalTodo = { id, ownerId, title: text, due, done: false, createdAt: new Date().toISOString() };
    set((s) => ({ personalTodos: [row, ...s.personalTodos] }));
    get().pushToast("To-do added");
    return id;
  },

  setPersonalTodoDone: (id, ownerId, done) => {
    if (!ownerId) return;
    const row = get().personalTodos.find((item) => item.id === id);
    if (!row || row.ownerId !== ownerId) return;
    set((s) => ({ personalTodos: s.personalTodos.map((item) => (item.id === id ? { ...item, done } : item)) }));
  },

  deletePersonalTodo: (id, ownerId) => {
    if (!ownerId) return;
    const row = get().personalTodos.find((item) => item.id === id);
    if (!row || row.ownerId !== ownerId) return;
    set((s) => ({ personalTodos: s.personalTodos.filter((item) => item.id !== id) }));
    get().pushToast("To-do removed");
  },

  startTrial: () => {
    if (!requireAny(get, "manage_users", "manage_service_ops")) return;
    const packs: PackId[] = get().enabledPacks.includes("service_operations")
      ? get().enabledPacks
      : [...get().enabledPacks, "service_operations"];
    set((s) => ({
      enabledPacks: packs,
      promotionalTrial: {
        ...s.promotionalTrial,
        active: true,
        startedOn: todayIso(),
        used: Math.min(s.promotionalTrial.slots, s.promotionalTrial.used + 1),
      },
    }));
    persistCapabilityPacks(packs, get().rolePacks, get().disabledModules);
    persistServiceRecords(get);
    get().pushToast("Service operations trial started");
  },
}));

bindRoleGrants(() => useAppStore.getState().roleGrants);
bindUserGrants(() => useAppStore.getState().userGrants);

function formatDisplayDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
