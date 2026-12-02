const crypto = require("crypto");

const COOKIE = "dmc_accelo";
const DEPLOYMENT = (process.env.ACCELO_DEPLOYMENT || "dillon-morgan-consulting").trim();
const CLIENT_ID = (process.env.ACCELO_CLIENT_ID || "6e410b11e1@dillon-morgan-consulting.accelo.com").trim();
const PAGE_SIZE = 100;

function apiBase() {
  return `https://${DEPLOYMENT}.api.accelo.com/api/v0`;
}

function tokenUrl() {
  return `https://${DEPLOYMENT}.api.accelo.com/oauth2/v0/token`;
}

function origin(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "uhuruppm.com").split(",")[0].trim();
  return `${proto}://${host}`;
}

function json(res, status, body) {
  res.setHeader("Content-Type", "application/json");
  return res.status(status).json(body);
}

function queryValue(req, key) {
  if (req.query && req.query[key] != null) return String(req.query[key]);
  try {
    return new URL(req.url || "/", "https://uhuruppm.com").searchParams.get(key) || "";
  } catch {
    return "";
  }
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body || "{}");
    } catch {
      return {};
    }
  }
  return {};
}

function keyBuf() {
  return crypto.scryptSync(CLIENT_ID, "dmc-accelo", 32);
}

function seal(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBuf(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}

function open(token) {
  try {
    const buf = Buffer.from(String(token || ""), "base64url");
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const enc = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyBuf(), iv);
    decipher.setAuthTag(tag);
    const jsonText = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    return JSON.parse(jsonText);
  } catch {
    return null;
  }
}

function readCookies(req) {
  const header = String(req.headers.cookie || "");
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    }
  }
  return out;
}

function cookieHeader(req, value, maxAge) {
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const parts = [`${COOKIE}=${encodeURIComponent(value)}`, "Path=/api/accelo", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAge}`];
  if (proto === "https") parts.push("Secure");
  return parts.join("; ");
}

function setSessionCookie(req, res, session) {
  res.setHeader("Set-Cookie", cookieHeader(req, seal(session), 60 * 60 * 8));
}

function readSession(req) {
  return open(readCookies(req)[COOKIE]);
}

function acceloError(payload) {
  return payload?.error_description || payload?.error || payload?.meta?.message || "Accelo refused the request.";
}

function rowsOf(payload, resource) {
  const response = payload?.response;
  if (Array.isArray(response)) return response;
  if (response && Array.isArray(response[resource])) return response[resource];
  if (Array.isArray(payload?.[resource])) return payload[resource];
  return [];
}

function acceloDate(value) {
  if (value == null || value === "" || value === "0" || value === 0) return "";
  const n = Number(value);
  if (Number.isFinite(n) && n > 1000000000) return new Date(n * 1000).toISOString().slice(0, 10);
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function personName(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return [value.firstname, value.surname].filter(Boolean).join(" ").trim() || value.name || value.email || "";
}

function linked(row, key) {
  const value = row?.[key];
  return value && typeof value === "object" ? value : null;
}

function idOf(value) {
  if (value == null || value === "" || value === 0 || value === "0") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") return idOf(value.id);
  return "";
}

function scheduleDates(row, scheduleKey) {
  const schedule = linked(row, scheduleKey) || {};
  return {
    start: acceloDate(
      row?.date_started ||
        schedule.date_planned_start ||
        schedule.date_user_estimated_start ||
        schedule.date_targeted_start ||
        schedule.date_fixed_start ||
        row?.date_commenced,
    ),
    due: acceloDate(
      row?.date_due ||
        schedule.date_planned_due ||
        schedule.date_user_estimated_due ||
        schedule.date_targeted_due ||
        schedule.date_fixed_due,
    ),
  };
}

function textOf(value) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (typeof value === "object") return textOf(value.name || value.title || value.value);
  return "";
}

function isPlaceholderCompanyName(name) {
  return /^(accelo( company)?|untitled company)$/i.test(String(name || "").trim());
}

function usableCompanyName(...values) {
  for (const value of values) {
    const text = textOf(value);
    if (!text || text.includes("/") || isPlaceholderCompanyName(text)) continue;
    return text;
  }
  return "";
}

function breadcrumbTitle(row, table) {
  const crumbs = Array.isArray(row?.breadcrumbs) ? row.breadcrumbs : [];
  const hit = crumbs.find((crumb) => String(crumb?.table || crumb?.type || "").toLowerCase().includes(table));
  return textOf(hit?.title) || textOf(hit?.name);
}

function against(row) {
  const nested = linked(row, "against");
  const rawName = typeof row?.against === "string" ? row.against : nested?.name || nested?.title || "";
  return {
    type: String(row?.against_type || nested?.type || "").toLowerCase(),
    id: String(row?.against_id || nested?.id || ""),
    name: rawName.includes("/") ? "" : rawName,
  };
}

function budgetOf(row) {
  const budget = linked(row, "job_object_budget") || linked(row, "milestone_object_budget") || linked(row, "task_object_budget") || {};
  const material = money(budget.material_price_subtotal);
  const expense = money(budget.expense_price_subtotal || budget.expense_price);
  const earned = money(budget.charged_subtotal);
  const estimated = money(budget.service_price_subtotal_estimate) + material + expense;
  const priced = money(budget.service_price_subtotal) + material + expense;
  const budgetAmount = Math.round(Math.max(estimated, priced) * 100) / 100;
  const estimateSeconds = Number(budget.service_time_subtotal_estimate || budget.budgeted) || 0;
  const loggedSeconds = Number(budget.logged_subtotal || budget.logged) || 0;
  return {
    budgetAmount,
    earnedAmount: earned,
    budgetHours: Math.round((estimateSeconds / 3600) * 100) / 100,
    loggedHours: Math.round((loggedSeconds / 3600) * 100) / 100,
    progress: budgetAmount > 0 ? Math.min(100, Math.round((earned / budgetAmount) * 100)) : 0,
  };
}

function companyStatus(row) {
  const text = String(row?.standing || "").toLowerCase();
  if (text.includes("prospect") || text.includes("interest")) return "Prospect";
  return "Active";
}

function projectStatus(row) {
  const text = `${row?.status?.title || ""} ${row?.status?.standing || ""} ${typeof row?.status === "string" ? row.status : ""} ${row?.standing || ""}`.toLowerCase();
  if (text.includes("complete")) return "Completed";
  if (text.includes("cancel") || text.includes("inactive")) return "Cancelled";
  if (text.includes("hold") || text.includes("pause")) return "On Hold";
  if (text.includes("plan") || text.includes("pending")) return "Planning";
  if (text.includes("draft")) return "Draft";
  return "Active";
}

function invoiceStatus(row) {
  const standing = String(row?.standing || (typeof row?.status === "string" ? row.status : row?.status?.title) || "").toLowerCase();
  const amount = money(row?.amount ?? row?.total ?? row?.total_amount);
  const outstanding = money(row?.outstanding ?? row?.balance ?? amount);
  const due = acceloDate(row?.date_due || row?.due_date || row?.due);
  const today = new Date().toISOString().slice(0, 10);
  if (standing.includes("draft")) return "Draft";
  if (standing.includes("paid") || (amount > 0 && outstanding <= 0)) return "Paid";
  if (standing.includes("overdue") || (due && due < today && outstanding > 0)) return "Overdue";
  return "Sent";
}

function hoursFromActivity(row) {
  const seconds = (Number(row?.billable) || 0) + (Number(row?.nonbillable) || 0);
  return Math.round((seconds / 3600) * 100) / 100;
}

function addressText(value) {
  const address = value && typeof value === "object" ? value : null;
  if (!address) return "";
  if (address.full) return String(address.full);
  const state = address.state?.title || (typeof address.state === "string" ? address.state : "");
  const country = address.country?.title || (typeof address.country === "string" ? address.country : "");
  return [address.street1, address.street2, address.city, state, address.zipcode || address.postcode, country].filter(Boolean).join(", ");
}

function addressParts(value, id) {
  const address = value && typeof value === "object" ? value : null;
  if (!address) return null;
  const state = address.state?.title || (typeof address.state === "string" ? address.state : "");
  const country = address.country?.title || (typeof address.country === "string" ? address.country : "");
  const line1 = [address.street1, address.street2].filter(Boolean).join(", ");
  if (!line1 && !address.city && !address.full) return null;
  return {
    id: `accelo-addr-${address.id || id}`,
    line1: line1 || String(address.full || ""),
    city: String(address.city || ""),
    region: String(state || ""),
    postal: String(address.zipcode || address.postcode || ""),
    country: String(country || ""),
  };
}

function companyNamesMissing(rows) {
  if (!Array.isArray(rows) || !rows.length) return false;
  return rows.every((row) => !usableCompanyName(row?.name, row?.title, row?.trading_name, row?.legal_name));
}

function mapCompany(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const postal = linked(row, "postal_address") || linked(row, "physical_address");
  const manager = linked(row, "manager");
  const statusTitle = String(linked(row, "status")?.title || "").trim();
  return {
    id: `accelo-co-${id}`,
    name: usableCompanyName(row?.name, row?.title, row?.trading_name, row?.legal_name) || "Untitled company",
    website: String(row.website || ""),
    phone: String(row.phone || ""),
    fax: String(row.fax || ""),
    notes: String(row.comments || row.notes || ""),
    status: companyStatus(row),
    statusTitle,
    address: addressText(postal),
    addressParts: addressParts(postal, id),
    accountManager: personName(manager),
    createdAt: acceloDate(row.date_created),
    customId: String(row.custom_id || ""),
  };
}

function mapStaff(row) {
  const id = String(row?.id || "");
  const name = personName(row);
  if (!id || !name) return null;
  return {
    id: `accelo-staff-${id}`,
    name,
    firstName: String(row.firstname || "").trim(),
    lastName: String(row.surname || "").trim(),
    email: String(row.email || ""),
    phone: String(row.phone || ""),
    mobile: String(row.mobile || ""),
    title: String(row.position || row.title || ""),
    timezone: String(row.timezone || ""),
    active: String(row.standing || "active").toLowerCase() !== "inactive",
  };
}

function mapContact(row) {
  const id = String(row?.id || "");
  const name = personName(row);
  if (!id || !name) return null;
  const companyRaw = row.company && typeof row.company === "object" ? row.company.id : row.company;
  const middle = String(row.middlename || "").trim();
  return {
    id: `accelo-ct-${id}`,
    name: middle ? `${String(row.firstname || "").trim()} ${middle} ${String(row.surname || "").trim()}`.replace(/\s+/g, " ") : name,
    firstName: String(row.firstname || "").trim(),
    lastName: String(row.surname || "").trim(),
    salutation: String(row.title || "").trim(),
    email: String(row.email || ""),
    phone: String(row.phone || ""),
    mobile: String(row.mobile || ""),
    notes: String(row.comments || ""),
    defaultAffiliationId: row.default_affiliation ? `accelo-af-${row.default_affiliation}` : "",
    companyId: companyRaw ? `accelo-co-${companyRaw}` : "",
  };
}

function mapAffiliation(row) {
  const contactRaw = row?.contact && typeof row.contact === "object" ? row.contact.id : row?.contact;
  const companyRaw = row?.company && typeof row.company === "object" ? row.company.id : row?.company;
  if (!contactRaw || !companyRaw) return null;
  const postal = linked(row, "postal_address") || linked(row, "physical_address");
  return {
    id: `accelo-af-${row.id || `${contactRaw}-${companyRaw}`}`,
    contactId: `accelo-ct-${contactRaw}`,
    companyId: `accelo-co-${companyRaw}`,
    email: String(row.email || ""),
    phone: String(row.phone || ""),
    mobile: String(row.mobile || ""),
    title: String(row.position || ""),
    address: addressText(postal),
    portal: String(row.portal_access) === "1" || row.portal_access === 1 ? "Enabled" : "Not Invited",
  };
}

function contactOf(row) {
  const affiliation = linked(row, "affiliation");
  const contact = linked(affiliation, "contact") || linked(row, "contact");
  const raw = contact?.id || (typeof row.contact === "string" || typeof row.contact === "number" ? row.contact : "");
  return {
    id: raw ? `accelo-ct-${raw}` : "",
    name: personName(contact),
    title: String(affiliation?.position || contact?.position || "").trim(),
  };
}

function mapJob(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  const company = linked(row, "company");
  const affiliationCompany = linked(linked(row, "affiliation"), "company");
  const companyRaw = company?.id || affiliationCompany?.id || (link.type.includes("company") ? link.id : "") || (typeof row.company === "string" || typeof row.company === "number" ? row.company : "");
  const companyName = usableCompanyName(company?.name, company?.title, affiliationCompany?.name, affiliationCompany?.title, breadcrumbTitle(row, "company"), link.name);
  const typeObject = linked(row, "job_type") || linked(row, "type");
  const manager = linked(row, "manager");
  const contact = contactOf(row);
  const number = Number(id);
  return {
    id: `accelo-job-${id}`,
    number: Number.isFinite(number) ? number : undefined,
    name: String(row.title || row.name || "Untitled project").trim(),
    companyId: companyRaw ? `accelo-co-${companyRaw}` : "",
    companyName,
    manager: personName(manager) || personName(row.manager_name) || "",
    managerId: manager?.id ? `accelo-staff-${manager.id}` : "",
    contactId: contact.id,
    contactName: contact.name,
    contactTitle: contact.title,
    projectType: String(typeObject?.title || "").trim(),
    status: projectStatus(row),
    ...scheduleDates(row, "job_object_schedule"),
    description: String(row.comments || row.description || ""),
    ...budgetOf(row),
  };
}

function billToName(row) {
  const affiliation = linked(row, "affiliation");
  const contact = linked(affiliation, "contact") || linked(row, "contact");
  const company = linked(affiliation, "company");
  const person = personName(contact);
  const org = usableCompanyName(company?.name, company?.title);
  return [org, person].filter(Boolean).join(" - ");
}

function mapInvoice(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  const isJob = link.type.includes("job");
  const isCompany = link.type.includes("company") || (!link.type && Boolean(link.id));
  const org = linked(linked(row, "affiliation"), "company");
  const orgId = idOf(org?.id);
  const pretax = money(row.amount ?? row.total ?? row.total_amount);
  const tax = money(row.tax);
  const amount = Math.round((pretax + tax) * 100) / 100;
  const outstanding = money(row.outstanding ?? row.balance ?? amount);
  const contact = contactOf(row);
  return {
    id: `accelo-inv-${id}`,
    number: String(row.invoice_number || row.number || id),
    title: String(row.subject || row.title || `Invoice ${row.invoice_number || id}`),
    companyId: (isCompany && link.id ? `accelo-co-${link.id}` : "") || (orgId ? `accelo-co-${orgId}` : ""),
    companyName: usableCompanyName(isCompany ? link.name : "", org?.name, org?.title),
    projectId: isJob && link.id ? `accelo-job-${link.id}` : "",
    projectName: isJob ? link.name : "",
    amount,
    tax,
    outstanding,
    raised: acceloDate(row.date_raised || row.raised || row.date_created),
    due: acceloDate(row.date_due || row.due_date || row.due),
    status: invoiceStatus({ ...row, amount, outstanding }),
    owner: personName(linked(row, "owner")) || personName(linked(row, "created_by")),
    modifiedBy: personName(linked(row, "modified_by")),
    modifiedAt: acceloDate(row.date_modified),
    billToContactId: contact.id,
    billToName: billToName(row),
    notes: String(row.notes || ""),
  };
}

function mapInvoiceLine(row) {
  const id = String(row?.id || "");
  const invoiceRaw = row?.invoice_id || linked(row, "invoice")?.id;
  if (!id || !invoiceRaw) return null;
  const quantity = Number(row.quantity);
  const rate = money(row.rate);
  const tax = money(row.tax);
  const gross = money(row.total);
  const net = Number.isFinite(quantity) && rate ? Math.round(quantity * rate * 100) / 100 : Math.max(0, Math.round((gross - tax) * 100) / 100);
  const kindText = String(row.type || "service").toLowerCase();
  const kind = kindText.includes("material") ? "material" : kindText.includes("expense") ? "expense" : "service";
  return {
    id: `accelo-line-${id}`,
    invoiceId: `accelo-inv-${invoiceRaw}`,
    description: String(row.description || "Invoice line").trim(),
    quantity: Number.isFinite(quantity) ? quantity : 1,
    rate,
    amount: net || gross,
    tax,
    kind,
    ordering: Number(row.ordering) || 0,
  };
}

function milestoneStatus(row) {
  const text = `${row?.standing || ""} ${row?.status?.title || ""}`.toLowerCase();
  if (text.includes("complete")) return "Approved";
  if (text.includes("sign")) return "Awaiting Signoff";
  if (text.includes("active") || text.includes("start") || text.includes("progress")) return "In Progress";
  return "Not Started";
}

function mapMilestone(row) {
  const id = String(row?.id || "");
  const jobRaw = idOf(linked(row, "job")) || idOf(row.job);
  if (!id || !jobRaw) return null;
  const parentRaw = idOf(row.parent);
  const parent = parentRaw ? `accelo-ms-${parentRaw}` : "";
  const budget = budgetOf(row);
  const manager = linked(row, "manager");
  const dates = scheduleDates(row, "milestone_object_schedule");
  return {
    id: `accelo-ms-${id}`,
    projectId: `accelo-job-${jobRaw}`,
    name: String(row.title || "Milestone").trim(),
    description: String(row.description || ""),
    start: dates.start,
    due: dates.due,
    status: milestoneStatus(row),
    kind: parent ? "group" : "phase",
    parentId: parent,
    sortOrder: Number(row.ordering) || 0,
    assignee: personName(manager),
    assigneeId: manager?.id ? `accelo-staff-${manager.id}` : "",
    awardAmount: budget.budgetAmount,
  };
}

function taskStatus(row) {
  const text = `${row?.standing || ""} ${row?.task_status?.title || row?.status?.title || ""}`.toLowerCase();
  if (text.includes("complete") || text.includes("done")) return "Done";
  if (text.includes("review")) return "Review";
  if (text.includes("start") || text.includes("active") || text.includes("progress")) return "In Progress";
  return "Not Started";
}

function taskPriority(row) {
  const priority = linked(row, "task_priority");
  const text = `${priority?.title || ""} ${priority?.icon || ""}`.toLowerCase();
  const level = Number(priority?.level);
  if (text.includes("critical") || level === 1) return "Critical";
  if (text.includes("high") || level === 2) return "High";
  if (text.includes("low") || text.includes("none") || level >= 4) return "Low";
  return "Med";
}

function mapTask(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  const job = linked(row, "task_job") || linked(row, "job");
  const milestone = linked(row, "milestone");
  const milestoneRaw = idOf(milestone) || (link.type.includes("milestone") ? link.id : "") || idOf(row.milestone);
  const jobRaw = idOf(job) || (link.type.includes("job") ? link.id : "") || idOf(milestone?.job);
  const assignee = linked(row, "assignee") || linked(row, "manager");
  const budgeted = Number(row.budgeted) || 0;
  const dates = scheduleDates(row, "task_object_schedule");
  return {
    id: `accelo-task-${id}`,
    name: String(row.title || "Task").trim(),
    description: String(row.description || ""),
    projectId: jobRaw ? `accelo-job-${jobRaw}` : "",
    milestoneId: milestoneRaw ? `accelo-ms-${milestoneRaw}` : "",
    assignee: personName(assignee),
    assigneeId: assignee?.id ? `accelo-staff-${assignee.id}` : "",
    status: taskStatus(row),
    priority: taskPriority(row),
    start: dates.start,
    due: dates.due,
    estimateHours: Math.round((budgeted / 3600) * 100) / 100,
    loggedHours: Math.round(((Number(row.logged) || 0) / 3600) * 100) / 100,
    hourlyRate: money(row.rate_charged),
    sortOrder: Number(row.ordering) || 0,
    progress: taskStatus(row) === "Done" ? 100 : 0,
  };
}

function mapContributor(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  if (!link.type.includes("job") || !link.id) return null;
  const objectType = String(row.object_type || "").toLowerCase();
  const objectId = String(row.object_id || "");
  if (!objectId) return null;
  const typeObject = linked(row, "contributor_type");
  return {
    id: `accelo-contrib-${id}`,
    projectId: `accelo-job-${link.id}`,
    memberId: objectType.includes("staff") ? `accelo-staff-${objectId}` : "",
    contactId: objectType.includes("affiliation") || objectType.includes("contact") ? `accelo-ct-${objectId}` : "",
    role: String(typeObject?.title || row.description || "Specialist").trim(),
    description: String(row.description || ""),
  };
}

function mapExpense(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  if (!link.type.includes("job") || !link.id) return null;
  const quantity = Number(row.quantity) || 1;
  const price = money(row.price);
  const cost = money(row.unit_cost);
  const each = price || cost;
  const standing = String(row.standing || "").toLowerCase();
  let status = "Pending";
  if (standing.includes("declin") || standing.includes("reject")) status = "Rejected";
  else if (standing.includes("approv") || standing.includes("invoic")) status = "Approved";
  const typeObject = linked(row, "expense_type") || linked(row, "type");
  return {
    id: `accelo-exp-${id}`,
    projectId: `accelo-job-${link.id}`,
    title: String(row.title || "Expense").trim(),
    vendor: String(typeObject?.title || row.title || "Expense").trim(),
    amount: Math.round(each * quantity * 100) / 100,
    date: acceloDate(row.date_incurred),
    status,
    note: String(row.title || ""),
    owner: personName(linked(row, "submitter")),
    billable: String(row.billable || "").toLowerCase() !== "no",
  };
}

function fileKind(mime, name) {
  const text = `${mime || ""} ${name || ""}`.toLowerCase();
  if (text.includes("pdf")) return "pdf";
  if (text.includes("png") || text.includes("jpeg") || text.includes("jpg") || text.includes("gif") || text.includes("webp") || text.includes("image")) return "img";
  if (text.includes("ppt")) return "pptx";
  if (text.includes("doc") || text.includes("word")) return "docx";
  return "other";
}

function mapResource(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const collection = linked(row, "collection");
  const type = String(collection?.against_type || "").toLowerCase();
  const againstId = String(collection?.against_id || "");
  const name = String(row.title || row.filename || "Attachment").trim();
  const bytes = Number(row.filesize) || 0;
  return {
    id: `accelo-file-${id}`,
    name,
    kind: fileKind(row.mimetype, name),
    sizeKb: bytes ? Math.max(1, Math.round(bytes / 1024)) : 0,
    folder: String(collection?.title || "Accelo").trim(),
    created: acceloDate(row.date_created),
    projectId: type.includes("job") && againstId ? `accelo-job-${againstId}` : "",
    companyId: type.includes("company") && againstId ? `accelo-co-${againstId}` : "",
    invoiceId: type.includes("invoice") && againstId ? `accelo-inv-${againstId}` : "",
    milestoneId: type.includes("milestone") && againstId ? `accelo-ms-${againstId}` : "",
  };
}

function assetKind(title) {
  const text = String(title || "").toLowerCase();
  if (text.includes("licen") || text.includes("software")) return "License";
  if (text.includes("subscr")) return "Subscription";
  if (text.includes("env") || text.includes("host") || text.includes("server")) return "Environment";
  return "Hardware";
}

function mapAsset(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  if (!link.type.includes("company") || !link.id) return null;
  const typeObject = linked(row, "asset_type");
  const manager = linked(row, "manager");
  const assetLink = linked(row, "latest_asset_link");
  const linkedType = String(assetLink?.linked_object_type || "").toLowerCase();
  const standing = String(row.standing || "").toLowerCase();
  return {
    id: `accelo-asset-${id}`,
    companyId: `accelo-co-${link.id}`,
    name: String(row.title || "Asset").trim(),
    kind: assetKind(typeObject?.title || row.title),
    status: standing.includes("inactive") || standing.includes("retir") ? "Retired" : "Active",
    owner: personName(manager),
    projectId: linkedType.includes("job") && idOf(assetLink?.linked_object_id) ? `accelo-job-${idOf(assetLink.linked_object_id)}` : "",
    note: String(assetLink?.description || ""),
  };
}

function mapIssue(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  const priorityText = String(row.priority?.title || row.priority || "").toLowerCase();
  let priority = "Medium";
  if (priorityText.includes("urgent") || priorityText === "1") priority = "Urgent";
  else if (priorityText.includes("high") || priorityText === "2") priority = "High";
  else if (priorityText.includes("low") || priorityText === "4" || priorityText === "5") priority = "Low";
  const standing = String(row.standing || row.status?.standing || row.status?.title || "").toLowerCase();
  let status = "Open";
  if (standing.includes("resolve") || standing.includes("closed") || standing.includes("complete")) status = "Resolved";
  else if (standing.includes("progress")) status = "In Progress";
  const isJob = link.type.includes("job");
  return {
    id: `accelo-issue-${id}`,
    number: Number(id) || 0,
    subject: String(row.subject || row.title || "Ticket"),
    companyId: !isJob && link.id ? `accelo-co-${link.id}` : "",
    companyName: !isJob ? usableCompanyName(link.name) : "",
    projectId: isJob && link.id ? `accelo-job-${link.id}` : "",
    priority,
    assignee: personName(row.assignee) || personName(row.staff) || "Unassigned",
    status,
    submitted: acceloDate(row.date_submitted || row.date_created || row.submitted),
  };
}

function mapActivity(row) {
  const hours = hoursFromActivity(row);
  if (hours <= 0) return null;
  const id = String(row?.id || "");
  if (!id) return null;
  const link = against(row);
  const projectId = link.type.includes("job") && link.id ? `accelo-job-${link.id}` : "";
  return {
    id: `accelo-time-${id}`,
    staffId: String(row.staff?.id || row.staff || ""),
    userName: personName(row.staff) || personName(row.owner) || "",
    projectId,
    projectName: link.type.includes("job") ? link.name : "",
    date: acceloDate(row.date_started || row.date_logged || row.date_created),
    hours,
    billable: (Number(row.billable) || 0) > 0,
    note: String(row.subject || row.body || "Accelo time").slice(0, 500),
  };
}

function mapStream(row) {
  const id = String(row?.id || "");
  if (!id) return null;
  if (hoursFromActivity(row) > 0) return null;
  const link = against(row);
  const subject = String(row.subject || "").trim();
  const body = String(row.body || row.preview_body || row.details || "").trim().slice(0, 2000);
  if (!subject && !body) return null;
  const projectId = link.type.includes("job") && link.id ? `accelo-job-${link.id}` : "";
  const companyId = link.type.includes("company") && link.id ? `accelo-co-${link.id}` : "";
  const milestoneId = link.type.includes("milestone") && link.id ? `accelo-ms-${link.id}` : "";
  if (!projectId && !companyId && !milestoneId) return null;
  return {
    id: `accelo-act-${id}`,
    projectId,
    companyId,
    milestoneId,
    subject: subject || body.slice(0, 140),
    body,
    medium: String(row.medium || "Note"),
    actor: personName(linked(row, "staff")),
    date: acceloDate(row.date_created || row.date_logged || row.date_started),
  };
}

const MAPPERS = {
  companies: mapCompany,
  staff: mapStaff,
  contacts: mapContact,
  affiliations: mapAffiliation,
  jobs: mapJob,
  milestones: mapMilestone,
  tasks: mapTask,
  contributors: mapContributor,
  invoices: mapInvoice,
  invoice_lines: mapInvoiceLine,
  expenses: mapExpense,
  resources: mapResource,
  assets: mapAsset,
  issues: mapIssue,
  activities: mapActivity,
  streams: mapStream,
};

const RESOURCES = new Set(Object.keys(MAPPERS));

const RESOURCE_FIELDS = {
  companies: [
    "name,website,phone,fax,standing,comments,custom_id,date_created,status(title),manager(firstname,surname),postal_address(full,street1,street2,city,zipcode,state(title),country(title))",
    "name,website,phone,fax,standing,comments",
    "",
  ],
  staff: ["firstname,surname,email,phone,mobile,position,timezone,standing", "firstname,surname,email,position,standing"],
  contacts: ["firstname,surname,middlename,title,email,phone,mobile,comments,standing,default_affiliation,company"],
  affiliations: [
    "email,phone,mobile,position,standing,portal_access,contact,company,postal_address(full,street1,street2,city,zipcode,state(title),country(title))",
    "email,phone,mobile,position,contact,company",
  ],
  jobs: [
    "standing,custom_id,comments,date_started,date_commenced,date_due,against_type,against_id,company(id,name),manager(),job_type(),status(),affiliation(position,contact(id,firstname,surname),company(id,name)),breadcrumbs,job_object_budget(charged_subtotal,service_price_subtotal,service_price_subtotal_estimate,material_price_subtotal,expense_price,service_time_subtotal_estimate,logged_subtotal),job_object_schedule(date_planned_start,date_planned_due,date_user_estimated_start,date_user_estimated_due)",
    "standing,custom_id,comments,date_started,date_commenced,date_due,against_type,against_id,company(id,name),manager(),job_type(),status(),job_object_budget(charged_subtotal,service_price_subtotal_estimate,material_price_subtotal,expense_price,service_time_subtotal_estimate,logged_subtotal)",
  ],
  milestones: [
    "title,description,standing,ordering,parent,date_started,date_due,job,manager(),status(),milestone_object_budget(service_price_subtotal,service_price_subtotal_estimate,material_price_subtotal,expense_price,charged_subtotal),milestone_object_schedule(date_planned_start,date_planned_due,date_user_estimated_start,date_user_estimated_due)",
    "title,description,standing,ordering,parent,date_started,date_due,job,manager",
  ],
  tasks: [
    "title,description,standing,date_started,date_due,against_type,against_id,budgeted,logged,ordering,rate_charged,assignee(),task_status(),task_priority(),task_job(),milestone(id,job),task_object_schedule(date_planned_start,date_planned_due,date_user_estimated_start,date_user_estimated_due)",
    "title,standing,date_started,date_due,against_type,against_id,assignee,milestone,task_job",
  ],
  contributors: [
    "against_type,against_id,object_type,object_id,description,standing,contributor_type(title)",
    "against_type,against_id,object_type,object_id,description,standing",
  ],
  invoices: [
    "invoice_number,subject,amount,tax,outstanding,standing,notes,against_id,against_type,date_raised,date_due,date_modified,affiliation(position,email,phone,contact(id,firstname,surname),company(name)),contact(id,firstname,surname),created_by(firstname,surname),modified_by(firstname,surname),owner(firstname,surname)",
    "invoice_number,subject,amount,outstanding,standing,against_id,against_type,date_raised,date_due",
  ],
  invoice_lines: ["description,type,quantity,rate,total,tax,invoice_id,ordering", "description,quantity,rate,total,invoice_id"],
  expenses: [
    "title,quantity,unit_cost,price,standing,date_incurred,against_id,against_type,billable,submitter(firstname,surname),expense_type(title)",
    "title,quantity,unit_cost,price,standing,date_incurred,against_id,against_type",
  ],
  resources: [
    "title,date_created,mimetype,filesize,collection(against_type,against_id,title)",
    "title,date_created,mimetype,filesize",
  ],
  assets: [
    "title,standing,against_type,against_id,manager(firstname,surname),asset_type(title),latest_asset_link(linked_object_type,linked_object_id,description)",
    "title,standing,against_type,against_id,manager,asset_type",
  ],
  issues: ["subject,priority(),standing,status(),assignee(),against_id,against_type,date_submitted,date_created"],
  streams: ["subject,body,medium,against_type,against_id,date_created,date_logged,billable,nonbillable,staff(firstname,surname)"],
};

function resourcePath(resource) {
  if (resource === "invoice_lines") return "invoices/line_items";
  if (resource === "streams") return "activities";
  return resource;
}

async function fetchToken(secret) {
  const sent = await fetch(tokenUrl(), {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${CLIENT_ID}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials&scope=read(all)",
  });
  const payload = await sent.json().catch(() => ({}));
  if (!sent.ok || !payload.access_token) throw new Error(acceloError(payload));
  return payload;
}

function activityScanDone(rows, field) {
  if (!Array.isArray(rows) || rows.length < PAGE_SIZE) return true;
  let previous = Infinity;
  for (const row of rows) {
    const value = Number(row?.[field]) || 0;
    if (value > previous) return false;
    previous = value;
  }
  return !rows.some((row) => (Number(row?.[field]) || 0) > 0);
}

async function acceloGetOnce(session, resource, page, filter, fields) {
  const params = new URLSearchParams({ _limit: String(PAGE_SIZE), _page: String(page) });
  if (fields) params.set("_fields", fields);
  if (filter) params.set("_filters", filter);
  const url = `${apiBase()}/${resourcePath(resource)}?${params.toString()}`;
  const sent = await fetch(url, { headers: { Authorization: `Bearer ${session.accessToken}`, Accept: "application/json" } });
  const payload = await sent.json().catch(() => ({}));
  if (sent.status === 401) throw new Error("Accelo session expired. Enter the client secret again.");
  if (!sent.ok || payload?.meta?.status === "error") throw new Error(acceloError(payload));
  return rowsOf(payload, resourcePath(resource).split("/").pop());
}

async function acceloGet(session, resource, page, filter) {
  if (resource === "activities" || resource === "streams") {
    const fields = resource === "streams"
      ? "subject,body,medium,against_type,against_id,date_created,date_logged,billable,nonbillable,staff(firstname,surname)"
      : "staff(),billable,nonbillable,subject,against_type,against_id,date_started,date_logged,date_created";
    return acceloGetOnce(session, resource, page, filter, fields);
  }
  const tries = RESOURCE_FIELDS[resource] || [""];
  let lastError = null;
  let weak = null;
  for (const fields of tries) {
    try {
      const rows = await acceloGetOnce(session, resource, page, filter, fields);
      if (resource === "companies" && companyNamesMissing(rows) && fields !== tries[tries.length - 1]) {
        if (!weak) weak = rows;
        continue;
      }
      return rows;
    } catch (error) {
      lastError = error;
      if (String(error?.message || "").includes("session expired")) throw error;
    }
  }
  if (weak) return weak;
  throw lastError || new Error("Accelo could not be read.");
}

function activityOrder(pass) {
  return pass === "nonbillable" ? "order_by_desc(nonbillable)" : "order_by_desc(billable)";
}

async function countPage(session, resource, page, pass) {
  if (resource === "streams") {
    const rows = await acceloGet(session, resource, page, "order_by_desc(date_created)");
    return { matched: mapPage(resource, rows).length, done: rows.length < PAGE_SIZE, pageSize: rows.length };
  }
  if (resource === "activities") {
    const field = pass === "nonbillable" ? "nonbillable" : "billable";
    const rows = await acceloGet(session, resource, page, activityOrder(pass));
    const matched = rows.filter((row) => {
      const hours = hoursFromActivity(row);
      if (hours <= 0) return false;
      if (field === "nonbillable" && (Number(row?.billable) || 0) > 0) return false;
      return true;
    }).length;
    return { matched, done: activityScanDone(rows, field), pageSize: rows.length };
  }
  const rows = await acceloGet(session, resource, page);
  return { matched: rows.length, done: rows.length < PAGE_SIZE, pageSize: rows.length };
}

async function pullPage(session, resource, page, pass) {
  if (resource === "streams") {
    const rows = await acceloGet(session, resource, page, "order_by_desc(date_created)");
    return { rows: mapPage(resource, rows), done: rows.length < PAGE_SIZE };
  }
  if (resource === "activities") {
    const field = pass === "nonbillable" ? "nonbillable" : "billable";
    const rows = await acceloGet(session, resource, page, activityOrder(pass));
    return { rows: mapPage(resource, rows), done: activityScanDone(rows, field) };
  }
  const rows = await acceloGet(session, resource, page);
  return { rows: mapPage(resource, rows), done: rows.length < PAGE_SIZE };
}

function mapPage(resource, rows) {
  const map = MAPPERS[resource];
  return rows.map(map).filter(Boolean);
}

module.exports = {
  DEPLOYMENT,
  CLIENT_ID,
  RESOURCES,
  json,
  queryValue,
  readBody,
  setSessionCookie,
  readSession,
  fetchToken,
  countPage,
  pullPage,
  activityScanDone,
  mapPage,
  acceloGet,
  acceloDate,
  hoursFromActivity,
  mapCompany,
  mapStaff,
  mapContact,
  mapAffiliation,
  mapJob,
  mapInvoice,
  mapInvoiceLine,
  mapMilestone,
  mapTask,
  mapContributor,
  mapExpense,
  mapResource,
  mapAsset,
  mapIssue,
  mapActivity,
  mapStream,
};
