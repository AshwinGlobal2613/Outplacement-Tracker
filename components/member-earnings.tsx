"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, X, Save, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { assignedRole } from "@/lib/assignment";
import type { MemberEarning, EarningRole, EarningStatus } from "@/lib/types";
import {
  EARNING_CURRENCIES,
  EARNING_ROLES,
  EARNING_STATUSES,
  ESTIMATE_PAYOUT_NOTE,
  formatMoney,
  totalsByCurrency,
} from "@/lib/earnings";

interface CandidateOption {
  id: string;
  candidateName: string;
  clientName: string;
  leadCoach: string;
  support: string;
  leadCoachIds?: string[];
  supportIds?: string[];
  status: string;
}

const PROGRAMME_STATUS: Record<string, string> = {
  referred: "Referred",
  candidate_reached: "Candidate reached",
  active: "Active",
  completed: "Completed",
  declined: "Declined",
};

const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d: string) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
const roleLabel = (r: EarningRole) => EARNING_ROLES.find((x) => x.value === r)?.label ?? r;

function StatusPill({ status }: { status: EarningStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        status === "paid" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"
      )}
    >
      {status === "paid" ? "Paid" : "Pending"}
    </span>
  );
}

/* ─── Add / edit modal (admins only) ─────────────────────────── */
function EntryModal({
  memberId,
  memberName,
  entry,
  onClose,
  onSaved,
}: {
  memberId: string;
  memberName: string;
  entry: MemberEarning | null;
  onClose: () => void;
  onSaved: (e: MemberEarning) => void;
}) {
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [candidateIds, setCandidateIds] = useState<string[]>(entry?.candidates.map((c) => c.id) ?? []);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<EarningRole>(entry?.role ?? "lead_coach");
  const [amount, setAmount] = useState(entry ? String(entry.amount) : "");
  const [currency, setCurrency] = useState(entry?.currency ?? "AED");
  const [status, setStatus] = useState<EarningStatus>(entry?.status ?? "pending");
  const [entryDate, setEntryDate] = useState(entry?.entryDate || today());
  const [note, setNote] = useState(entry?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/candidates", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: CandidateOption[]) => setCandidates(Array.isArray(list) ? list : []))
      .catch(() => setCandidates([]));
  }, []);

  // Only candidates this member is assigned to (as lead coach or support), sorted by name.
  const assigned = useMemo(
    () =>
      candidates
        .filter((c) => assignedRole(c, { id: memberId, name: memberName }) !== null)
        .sort((x, y) => x.candidateName.localeCompare(y.candidateName)),
    [candidates, memberId, memberName]
  );

  // Candidates linked to the entry being edited that are no longer assigned still stay selectable
  const extraLinked = useMemo(
    () => (entry?.candidates ?? []).filter((c) => !assigned.some((a) => a.id === c.id)),
    [entry, assigned]
  );

  const q = search.trim().toLowerCase();
  const matches = (name: string, client = "") => !q || `${name} ${client}`.toLowerCase().includes(q);

  function toggleCandidate(id: string) {
    setCandidateIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      // First pick pre-fills the member's role on that programme (still editable)
      if (prev.length === 0 && !entry) {
        const c = candidates.find((x) => x.id === id);
        const r = c ? assignedRole(c, { id: memberId, name: memberName }) : null;
        if (r) setRole(r);
      }
      return [...prev, id];
    });
  }
  function setGroup(ids: string[], on: boolean) {
    setCandidateIds((prev) => (on ? Array.from(new Set([...prev, ...ids])) : prev.filter((x) => !ids.includes(x))));
  }

  async function save() {
    setError("");
    if (candidateIds.length === 0) return setError("Choose at least one candidate programme.");
    const n = Number(amount);
    if (!amount || !Number.isFinite(n) || n < 0) return setError("Enter a valid amount.");
    setSaving(true);
    const res = await fetch(
      entry ? `/api/users/${memberId}/earnings/${entry.id}` : `/api/users/${memberId}/earnings`,
      {
        method: entry ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateIds, role, amount: n, currency, status, entryDate, note }),
      }
    );
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? "Could not save the entry.");
    onSaved(data);
    onClose();
  }

  const input =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold text-foreground">{entry ? "Edit earning" : "Add earning"}</h2>
          <button onClick={onClose} className="text-muted-foreground transition-colors hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <label className="text-sm font-medium text-foreground">Candidate programmes</label>
              <span className="text-xs text-muted-foreground">
                {candidateIds.length === 0 ? "Select one or more" : `${candidateIds.length} selected`}
              </span>
            </div>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidates…" className={input} />
            <div className="max-h-60 overflow-y-auto rounded-lg border border-border bg-background">
              {Object.keys(PROGRAMME_STATUS).map((st) => {
                const group = assigned.filter((c) => c.status === st);
                const shown = group.filter((c) => matches(c.candidateName, c.clientName));
                if (shown.length === 0) return null;
                const allOn = shown.every((c) => candidateIds.includes(c.id));
                return (
                  <div key={st}>
                    <div className="sticky top-0 flex items-center justify-between bg-sidebar px-3 py-1.5">
                      <span className="text-xs font-semibold text-foreground">{PROGRAMME_STATUS[st]} ({group.length})</span>
                      <button type="button" onClick={() => setGroup(shown.map((c) => c.id), !allOn)} className="text-[11px] font-medium text-primary hover:underline">
                        {allOn ? "Clear" : "Select all"}
                      </button>
                    </div>
                    {shown.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-sidebar-accent">
                        <input type="checkbox" checked={candidateIds.includes(c.id)} onChange={() => toggleCandidate(c.id)} className="h-4 w-4 rounded border-border accent-primary" />
                        <span className="truncate">{c.candidateName}{c.clientName ? <span className="text-muted-foreground"> — {c.clientName}</span> : null}</span>
                      </label>
                    ))}
                  </div>
                );
              })}
              {extraLinked.filter((c) => matches(c.name)).length > 0 && (
                <div>
                  <div className="sticky top-0 bg-sidebar px-3 py-1.5 text-xs font-semibold text-foreground">Currently linked</div>
                  {extraLinked.filter((c) => matches(c.name)).map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-sidebar-accent">
                      <input type="checkbox" checked={candidateIds.includes(c.id)} onChange={() => toggleCandidate(c.id)} className="h-4 w-4 rounded border-border accent-primary" />
                      <span className="truncate">{c.name}</span>
                    </label>
                  ))}
                </div>
              )}
              {candidates.length > 0 && assigned.length === 0 && extraLinked.length === 0 && (
                <p className="px-3 py-4 text-xs text-muted-foreground">No candidates are assigned to {memberName.split(" ")[0]} yet.</p>
              )}
              {q && assigned.every((c) => !matches(c.candidateName, c.clientName)) && extraLinked.every((c) => !matches(c.name)) && assigned.length > 0 && (
                <p className="px-3 py-4 text-xs text-muted-foreground">No candidates match &ldquo;{search}&rdquo;.</p>
              )}
            </div>
            {candidateIds.length > 1 && (
              <p className="text-xs text-muted-foreground">
                This is one shared payment: the amount below covers all {candidateIds.length} candidates and is counted once in the totals.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Role on programme</label>
              <select value={role} onChange={(e) => setRole(e.target.value as EarningRole)} className={input}>
                {EARNING_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as EarningStatus)} className={input}>
                {EARNING_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_110px] gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Amount</label>
              <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className={input} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={input}>
                {EARNING_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {status === "paid" && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Date paid</label>
              <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={input} />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Note <span className="font-normal text-muted-foreground">(optional)</span></label>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Instalment 1 of 2" className={input} />
            {status === "pending" && (
              <p className="text-xs italic text-muted-foreground">Added automatically to the notes: &ldquo;{ESTIMATE_PAYOUT_NOTE}&rdquo;</p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground">
            Cancel
          </button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60">
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : entry ? "Save changes" : "Add earning"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Tab ────────────────────────────────────────────────────── */
export function MemberEarningsTab({
  memberId,
  memberName,
  isAdmin,
}: {
  memberId: string;
  memberName: string;
  isAdmin: boolean;
}) {
  const [entries, setEntries] = useState<MemberEarning[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<{ entry: MemberEarning | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/users/${memberId}/earnings`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Could not load earnings.");
        return r.json();
      })
      .then((d) => { if (!cancelled) setEntries(d); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [memberId]);

  const totals = useMemo(() => totalsByCurrency(entries ?? []), [entries]);

  // Group by candidate programme, most recently active first
  const groups = useMemo(() => {
    // Entries linked to the same set of candidates sit together; a shared payment is its own group
    const map = new Map<string, { key: string; name: string; shared: boolean; rows: MemberEarning[] }>();
    for (const e of entries ?? []) {
      const key = e.candidates.map((c) => c.id).sort().join("|");
      const g = map.get(key) ?? { key, name: e.candidates.map((c) => c.name).join(" + "), shared: e.candidates.length > 1, rows: [] };
      g.rows.push(e);
      map.set(key, g);
    }
    return Array.from(map.values()).sort((a, b) => (b.rows[0]?.entryDate ?? "").localeCompare(a.rows[0]?.entryDate ?? ""));
  }, [entries]);

  function upsert(e: MemberEarning) {
    setEntries((prev) => {
      const list = prev ?? [];
      const next = list.some((x) => x.id === e.id) ? list.map((x) => (x.id === e.id ? e : x)) : [e, ...list];
      return [...next].sort((a, b) => b.entryDate.localeCompare(a.entryDate));
    });
  }

  async function remove(e: MemberEarning) {
    if (!confirm(`Delete this ${formatMoney(e.amount, e.currency)} entry for ${e.candidates.map((c) => c.name).join(", ")}? This cannot be undone.`)) return;
    const res = await fetch(`/api/users/${memberId}/earnings/${e.id}`, { method: "DELETE" });
    if (res.ok) setEntries((prev) => (prev ?? []).filter((x) => x.id !== e.id));
    else setError("Could not delete the entry.");
  }

  async function togglePaid(e: MemberEarning) {
    const status: EarningStatus = e.status === "paid" ? "pending" : "paid";
    const res = await fetch(`/api/users/${memberId}/earnings/${e.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...(status === "paid" ? { entryDate: today() } : {}) }),
    });
    if (res.ok) upsert(await res.json());
    else setError("Could not update the entry.");
  }

  if (error && entries === null) {
    return <p className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">{error}</p>;
  }
  if (entries === null) {
    return <p className="p-6 text-sm text-muted-foreground">Loading earnings…</p>;
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
      )}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Summary — one row of cards per currency, so currencies are never added together */}
      {totals.length > 0 ? (
        <div className="space-y-3">
          {totals.map((t) => (
            <div key={t.currency} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card px-5 py-4">
                <p className="text-xs font-medium text-muted-foreground">Paid ({t.currency})</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">{formatMoney(t.paid, t.currency)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card px-5 py-4">
                <p className="text-xs font-medium text-muted-foreground">Pending ({t.currency})</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-400">{formatMoney(t.pending, t.currency)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card px-5 py-4">
                <p className="text-xs font-medium text-muted-foreground">Total ({t.currency})</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{formatMoney(t.paid + t.pending, t.currency)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-foreground">Earnings by candidate programme</h2>
        {isAdmin && (
          <button
            onClick={() => setModal({ entry: null })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" /> Add earning
          </button>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <Wallet className="h-6 w-6 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">No earnings recorded yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isAdmin
              ? "Add an entry for each payment this member earns on a candidate programme."
              : "Your earnings for each candidate programme will appear here once an admin records them."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => {
            const gt = totalsByCurrency(g.rows);
            return (
              <div key={g.key} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                  <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                    {g.name || "Unknown candidate"}
                    {g.shared && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">Shared payment</span>}
                  </h3>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {gt.map((t) => `${formatMoney(t.paid, t.currency)} paid · ${formatMoney(t.pending, t.currency)} pending`).join("  |  ")}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="px-5 py-2.5 font-medium">Date paid</th>
                        <th className="px-3 py-2.5 font-medium">Role</th>
                        <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                        <th className="px-3 py-2.5 font-medium">Note</th>
                        {isAdmin && <th className="px-5 py-2.5" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {g.rows.map((e) => (
                        <tr key={e.id}>
                          <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{e.status === "paid" ? fmtDate(e.entryDate) : "—"}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-foreground">{roleLabel(e.role)}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums text-foreground">{formatMoney(e.amount, e.currency)}</td>
                          <td className="px-3 py-3">
                            {isAdmin ? (
                              <button onClick={() => togglePaid(e)} title={e.status === "paid" ? "Mark as pending" : "Mark as paid"}>
                                <StatusPill status={e.status} />
                              </button>
                            ) : (
                              <StatusPill status={e.status} />
                            )}
                          </td>
                          <td className="max-w-[18rem] px-3 py-3 text-muted-foreground">
                            {e.note && <p className="break-words">{e.note}</p>}
                            {e.status === "pending" && <p className="text-xs italic text-amber-400/90">{ESTIMATE_PAYOUT_NOTE}</p>}
                            {!e.note && e.status !== "pending" && "—"}
                          </td>
                          {isAdmin && (
                            <td className="whitespace-nowrap px-5 py-3 text-right">
                              <button onClick={() => setModal({ entry: e })} className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground" title="Edit">
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => remove(e)} className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-400" title="Delete">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && isAdmin && (
        <EntryModal
          memberId={memberId}
          memberName={memberName}
          entry={modal.entry}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const { emailSent, ...entry } = saved as MemberEarning & { emailSent?: boolean };
            upsert(entry);
            // emailSent is only present when a new entry was created
            if (emailSent !== undefined) {
              setNotice(emailSent ? `Saved. ${memberName.split(" ")[0]} has been emailed.` : `Saved, but the email to ${memberName.split(" ")[0]} could not be sent.`);
            }
          }}
        />
      )}
    </div>
  );
}
