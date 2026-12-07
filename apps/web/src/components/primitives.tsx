"use client";

import { clsx } from "clsx";
import {
  Activity,
  AlertTriangle,
  Boxes,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  CircleDot,
  Clock,
  Contact,
  FileStack,
  FileText,
  Files,
  FolderKanban,
  Globe,
  Inbox,
  BarChart3,
  Layers,
  LayoutGrid,
  LifeBuoy,
  LineChart,
  ListChecks,
  Mail,
  MessagesSquare,
  Package,
  Paperclip,
  Receipt,
  ShoppingCart,
  StickyNote,
  User,
  Users,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAppStore } from "@/lib/store";

function Overlay({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function badgeIcon(label: string, tone: "success" | "warning" | "danger" | "info" | "neutral") {
  const s = label.trim().toLowerCase();
  if (["paid", "sent", "active", "done", "approved", "completed", "resolved", "healthy", "on track"].includes(s)) return Check;
  if (["draft", "pending", "in progress", "planning", "scheduled", "watch"].includes(s)) return Clock;
  if (["overdue", "at risk", "critical", "blocked", "rejected", "cancelled", "urgent"].includes(s)) return AlertTriangle;
  if (tone === "success") return Check;
  if (tone === "warning") return Clock;
  if (tone === "danger") return AlertTriangle;
  return null;
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "success" | "warning" | "danger" | "info" | "neutral";
  children: ReactNode;
}) {
  const label = typeof children === "string" ? children : "";
  const Icon = badgeIcon(label, tone);
  return (
    <span className={clsx("pill", `pill-${tone}`)}>
      {Icon ? <Icon size={12} strokeWidth={2.4} /> : null}
      {children}
    </span>
  );
}

export function statusTone(status: string): "success" | "warning" | "danger" | "info" | "neutral" {
  const s = status.toLowerCase();
  if (s === "paid") return "info";
  if (["active", "on track", "approved", "resolved", "enabled", "done", "sent", "completed", "opened", "invoiced", "healthy", "achieved", "converted", "verified", "found"].includes(s)) {
    return "success";
  }
  if (["prospect", "at risk", "in progress", "review", "awaiting your review", "awaiting signoff", "submitted", "draft", "pending", "pending approval", "qualify", "propose", "negotiate", "planned", "planning", "scheduled", "watch", "scoring", "mitigating", "in review", "lagging", "partial"].includes(s)) {
    return "warning";
  }
  if (["overdue", "overdue inv.", "urgent", "rejected", "failed", "critical", "blocked", "cancelled", "missing"].includes(s)) {
    return "danger";
  }
  if (["open", "high", "medium", "queued", "upcoming", "deferred", "on hold"].includes(s)) return "info";
  return "neutral";
}

export function avatarUrlFor(_seed: string) {
  return "";
}

export function Avatar({
  initials,
  name,
  size = 34,
}: {
  initials: string;
  src?: string;
  name?: string;
  size?: number;
}) {
  return (
    <span className="avatar" style={{ width: size, height: size }} title={name}>
      {initials}
    </span>
  );
}

function PageWave() {
  return (
    <div className="page-hero-art" aria-hidden="true">
      <svg viewBox="0 0 420 140">
        <path d="M0 78 C70 58, 120 98, 190 82 S300 52, 420 86 V140 H0 Z" fill="#e7f2fb" />
        <path d="M0 104 C80 88, 150 118, 230 102 S340 84, 420 112 V140 H0 Z" fill="#d7e8f6" />
      </svg>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  kicker,
  wave = false,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  kicker?: string;
  wave?: boolean;
}) {
  const header = (
    <div className="page-header fade-in">
      <div>
        {kicker ? <p className="page-kicker">{kicker}</p> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </div>
  );
  if (!wave) return header;
  return (
    <section className="page-hero">
      <PageWave />
      {header}
    </section>
  );
}

export function FilterChips({
  items,
  active,
  onChange,
}: {
  items: string[];
  active: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="filter-row mb-4 flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          className={clsx("filter-chip", active === item && "active")}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function SideRail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="panel p-4">
      <div className="mb-3 text-xs font-semibold tracking-[0.1em] text-[var(--color-muted)] uppercase">
        {title}
      </div>
      {children}
    </aside>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="progress flex-1">
        <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <span className="text-sm tabular-nums text-[var(--color-muted)]">{value}%</span>
    </div>
  );
}

const TAB_ICONS: Record<string, LucideIcon> = {
  Overview: LayoutGrid,
  Team: Users,
  Schedule: CalendarRange,
  Insights: LineChart,
  Activity: Activity,
  Attachments: Paperclip,
  Expenses: Receipt,
  Billing: Wallet,
  Stream: MessagesSquare,
  Contacts: Contact,
  Work: Briefcase,
  Tasks: ListChecks,
  Assets: Boxes,
  Projects: FolderKanban,
  Notes: StickyNote,
  Periods: Calendar,
  Tickets: LifeBuoy,
  "Files & Notes": Files,
  Invoices: FileText,
  Purchases: ShoppingCart,
  Materials: Package,
  Rules: Zap,
  "Email outbox": Mail,
  "Email domain": Globe,
  Templates: FileStack,
  Open: CircleDot,
  Resolved: CheckCircle2,
  All: Layers,
  Daily: CalendarDays,
  Weekly: CalendarRange,
  "My Overview": LayoutGrid,
  "My Work": Briefcase,
  "My Requests": Inbox,
  "My Profile": User,
  Timesheet: Clock,
  Companies: Building2,
  Reports: BarChart3,
  Analytics: LineChart,
};

export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
  className?: string;
}) {
  return (
    <div className={clsx("mb-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-[var(--color-border)]", className)}>
      {tabs.map((tab) => {
        const Icon = TAB_ICONS[tab];
        return (
          <button
            key={tab}
            type="button"
            className={clsx("tab", active === tab && "active")}
            onClick={() => onChange(tab)}
          >
            {Icon ? <Icon size={14} /> : null}
            {tab}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide,
  xl,
  stacked,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  xl?: boolean;
  stacked?: boolean;
}) {
  if (!open) return null;
  return (
    <Overlay>
      <div className={clsx("modal-backdrop", stacked && "is-stacked")} onClick={onClose}>
        <div
          className={clsx("modal-panel fade-in", wide && "modal-wide", xl && "modal-xl")}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </Overlay>
  );
}

export function ConfirmModal({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="modal-copy">{body}</p>
      <div className="confirm-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={clsx("btn", danger ? "btn-danger" : "btn-primary")} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function AlertModal({
  open,
  title,
  body,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="modal-copy">{body}</p>
      <div className="confirm-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  );
}

export function Drawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <Overlay>
      <div className="drawer-backdrop" onClick={onClose}>
        <aside
          className={clsx("drawer-panel", wide && "drawer-wide")}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="drawer-head">
            <div>
              <h2>{title}</h2>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          {children}
        </aside>
      </div>
    </Overlay>
  );
}

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismiss = useAppStore((s) => s.dismissToast);
  const planError = useAppStore((s) => s.planError);
  const clearPlanError = useAppStore((s) => s.clearPlanError);
  return (
    <>
      <div className="toast-host">
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            className={clsx("toast", t.tone === "danger" && "toast-danger", t.tone === "info" && "toast-info")}
            onClick={() => dismiss(t.id)}
          >
            {t.message}
          </button>
        ))}
      </div>
      <AlertModal
        open={Boolean(planError)}
        title={planError?.title ?? ""}
        body={planError?.body ?? ""}
        onClose={clearPlanError}
      />
    </>
  );
}

export function Field({
  label,
  children,
  required,
  invalid,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
  invalid?: boolean;
}) {
  return (
    <label className={clsx("mb-3 block text-sm field-wrap", invalid && "is-invalid")}>
      <span className="mb-1 flex items-center justify-between gap-2 text-[var(--color-muted)]">
        <span>{label}</span>
        {required ? <span className="field-required">Required</span> : null}
      </span>
      {children}
    </label>
  );
}

export function TextInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx("field-input", className)} {...props} />;
}

export function TextSelect({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={clsx("field-input", className)} {...props} />;
}

export function TextTextarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx("field-input min-h-24", className)} {...props} />;
}
