"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { MailAttachmentCopies } from "@/components/billing/MailAttachmentCopies";
import { Field, TextInput, TextTextarea } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { invoiceSendDraft } from "@/lib/invoice";
import { mailAttachmentsForInvoice } from "@/lib/pdf";
import { parseMailAddresses, type MailAttachment } from "@/lib/deliver-mail";
import { useAppStore } from "@/lib/store";
import type { Invoice } from "@/lib/types";

export function InvoiceSendCompose({
  invoice,
  open,
  onClose,
  onSent,
}: {
  invoice: Invoice | null;
  open: boolean;
  onClose: () => void;
  onSent?: (id: string) => void;
}) {
  const { user } = useAuth();
  const companies = useAppStore((s) => s.companies);
  const contacts = useAppStore((s) => s.contacts);
  const projects = useAppStore((s) => s.projects);
  const queueEmail = useAppStore((s) => s.queueEmail);
  const sendInvoice = useAppStore((s) => s.sendInvoice);
  const pushToast = useAppStore((s) => s.pushToast);
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [subjectDirty, setSubjectDirty] = useState(false);
  const [bodyDirty, setBodyDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copies, setCopies] = useState<MailAttachment[]>([]);
  const [copiesBusy, setCopiesBusy] = useState(false);

  const record = invoice;
  const company = companies.find((row) => row.id === record?.companyId);
  const project = projects.find((row) => row.id === record?.projectId);
  const companyContacts = useMemo(
    () => contacts.filter((row) => row.companyId === record?.companyId && row.email),
    [contacts, record?.companyId],
  );
  const senderName = user?.name?.trim() || "";
  const senderEmail = user?.email?.trim() || "";
  const senderLabel = senderName && senderEmail ? `${senderName} <${senderEmail}>` : senderEmail || senderName || "Your Outlook mailbox";
  const recipient = useMemo(() => {
    const address = parseMailAddresses(to)[0]?.toLowerCase();
    if (!address) return undefined;
    return companyContacts.find((row) => row.email.toLowerCase() === address);
  }, [companyContacts, to]);
  const generated = useMemo(() => {
    if (!record) return { subject: "", body: "" };
    return invoiceSendDraft({
      invoice: record,
      project,
      company,
      contact: recipient,
      sender: { name: user?.name || record.owner || "Dillon Morgan Consulting" },
    });
  }, [record, project, company, recipient, user?.name]);
  const hasDeliverables = Boolean(record?.attachDeliverables !== false && record?.deliverableDocs?.length);

  useEffect(() => {
    if (!open || !record) return;
    const preferred =
      companyContacts.find((row) => row.id === record.billToContactId) ??
      companyContacts.find((row) => row.email) ??
      companyContacts[0];
    setTo(preferred?.email || company?.email || "");
    setCc("");
    setSubjectDirty(false);
    setBodyDirty(false);
    setSubject(generated.subject);
    setBody(generated.body);
    setBusy(false);
  }, [open, record?.id]);

  useEffect(() => {
    if (!open) return;
    if (!subjectDirty) setSubject(generated.subject);
    if (!bodyDirty) setBody(generated.body);
  }, [generated, open, subjectDirty, bodyDirty]);

  useEffect(() => {
    if (!open || !record) {
      setCopies([]);
      return;
    }
    let cancelled = false;
    setCopiesBusy(true);
    void mailAttachmentsForInvoice(record, company?.address)
      .then((next) => {
        if (!cancelled) setCopies(next);
      })
      .catch(() => {
        if (!cancelled) setCopies([]);
      })
      .finally(() => {
        if (!cancelled) setCopiesBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, record?.id, company?.address, record?.attachDeliverables, record?.deliverableDocs]);

  async function send() {
    if (!record || busy) return;
    const recipients = parseMailAddresses(to);
    if (!recipients.length) {
      pushToast("Add the email address for this invoice.", "danger");
      return;
    }
    setBusy(true);
    try {
      const attachments = copies.length ? copies : await mailAttachmentsForInvoice(record, company?.address);
      queueEmail(recipients.join(", "), subject.trim() || generated.subject, body.trim() || generated.body, undefined, {
        cc: cc.trim() || undefined,
        attachments,
        fromName: senderName || undefined,
        fromEmail: senderEmail || undefined,
      });
      sendInvoice(record.id, { skipMail: true, to: recipients.join(", ") });
      onSent?.(record.id);
      onClose();
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Could not attach the invoice PDF.", "danger");
    } finally {
      setBusy(false);
    }
  }

  if (!open || !record || typeof document === "undefined") return null;

  return createPortal(
    <div className="invoice-send-backdrop" onClick={onClose}>
      <div
        className="invoice-send-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Send ${record.number}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="invoice-send-head">
          <h2>Send {record.number}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <form
          className="invoice-send-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <p className="invoice-empty-note">
            Add the email address of the person who should receive this invoice. The draft updates from the project, and
            the PDF{hasDeliverables ? " plus deliverable proof" : ""} is attached. Click a file name to download a copy.
          </p>
          <Field label="From">
            <TextInput
              value={senderLabel}
              readOnly
            />
          </Field>
          <Field label="Email address">
            <TextInput
              type="text"
              inputMode="email"
              autoComplete="email"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              placeholder="name@company.com"
              required
            />
          </Field>
          <Field label="CC">
            <TextInput
              value={cc}
              onChange={(event) => setCc(event.target.value)}
              placeholder="Optional copy, comma separated"
            />
          </Field>
          <Field label="Subject">
            <TextInput
              value={subject}
              onChange={(event) => {
                setSubjectDirty(true);
                setSubject(event.target.value);
              }}
              required
            />
          </Field>
          <Field label="Email draft">
            <TextTextarea
              rows={12}
              value={body}
              onChange={(event) => {
                setBodyDirty(true);
                setBody(event.target.value);
              }}
              required
            />
          </Field>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setSubjectDirty(false);
              setBodyDirty(false);
              setSubject(generated.subject);
              setBody(generated.body);
            }}
          >
            Refresh from project
          </button>
          <MailAttachmentCopies files={copies} loading={copiesBusy} />
          <div className="invoice-send-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy || copiesBusy}>
              {busy ? "Attaching PDF..." : copiesBusy ? "Preparing copies..." : "Send invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
