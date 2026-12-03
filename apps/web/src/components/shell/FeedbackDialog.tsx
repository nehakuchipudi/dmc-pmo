"use client";

import { useEffect, useState } from "react";
import { Field, Modal, TextTextarea } from "@/components/ui";
import { roleLabel, useAuth } from "@/lib/auth";
import { isDmcInstance, readActiveInstance } from "@/lib/instances";
import { DMC_INSTANCE_NAME } from "@/lib/service-ops";
import { useAppStore } from "@/lib/store";

export function FeedbackDialog({ open, onClose, page }: { open: boolean; onClose: () => void; page: string }) {
  const { user } = useAuth();
  const sendFeedback = useAppStore((s) => s.sendFeedback);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    const field = document.getElementById("feedback-note");
    if (field instanceof HTMLTextAreaElement) field.focus();
  }, [open]);

  async function submit() {
    const note = text.trim();
    if (!note) {
      setError("Write your feedback before sending.");
      return;
    }
    setSending(true);
    setError("");
    const instance = readActiveInstance();
    const firm = instance && !isDmcInstance(instance.id) ? instance.name : DMC_INSTANCE_NAME;
    const result = await sendFeedback(note, {
      name: user?.name ?? "",
      email: user?.email ?? "",
      role: user ? roleLabel(user.role) : "",
      firm,
      page,
    });
    setSending(false);
    if (result.delivered) {
      setText("");
      onClose();
      return;
    }
    setError(result.error ?? "Feedback could not be sent.");
  }

  return (
    <Modal open={open} title="Send feedback" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <p className="modal-copy">Tell us what to change or what broke.</p>
        <Field label="Your feedback" required>
          <TextTextarea
            id="feedback-note"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Describe what happened and what you expected."
            rows={6}
            required
          />
        </Field>
        {error ? <p className="mb-3 text-sm text-[var(--color-danger)]">{error}</p> : null}
        <div className="confirm-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? "Sending..." : "Send feedback"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
