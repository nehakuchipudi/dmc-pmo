import type { WorkspaceInstance } from "./service-ops";

const INCLUDED_SEATS = 5;
const WORKSPACE_PRICE = 149;
const SEAT_PRICE = 25;

export type CardOnFile = {
  brand: string;
  last4: string;
  exp: string;
  name: string;
};

export type CardDraft = {
  name: string;
  number: string;
  exp: string;
  cvc: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function billingDateLabel(iso?: string) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function cardBrand(digits: string) {
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2)/.test(digits)) return "Mastercard";
  if (/^(6011|65)/.test(digits)) return "Discover";
  return "Card";
}

function luhn(digits: string) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function readPaymentCard(
  draft: CardDraft,
  today = new Date(),
): { ok: true; card: CardOnFile } | { ok: false; error: string } {
  const name = draft.name.trim();
  const digits = draft.number.replace(/\D/g, "");
  const exp = draft.exp.trim();
  const cvc = draft.cvc.replace(/\D/g, "");
  if (!name) return { ok: false, error: "Enter the name on the card." };
  if (digits.length < 13 || digits.length > 19 || !luhn(digits)) {
    return { ok: false, error: "Enter a valid card number." };
  }
  const match = exp.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!match) return { ok: false, error: "Enter the expiry as MM/YY." };
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return { ok: false, error: "Enter the expiry as MM/YY." };
  const expiry = new Date(year, month, 1);
  const current = new Date(today.getFullYear(), today.getMonth(), 1);
  if (expiry <= current) return { ok: false, error: "That card is expired." };
  const brand = cardBrand(digits);
  const cvcLength = brand === "American Express" ? 4 : 3;
  if (cvc.length !== cvcLength) return { ok: false, error: `Enter the ${cvcLength}-digit security code.` };
  return {
    ok: true,
    card: {
      brand,
      last4: digits.slice(-4),
      exp: `${match[1]}/${match[2]}`,
      name,
    },
  };
}

export function cardOnFile(value: unknown): CardOnFile | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Partial<CardOnFile>;
  if (!row.brand || !row.name || !row.exp || !/^\d{4}$/.test(row.last4 ?? "")) return undefined;
  return { brand: row.brand, last4: row.last4 ?? "", exp: row.exp, name: row.name };
}

export function workspacePrice(instance: Pick<WorkspaceInstance, "priceMonthly" | "seats">) {
  if (instance.priceMonthly && instance.priceMonthly > 0) return instance.priceMonthly;
  const count = Math.max(INCLUDED_SEATS, Math.round(instance.seats || INCLUDED_SEATS));
  return WORKSPACE_PRICE + (count - INCLUDED_SEATS) * SEAT_PRICE;
}

export function cardSummary(instance: Pick<WorkspaceInstance, "cardBrand" | "cardLast4">) {
  if (!instance.cardLast4) return "";
  return `${instance.cardBrand || "Card"} ending ${instance.cardLast4}`;
}

export function settleWorkspacePlan(instance: WorkspaceInstance, today = new Date().toISOString().slice(0, 10)): WorkspaceInstance {
  if (instance.billing !== "trial" || !instance.trialEnds || instance.trialEnds > today) return instance;
  if (instance.cancelAtPeriodEnd || !instance.cardLast4) {
    return instance.status === "Cancelled" ? instance : { ...instance, status: "Cancelled" };
  }
  return {
    ...instance,
    billing: "paid",
    plan: "workspace",
    status: "Active",
    priceMonthly: workspacePrice(instance),
  };
}
