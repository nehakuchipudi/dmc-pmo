export type Role =
  | "admin"
  | "pm"
  | "staff"
  | "finance"
  | "leadership"
  | "client";

export type CompanyStatus = "Active" | "Prospect" | "Overdue Inv.";
export type CompanyKind = "Client" | "Agency" | "Consultant" | "Contractor";
export type PhaseRole = "Design" | "Bid support" | "Construction" | "Inspection" | "CM" | "Utility";
export type ProjectStatus =
  | "Draft"
  | "Planning"
  | "Active"
  | "On Hold"
  | "At Risk"
  | "Completed"
  | "Cancelled";
export interface ProjectStatusChange {
  id: string;
  from: ProjectStatus;
  to: ProjectStatus;
  actor: string;
  at: string;
  when: string;
}

export interface ProjectWorkflow {
  transitions: Record<ProjectStatus, ProjectStatus[]>;
  changerRoles: Role[];
}
export type TicketPriority = "Urgent" | "High" | "Medium" | "Low";
export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue";
export type TaskStatus = "Not Started" | "In Progress" | "Review" | "Done";
export type TaskPriority = "Critical" | "High" | "Med" | "Low";
export type MilestoneStatus = "Approved" | "Awaiting Signoff" | "In Progress" | "Not Started";
export type TimeEntryStatus = "Draft" | "Submitted" | "Approved" | "Rejected";
export type RetainerType = "Monthly T&M" | "Pre-paid" | "Fixed";
export type RetainerStatus = "Active" | "Expired" | "Cancelled";
export type PeriodStatus = "Opened" | "Closed" | "Invoiced";

export interface User {
  id: string;
  name: string;
  initials: string;
  role: Role;
  email: string;
  companyId?: string;
  avatarUrl?: string;
  entraOid?: string;
  notifyEmail?: boolean;
  signInAllowed?: boolean;
  instanceId?: string;
}

export interface PersonalTodo {
  id: string;
  ownerId: string;
  title: string;
  due: string;
  done: boolean;
  createdAt: string;
}

export type CompanyAssetKind = "License" | "Hardware" | "Subscription" | "Environment";
export type CompanyAssetStatus = "Active" | "Expiring" | "Retired";

export interface CompanyFile {
  id: string;
  folder: string;
  name: string;
  kind: "pdf" | "docx" | "pptx" | "img" | "other";
  sizeKb: number;
}

export type CompanyPrivacy = "Standard" | "Confidential";

export interface CompanyAddress {
  id: string;
  line1: string;
  city: string;
  region: string;
  postal: string;
  country: string;
}

export interface CompanyCustomField {
  id: string;
  label: string;
  value: string;
}

export interface CompanyAsset {
  id: string;
  companyId: string;
  name: string;
  kind: CompanyAssetKind;
  status: CompanyAssetStatus;
  owner: string;
  projectId?: string;
  note: string;
}

export interface Company {
  id: string;
  name: string;
  initials: string;
  status: CompanyStatus;
  companyKind?: CompanyKind;
  accountManager: string;
  openProjects: number;
  openTickets: number;
  lastActivity: string;
  industry: string;
  billingTerms: string;
  portalContacts: number;
  createdAt?: string;
  address?: string;
  addresses?: CompanyAddress[];
  website?: string;
  phone?: string;
  fax?: string;
  email?: string;
  privacy?: CompanyPrivacy;
  customFields?: CompanyCustomField[];
  tags?: string[];
  favorite?: boolean;
  primaryContactId?: string;
  accountManagers?: string[];
  teamMembers?: string[];
  notes?: string;
  files?: CompanyFile[];
  quickbooksId?: string;
}

export interface ContactNote {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface Contact {
  id: string;
  name: string;
  initials: string;
  companyId: string;
  companyName: string;
  title: string;
  email: string;
  portal: "Enabled" | "Not Invited";
  lastInteraction: string;
  phone?: string;
  mobile?: string;
  salutation?: string;
  firstName?: string;
  lastName?: string;
  category?: string;
  pronouns?: string;
  notes?: string;
  noteItems?: ContactNote[];
  projectIds?: string[];
}

export interface MaterialLine {
  id: string;
  item: string;
  title: string;
  qty: number;
  purchasePrice: number;
  salePrice: number;
}

export interface ProjectFile {
  id: string;
  folder: string;
  name: string;
  kind: "pdf" | "docx" | "pptx" | "img" | "other";
  sizeKb: number;
  linkedTaskIds?: string[];
}

export interface ProjectNote {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  visibility: "internal" | "client";
}

export interface ProjectScope {
  objectives: string;
  inScope: string[];
  outOfScope: string[];
  deliverables: string[];
  assumptions: string[];
}

export interface TaskLink {
  id: string;
  type: "file" | "url" | "image";
  label: string;
  href: string;
  fileId?: string;
}

export interface Project {
  id: string;
  number?: number;
  name: string;
  companyId: string;
  companyName: string;
  manager: string;
  progress: number;
  status: ProjectStatus;
  due: string;
  start: string;
  budgetHours: number;
  loggedHours: number;
  marginPct: number;
  portalShared: boolean;
  portalContacts: number;
  projectType: string;
  description: string;
  budgetAmount: number;
  earnedAmount?: number;
  materials: MaterialLine[];
  files: ProjectFile[];
  notes: ProjectNote[];
  scope: ProjectScope;
  rates?: ProjectRate[];
  statusHistory?: ProjectStatusChange[];
  requestId?: string;
  location?: string;
  deliveryMethod?: string;
  fundingSource?: string;
  sponsor?: string;
  contactId?: string;
  contactName?: string;
  templateId?: string;
  templateName?: string;
  customFields?: CompanyCustomField[];
  actualStart?: string;
  actualDue?: string;
  favorite?: boolean;
}

/** L1 phase or L2 workstream/group in the project WBS */
export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  due: string;
  start: string;
  status: MilestoneStatus;
  kind: "phase" | "group";
  parentId?: string;
  sortOrder?: number;
  contractorCompanyId?: string;
  contractorName?: string;
  contractNumber?: string;
  phaseRole?: PhaseRole;
  awardAmount?: number;
  assignee?: string;
}

export interface Ticket {
  id: string;
  number: number;
  subject: string;
  companyId: string;
  companyName: string;
  projectId?: string;
  priority: TicketPriority;
  assignee: string;
  slaDue: string;
  status: TicketStatus;
  submitted: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  author: string;
  body: string;
  createdAt: string;
  visibility: "client" | "internal";
}

export interface Task {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  /** Prefer L2 workstream id; may point at L1 phase when ungrouped */
  milestoneId?: string;
  assignee: string;
  assigneeInitials: string;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  due: string;
  start: string;
  dueLabel?: string;
  clientEditable: boolean;
  estimateHours: number;
  estimateMinutes?: number;
  budgetAmount?: number;
  budgetMode?: "calculated" | "fixed";
  timeMode?: "calculated" | "fixed";
  serviceItem?: string;
  rateName?: string;
  hourlyRate?: number;
  materials?: MaterialLine[];
  dependsOn?: string;
  parentTaskId?: string;
  sortOrder?: number;
  category?: string;
  notes?: string;
  links: TaskLink[];
}

export type FinancialVisibility = "hours" | "rates_and_budgets";

export interface TeamMember {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  title?: string;
  email: string;
  phone?: string;
  mobile?: string;
  initials: string;
  role: Role;
  active: boolean;
  avatarUrl?: string;
  billRate?: number;
  costRate?: number;
  managerId?: string;
  department?: string;
  skills?: string;
  timezone?: string;
  startDate?: string;
  username?: string;
  financialVisibility?: FinancialVisibility;
  notifyEmail?: boolean;
  invitedAt?: string;
  roleUpdatedAt?: string;
}

export interface ProjectRate {
  memberName: string;
  hourlyRate: number;
}

export type BillingRateKind = "Billable Rate" | "Cost Rate";

export interface BillingRate {
  id: string;
  title: string;
  rate: number;
  kind: BillingRateKind;
  active: boolean;
}

export interface TaxCode {
  id: string;
  title: string;
  rate: number;
  invoices: boolean;
  purchases: boolean;
  active: boolean;
}

export interface PaymentMethod {
  id: string;
  title: string;
  active: boolean;
}

export interface InvoiceLedger {
  id: string;
  title: string;
  code: string;
  active: boolean;
}

export interface CatalogItem {
  id: string;
  title: string;
  kind: "Service" | "Material";
  code: string;
  active: boolean;
}

export type InvoiceLineKind = "service" | "material" | "expense" | "purchase";

export type InvoiceLineItemize = "None" | "Staff" | "Task";

export interface InvoiceLineItem {
  id: string;
  kind: InvoiceLineKind;
  description: string;
  hours?: number;
  rate?: number;
  quantity?: number;
  amount: number;
  taxPct?: number;
  includeInPdf?: boolean;
  sourceId?: string;
  itemize?: InvoiceLineItemize;
  milestoneId?: string;
}

export type InvoiceTemplateKind = "time_materials" | "progress" | "retainer" | "fixed_fee" | "expense";

export interface InvoiceTemplate {
  id: string;
  name: string;
  summary: string;
  kind: InvoiceTemplateKind;
  titlePattern: string;
  terms: string;
  currency: string;
  taxPct: number;
  description: string;
  internalDescription: string;
  invoiceFor: "Work completed" | "Retainer period" | "Milestone" | "Expenses";
  defaultLines: Omit<InvoiceLineItem, "id">[];
}

export interface InvoicePayment {
  id: string;
  date: string;
  description: string;
  amount: number;
}

export interface InvoiceDeliverable {
  id: string;
  name: string;
  kind: ProjectFile["kind"];
  sizeKb: number;
  folder?: string;
  source: "project" | "upload";
  fileId?: string;
  dataUrl?: string;
}

export interface Invoice {
  id: string;
  number: string;
  companyId: string;
  companyName: string;
  amount: number;
  terms: string;
  due: string;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  projectId?: string;
  retainerId?: string;
  title?: string;
  owner?: string;
  creator?: string;
  manager?: string;
  billToContactId?: string;
  billToName?: string;
  billToLines?: string[];
  currency?: string;
  raised?: string;
  billingThrough?: string;
  poNumber?: string;
  description?: string;
  internalDescription?: string;
  templateId?: string;
  milestoneId?: string;
  invoiceFor?: InvoiceTemplate["invoiceFor"];
  taxAmount?: number;
  reference?: string;
  modifiedBy?: string;
  modifiedAt?: string;
  payments?: InvoicePayment[];
  quickbooksId?: string;
  quickbooksDocNumber?: string;
  quickbooksHref?: string;
  quickbooksSyncedAt?: string;
  quickbooksError?: string;
  deliverableDocs?: InvoiceDeliverable[];
  attachDeliverables?: boolean;
}

export type TimesheetWorkKind = "project" | "phase" | "task" | "subtask";

export interface TimeEntry {
  id: string;
  userName: string;
  projectId: string;
  projectName: string;
  milestoneId?: string;
  milestoneName?: string;
  taskId?: string;
  taskName?: string;
  workKind?: TimesheetWorkKind;
  date: string;
  start?: string;
  hours: number;
  billable: boolean;
  note: string;
  status: TimeEntryStatus;
}

export interface TimeTimer {
  id: string;
  projectId: string;
  projectName: string;
  milestoneId?: string;
  milestoneName?: string;
  taskId?: string;
  taskName?: string;
  workKind: TimesheetWorkKind;
  label: string;
  startedAt: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

export type ActivityType =
  | "comment"
  | "status"
  | "task"
  | "time"
  | "approval"
  | "file"
  | "budget"
  | "milestone"
  | "project";

export interface ActivityItem {
  id: string;
  companyId?: string;
  projectId?: string;
  when: string;
  text: string;
  type?: ActivityType;
  actor?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  entityLabel?: string;
  href?: string;
  at?: string;
}

export interface RetainerPeriod {
  id: string;
  retainerId: string;
  start: string;
  end: string;
  status: PeriodStatus;
  usedHours: number;
  budgetHours: number;
  invoiceId?: string;
}

export interface Retainer {
  id: string;
  companyId: string;
  companyName: string;
  name: string;
  type: RetainerType;
  manager: string;
  contactId?: string;
  contactName?: string;
  periodLabel: string;
  usedHours: number;
  budgetHours: number;
  status: RetainerStatus;
  autoRenew: boolean;
  started?: string;
  nextRenew?: string;
  rate?: number;
  expires: string;
  openPeriods: number;
  files: ProjectFile[];
  notes: ProjectNote[];
  tags?: string[];
  periodDurationKind?: "Fixed" | "Rolling";
  periodLength?: number;
  periodUnit?: "Day" | "Week" | "Month" | "Year";
  periodBilling?: "Pre-paid" | "In arrears" | "Time and materials";
  prepaidPrice?: number;
  periodAllowance?: "Unlimited hours" | "Fixed hours";
  renewDaysBefore?: number;
  rateMode?: "Use staff rates" | "Retainer rate";
  applyRateToLinkedWork?: boolean;
  billableContactId?: string;
  billableContactName?: string;
  invoiceTemplateId?: string;
  serviceItem?: string;
  invoiceLineDescription?: string;
  customFields?: CompanyCustomField[];
  taskTemplate?: string;
  materialTemplate?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  enabled: boolean;
}

export interface EmailOutboxItem {
  id: string;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  sentAt: string;
  status: "Queued" | "Sent" | "Failed";
  error?: string;
  attachmentNames?: string[];
}

export type DnsRecordKind = "spf" | "dkim" | "dmarc";
export type DnsRecordType = "TXT" | "CNAME";
export type EmailDomainStatus = "Not checked" | "Missing" | "Partial" | "Verified";

export interface DnsRecord {
  kind: DnsRecordKind;
  type: DnsRecordType;
  host: string;
  name: string;
  value: string;
  purpose: string;
  found?: boolean;
  foundValue?: string;
}

export interface EmailDomain {
  id: string;
  domain: string;
  fromName: string;
  fromEmail: string;
  primary: boolean;
  status: EmailDomainStatus;
  records: DnsRecord[];
  lastChecked?: string;
}

export type ExpenseType = "Travel" | "Mileage" | "Meals" | "Lodging" | "Materials" | "Other";

export interface Expense {
  id: string;
  vendor: string;
  projectId: string;
  projectName: string;
  amount: number;
  status: "Pending" | "Approved" | "Rejected";
  date: string;
  note: string;
  userName?: string;
  title?: string;
  type?: ExpenseType;
  companyId?: string;
  companyName?: string;
  retainerId?: string;
  belongLabel?: string;
  owner?: string;
  attachmentName?: string;
  miles?: number;
  mileRate?: number;
}

export interface Purchase {
  id: string;
  title: string;
  vendor: string;
  amount: number;
  date: string;
  status: "Open" | "Received" | "Billed";
  owner: string;
  note?: string;
  companyId?: string;
  companyName?: string;
  projectId?: string;
  projectName?: string;
}

export interface BillMaterial {
  id: string;
  title: string;
  qty: number;
  purchasePrice: number;
  salePrice: number;
  date: string;
  sku?: string;
  companyId?: string;
  companyName?: string;
  projectId?: string;
  projectName?: string;
}

export interface Opportunity {
  id: string;
  name: string;
  companyId: string;
  companyName: string;
  stage: "Qualify" | "Propose" | "Negotiate" | "Won" | "Lost";
  amount: number;
  close: string;
}

export type ObjectiveStatus = "On Track" | "At Risk" | "Lagging" | "Achieved";
export interface StrategicObjective {
  id: string;
  code: string;
  name: string;
  owner: string;
  horizon: string;
  status: ObjectiveStatus;
  target: string;
  progress: number;
  description: string;
}

export type IdeaStage = "Submitted" | "In Progress" | "Approved" | "On Hold" | "Rejected" | "Converted";
export interface Idea {
  id: string;
  name: string;
  companyId?: string;
  companyName?: string;
  submitter: string;
  stage: IdeaStage;
  score: number;
  strategicFit: number;
  valueScore: number;
  riskScore: number;
  objectiveId?: string;
  objectiveName?: string;
  requestedBudget: number;
  summary: string;
  convertedProjectId?: string;
}

export type PortfolioHealth = "Healthy" | "Watch" | "Critical";
export type ProjectHealth = PortfolioHealth;
export interface Portfolio {
  id: string;
  name: string;
  owner: string;
  theme: string;
  budget: number;
  projectIds: string[];
  objectiveIds: string[];
  description: string;
}

export type RiskLevel = "Low" | "Medium" | "High" | "Critical";
export type RiskStatus = "Open" | "Mitigating" | "Closed";
export interface RiskItem {
  id: string;
  title: string;
  projectId?: string;
  owner: string;
  probability: RiskLevel;
  impact: RiskLevel;
  status: RiskStatus;
  due: string;
  mitigation: string;
}

export interface IssueItem {
  id: string;
  title: string;
  projectId: string;
  owner: string;
  severity: RiskLevel;
  status: "Open" | "In Progress" | "Resolved";
  raised: string;
}

export interface CrossDependency {
  id: string;
  predecessorProjectId: string;
  successorProjectId: string;
  type: "Finish to Start" | "Shared Resource" | "Data";
  status: "On Track" | "Blocked" | "At Risk";
  note: string;
}

export interface Benefit {
  id: string;
  name: string;
  objectiveId: string;
  projectId?: string;
  metric: string;
  baseline: string;
  target: string;
  current: string;
  progress: number;
  owner: string;
}

export type GateStatus = "Upcoming" | "In Review" | "Approved" | "Rejected";
export interface GovernanceGate {
  id: string;
  name: string;
  projectId: string;
  stage: string;
  owner: string;
  due: string;
  status: GateStatus;
  criteria: string;
}

export type ReportCategory = "Portfolio" | "Project" | "Financial" | "Resource" | "Custom";
export type ReportSchedule = "None" | "Daily" | "Weekly" | "Monthly";
export type ReportSource = "projects" | "milestones" | "time" | "invoices" | "risks" | "tickets" | "resources";
export type ReportRunAction = "generated" | "downloaded" | "created" | "scheduled";

export interface SavedReport {
  id: string;
  name: string;
  category: ReportCategory;
  schedule: ReportSchedule;
  source: ReportSource;
  createdAt: string;
  kind: "custom" | "schedule";
}

export interface ReportRun {
  id: string;
  reportId: string;
  reportName: string;
  action: ReportRunAction;
  at: string;
  actor: string;
  rows: number;
}

export interface ResourceAllocation {
  id: string;
  memberId: string;
  memberName: string;
  projectId: string;
  projectName: string;
  allocationPct: number;
  hoursPerWeek: number;
  start: string;
  end: string;
  projectRole?: string;
  responsibility?: string;
}
