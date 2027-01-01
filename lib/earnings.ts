import type { EarningRole, EarningStatus, MemberEarning } from "./types";

export const EARNING_CURRENCIES = ["AED", "USD", "GBP", "EUR", "INR", "SAR"] as const;
export const EARNING_ROLES: { value: EarningRole; label: string }[] = [
  { value: "lead_coach", label: "Lead coach" },
  { value: "support", label: "Support" },
  { value: "other", label: "Other" },
];
export const EARNING_STATUSES: { value: EarningStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
];

// Standing line shown in the notes of every earning that has not been paid out yet.
// Once the earning is marked Paid the amount is final, so the line is dropped.
export const ESTIMATE_PAYOUT_NOTE = "Estimate payout, final amount to be updated at the time of release";

export interface EarningInput {
  candidateIds?: string[];
  role?: EarningRole;
  amount?: number;
  currency?: string;
  status?: EarningStatus;
  entryDate?: string;
  note?: string;
}

type Parsed = { ok: true; value: EarningInput } | { ok: false; error: string };

// Validates an admin-submitted earning. `partial` allows omitted fields (edits);
// for a new entry, candidateId and amount are required.
export function parseEarningInput(body: unknown, partial: boolean): Parsed {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request" };
  const b = body as Record<string, unknown>;
  const out: EarningInput = {};

  // Accept candidateIds (array) or the legacy single candidateId
  const rawIds = b.candidateIds !== undefined ? b.candidateIds : b.candidateId !== undefined ? [b.candidateId] : undefined;
  if (rawIds !== undefined) {
    if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.some((x) => typeof x !== "string" || !x)) {
      return { ok: false, error: "Choose at least one candidate" };
    }
    const unique = Array.from(new Set(rawIds as string[]));
    if (unique.length > 25) return { ok: false, error: "Too many candidates (max 25)" };
    out.candidateIds = unique;
  } else if (!partial) return { ok: false, error: "Choose at least one candidate" };

  if (b.amount !== undefined) {
    const n = Number(b.amount);
    if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return { ok: false, error: "Enter a valid amount" };
    out.amount = Math.round(n * 100) / 100;
  } else if (!partial) return { ok: false, error: "Enter an amount" };

  if (b.role !== undefined) {
    if (!EARNING_ROLES.some((r) => r.value === b.role)) return { ok: false, error: "Invalid role" };
    out.role = b.role as EarningRole;
  }
  if (b.status !== undefined) {
    if (!EARNING_STATUSES.some((s) => s.value === b.status)) return { ok: false, error: "Invalid status" };
    out.status = b.status as EarningStatus;
  }
  if (b.currency !== undefined) {
    if (typeof b.currency !== "string" || !(EARNING_CURRENCIES as readonly string[]).includes(b.currency)) {
      return { ok: false, error: "Invalid currency" };
    }
    out.currency = b.currency;
  }
  if (b.entryDate !== undefined) {
    if (typeof b.entryDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.entryDate) || Number.isNaN(Date.parse(b.entryDate))) {
      return { ok: false, error: "Invalid date" };
    }
    out.entryDate = b.entryDate;
  }
  if (b.note !== undefined) {
    if (typeof b.note !== "string") return { ok: false, error: "Invalid note" };
    out.note = b.note.trim().slice(0, 500);
  }
  return { ok: true, value: out };
}

export interface EarningTotals {
  currency: string;
  paid: number;
  pending: number;
}

// Totals are kept per currency, never mixed.
export function totalsByCurrency(entries: MemberEarning[]): EarningTotals[] {
  const map = new Map<string, EarningTotals>();
  for (const e of entries) {
    const t = map.get(e.currency) ?? { currency: e.currency, paid: 0, pending: 0 };
    if (e.status === "paid") t.paid += e.amount;
    else t.pending += e.amount;
    map.set(e.currency, t);
  }
  return Array.from(map.values());
}

export function formatMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

// "Ali", "Ali and Bo", "Ali, Bo and Cy"
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
