"use client";

import { useEffect, useState } from "react";
import { X, Receipt, CalendarClock } from "lucide-react";
import { formatInvoiceDate, invoiceDueDate, INVOICE_TERM_MONTHS } from "@/lib/invoice";

// Shown when an invoice is marked Raised (or its date is edited): asks for the
// invoice date and immediately shows the calculated payment due date.
export function InvoiceDateModal({
  candidateName,
  initialDate,
  onConfirm,
  onCancel,
}: {
  candidateName: string;
  initialDate?: string | null;
  onConfirm: (invoiceDate: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(initialDate || new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const due = invoiceDueDate(date);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  async function confirm() {
    if (!due) return;
    setSaving(true);
    await onConfirm(date);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={(e) => e.stopPropagation()}>
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Receipt className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Invoice raised</h2>
          </div>
          <button onClick={onCancel} className="text-muted-foreground transition-colors hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm text-muted-foreground">
            When was the invoice for <strong className="text-foreground">{candidateName}</strong> issued?
          </p>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Invoice date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              autoFocus
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-border bg-sidebar px-4 py-3">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="text-xs text-muted-foreground">Payment due by ({INVOICE_TERM_MONTHS} months after the invoice date)</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {due ? formatInvoiceDate(due, "long") : "Enter a valid date"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground">
            Cancel
          </button>
          <button onClick={confirm} disabled={!due || saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving…" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
