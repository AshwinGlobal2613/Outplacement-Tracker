// Invoices are due for payment 3 months after the date they were raised.
export const INVOICE_TERM_MONTHS = 3;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// invoice date + 3 months, clamped to the end of shorter months (31 Aug -> 30 Nov).
export function invoiceDueDate(invoiceDate: string | null | undefined): string | null {
  if (!invoiceDate || !isValidIsoDate(invoiceDate)) return null;
  const [y, m, d] = invoiceDate.split("-").map(Number);
  const target = m - 1 + INVOICE_TERM_MONTHS;
  const ty = y + Math.floor(target / 12);
  const tm = ((target % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${ty}-${pad(tm + 1)}-${pad(Math.min(d, lastDay))}`;
}

export function isInvoiceOverdue(invoiceDate: string | null | undefined, todayIso = new Date().toISOString().slice(0, 10)): boolean {
  const due = invoiceDueDate(invoiceDate);
  return !!due && todayIso > due;
}

export function formatInvoiceDate(iso: string, style: "short" | "long" = "short"): string {
  return new Date(iso + "T00:00:00").toLocaleDateString(
    "en-GB",
    style === "long" ? { day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "2-digit" }
  );
}

// "2 Jan 2027, 14:35" — date stamp shown on each invoice update.
export function formatUpdateStamp(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

type InvoiceLike = {
  invoiceStatus: string;
  invoiceDate?: string | null;
  budget?: number | null;
  budgetCurrency?: string | null;
};

export interface InvoiceBucket {
  count: number;
  byCurrency: Record<string, number>; // budget value per currency (never mixed)
}

// Roll-up shown at the top of Candidate Management. "Invoiced" = Raised + Cleared.
export function invoiceSummary<T extends InvoiceLike>(candidates: T[], todayIso = new Date().toISOString().slice(0, 10)) {
  const empty = (): InvoiceBucket => ({ count: 0, byCurrency: {} });
  const out = { invoiced: empty(), outstanding: empty(), cleared: empty(), overdue: empty() };
  const add = (b: InvoiceBucket, c: T) => {
    b.count += 1;
    if (c.budget && c.budget > 0) {
      const cur = c.budgetCurrency || "AED";
      b.byCurrency[cur] = (b.byCurrency[cur] ?? 0) + c.budget;
    }
  };
  for (const c of candidates) {
    if (c.invoiceStatus !== "Raised" && c.invoiceStatus !== "Cleared") continue;
    add(out.invoiced, c);
    if (c.invoiceStatus === "Cleared") add(out.cleared, c);
    else {
      add(out.outstanding, c);
      if (isInvoiceOverdue(c.invoiceDate, todayIso)) add(out.overdue, c);
    }
  }
  return out;
}

export function formatBucketAmounts(b: InvoiceBucket): string {
  const parts = Object.entries(b.byCurrency).map(([cur, n]) => `${cur} ${n.toLocaleString("en-US")}`);
  return parts.length ? parts.join(" · ") : "";
}

// Days past the due date (0 if not overdue).
export function daysOverdue(invoiceDate: string | null | undefined, todayIso = new Date().toISOString().slice(0, 10)): number {
  const due = invoiceDueDate(invoiceDate);
  if (!due || todayIso <= due) return 0;
  return Math.round((Date.parse(todayIso) - Date.parse(due)) / 86400000);
}
