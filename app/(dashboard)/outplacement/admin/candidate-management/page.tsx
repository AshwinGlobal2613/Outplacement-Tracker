"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import {
  ShieldCheck, AlertCircle, Clock, X, MessageCircle, ExternalLink,
  CheckCircle2, Circle, ChevronRight, TriangleAlert, Filter, Search,
} from "lucide-react";
import { Candidate, InvoiceStatus, CostingStatus } from "@/lib/types";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { InvoiceDateModal } from "@/components/invoice-date-modal";
import { invoiceDueDate, isInvoiceOverdue, formatInvoiceDate, invoiceSummary, formatBucketAmounts, type InvoiceBucket } from "@/lib/invoice";

const invoiceColors: Record<InvoiceStatus, string> = {
  Cleared: "bg-emerald-500/20 text-white border border-emerald-500",
  Raised: "bg-amber-500/20 text-white",
  "Not Raised": "bg-rose-500/20 text-white",
};

const costingColors: Record<CostingStatus, string> = {
  Done: "bg-emerald-500/20 text-white border border-emerald-500",
  "To be reviewed": "bg-amber-500/20 text-white",
  "Not Done": "bg-rose-500/20 text-white",
};

const INVOICE_OPTIONS: InvoiceStatus[] = ["Not Raised", "Raised", "Cleared"];
const COSTING_OPTIONS: CostingStatus[] = ["Not Done", "To be reviewed", "Done"];

const statusColorMap: Record<string, string> = {
  referred: "bg-violet-500/20 text-violet-400",
  candidate_reached: "bg-sky-500/20 text-sky-400",
  active: "bg-emerald-500/20 text-emerald-400",
  completed: "bg-blue-500/20 text-blue-400",
  declined: "bg-rose-500/20 text-rose-400",
};

const progressSteps = [
  { key: "introductorySession", label: "Introductory Session" },
  { key: "cvSessions", label: "CV Sessions" },
  { key: "linkedinProfile", label: "LinkedIn & Profile" },
  { key: "profiling", label: "Profiling (DiSC)" },
  { key: "networkingPersonalBranding", label: "Networking & Personal Branding" },
];

function getLastActionDate(c: Candidate): Date | null {
  const timestamps: number[] = [];
  for (const s of c.sessions ?? []) {
    if (s.createdAt) timestamps.push(new Date(s.createdAt).getTime());
  }
  for (const a of c.activities ?? []) {
    if (a.createdAt) timestamps.push(new Date(a.createdAt).getTime());
  }
  if (!timestamps.length) return null;
  return new Date(Math.max(...timestamps));
}

export default function CandidateManagementPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [reminderResult, setReminderResult] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Candidate | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [adminDraft, setAdminDraft] = useState("");
  const [editingAdmin, setEditingAdmin] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());
  // Asks for the invoice date when an invoice is marked Raised (or its date is edited)
  const [invoicePrompt, setInvoicePrompt] = useState<{ id: string; name: string; date: string | null } | null>(null);
  // Multi-select for bulk status changes
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkInvoicePrompt, setBulkInvoicePrompt] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Filters
  const [search,         setSearch]         = useState("");
  const [filterClient,   setFilterClient]   = useState("");
  const [filterPartner,  setFilterPartner]  = useState("");
  const [filterStatus,   setFilterStatus]   = useState("");
  const [filterLevel,    setFilterLevel]    = useState("");
  const [filterInvoice,  setFilterInvoice]  = useState("");
  const [filterCosting,  setFilterCosting]  = useState("");
  const [filterDisc,     setFilterDisc]     = useState("");
  const [filterInactive, setFilterInactive] = useState(false);
  const [filterOverdue,  setFilterOverdue]  = useState(false);
  const [showFilters,    setShowFilters]    = useState(false);

  const staleAlerts = candidates
    .filter((c) => c.status === "active" || c.status === "candidate_reached")
    .filter((c) => !dismissedAlerts.has(c.id))
    .map((c) => ({ candidate: c, lastAction: getLastActionDate(c) }))
    .filter(({ lastAction }) => lastAction && Date.now() - lastAction.getTime() > 7 * 24 * 60 * 60 * 1000)
    .sort((a, b) => (a.lastAction!.getTime() - b.lastAction!.getTime()));

  // Dynamic filter option lists
  const clients  = [...new Set(candidates.map((c) => c.clientName).filter(Boolean))].sort();
  const partners = [...new Set(candidates.map((c) => c.partner).filter(Boolean))].sort();

  // Active filter count
  const activeFilterCount = [filterClient, filterPartner, filterStatus, filterLevel, filterInvoice, filterCosting, filterDisc].filter(Boolean).length + (filterInactive ? 1 : 0) + (filterOverdue ? 1 : 0) + (search ? 1 : 0);

  // Apply all filters
  const filtered = candidates.filter((c) => {
    if (search && ![c.candidateName, c.clientName, c.partner, c.leadCoach, c.support].join(" ").toLowerCase().includes(search.toLowerCase())) return false;
    if (filterClient  && c.clientName    !== filterClient)   return false;
    if (filterPartner && c.partner       !== filterPartner)  return false;
    if (filterStatus  && c.status        !== filterStatus)   return false;
    if (filterLevel   && c.levelOfSupport !== filterLevel)   return false;
    if (filterInvoice && c.invoiceStatus !== filterInvoice)  return false;
    if (filterCosting && c.costingStatus !== filterCosting)  return false;
    if (filterDisc === "done"     && !c.discStyle)  return false;
    if (filterDisc === "not_done" &&  c.discStyle)  return false;
    if (filterOverdue && !(c.invoiceStatus === "Raised" && isInvoiceOverdue(c.invoiceDate))) return false;
    if (filterInactive) {
      const last = getLastActionDate(c);
      if (!last || Date.now() - last.getTime() <= 7 * 24 * 60 * 60 * 1000) return false;
    }
    return true;
  });

  const invoiceTotals = invoiceSummary(candidates);

  function clearFilters() {
    setSearch(""); setFilterClient(""); setFilterPartner(""); setFilterStatus("");
    setFilterLevel(""); setFilterInvoice(""); setFilterCosting(""); setFilterDisc(""); setFilterInactive(false); setFilterOverdue(false);
  }

  // Bulk actions only ever apply to rows that are currently visible
  const selectedIds = filtered.filter((c) => selected.has(c.id)).map((c) => c.id);
  const allVisibleSelected = filtered.length > 0 && selectedIds.length === filtered.length;

  function toggleSelected(id: string) {
    setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }
  function toggleAllVisible() {
    setSelected(allVisibleSelected ? new Set() : new Set(filtered.map((c) => c.id)));
  }

  async function applyBulk(patch: { invoiceStatus?: InvoiceStatus; invoiceDate?: string; costingStatus?: CostingStatus }): Promise<boolean> {
    const ids = selectedIds;
    setBulkBusy(true);
    setBulkNotice(null);
    try {
      const res = await fetch("/api/candidates/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBulkNotice({ ok: false, text: data.error ?? "Could not update the selected candidates." });
        return false;
      }
      const done = new Set<string>(data.ids ?? ids);
      setCandidates((prev) => prev.map((c) => {
        if (!done.has(c.id)) return c;
        const next = { ...c };
        if (patch.invoiceStatus) {
          next.invoiceStatus = patch.invoiceStatus;
          if (patch.invoiceStatus === "Raised") next.invoiceDate = patch.invoiceDate ?? null;
          else if (patch.invoiceStatus === "Not Raised") next.invoiceDate = null;
        }
        if (patch.costingStatus) next.costingStatus = patch.costingStatus;
        return next;
      }));
      const what = patch.invoiceStatus ? `Invoice set to ${patch.invoiceStatus}` : `Costing set to ${patch.costingStatus}`;
      setBulkNotice({ ok: true, text: `${what} for ${data.updated} candidate${data.updated === 1 ? "" : "s"}.` });
      setSelected(new Set());
      return true;
    } finally {
      setBulkBusy(false);
    }
  }

  function bulkInvoice(v: string) {
    if (!v) return;
    if (v === "Raised") { setBulkInvoicePrompt(true); return; }
    if (confirm(`Set invoice to "${v}" for ${selectedIds.length} candidate${selectedIds.length === 1 ? "" : "s"}?${v === "Not Raised" ? " This also clears their invoice dates." : ""}`)) {
      applyBulk({ invoiceStatus: v as InvoiceStatus });
    }
  }
  function bulkCosting(v: string) {
    if (!v) return;
    if (confirm(`Set costing to "${v}" for ${selectedIds.length} candidate${selectedIds.length === 1 ? "" : "s"}?`)) {
      applyBulk({ costingStatus: v as CostingStatus });
    }
  }

  useEffect(() => {
    if (status === "loading") return;
    if (!session || session.user.role !== "admin") router.push("/outplacement");
  }, [session, status, router]);

  async function load() {
    try {
      const res = await fetch("/api/candidates");
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        console.error("[load candidates]", err);
        setLoading(false);
        return;
      }
      setCandidates(await res.json());
    } catch (err) {
      console.error("[load candidates]", err);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // Close panel on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setSelectedId(null); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fetch full profile when a row is selected
  useEffect(() => {
    if (!selectedId) { setProfile(null); return; }
    setProfileLoading(true);
    fetch(`/api/candidates/${selectedId}`)
      .then((r) => r.json())
      .then((data) => { setProfile(data); setAdminDraft(data.adminNotes ?? ""); })
      .finally(() => setProfileLoading(false));
  }, [selectedId]);

  async function updateField(id: string, field: string, value: string) {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
    await fetch(`/api/candidates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  }

  // Invoice status changes: Raised needs a date first (pop-up); Not Raised clears it.
  function changeInvoiceStatus(c: Candidate, v: string) {
    if (v === c.invoiceStatus) return;
    if (v === "Raised") { setInvoicePrompt({ id: c.id, name: c.candidateName, date: c.invoiceDate ?? null }); return; }
    const invoiceDate = v === "Not Raised" ? null : c.invoiceDate ?? null;
    setCandidates((prev) => prev.map((x) => (x.id === c.id ? { ...x, invoiceStatus: v as InvoiceStatus, invoiceDate } : x)));
    fetch(`/api/candidates/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v === "Not Raised" ? { invoiceStatus: v, invoiceDate: null } : { invoiceStatus: v }),
    });
  }

  async function confirmInvoiceDate(date: string, update: string) {
    if (!invoicePrompt) return;
    const { id } = invoicePrompt;
    const res = await fetch(`/api/candidates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceStatus: "Raised", invoiceDate: date, ...(update ? { invoiceUpdate: update } : {}) }),
    });
    if (res.ok) {
      const saved = await res.json().catch(() => null);
      setCandidates((prev) => prev.map((x) => (x.id === id ? { ...x, invoiceStatus: "Raised", invoiceDate: date, invoiceUpdates: saved?.invoiceUpdates ?? x.invoiceUpdates } : x)));
      setInvoicePrompt(null);
    } else {
      alert("Could not save the invoice date. If this keeps happening, the database migration may not have been run yet.");
    }
  }

  async function saveAdminNotes() {
    if (!profile) return;
    setProfile({ ...profile, adminNotes: adminDraft });
    setEditingAdmin(false);
    await fetch(`/api/candidates/${profile.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminNotes: adminDraft }),
    });
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (session?.user?.role !== "admin") return null;

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="Candidate Management"
        description="Billing, invoicing, and program tracking — visible to admins only."
      >
        <div />
      </PageHeader>

      {bulkInvoicePrompt && (
        <InvoiceDateModal
          candidateName={`the ${selectedIds.length} selected candidate${selectedIds.length === 1 ? "" : "s"}`}
          showUpdates={false}
          onCancel={() => setBulkInvoicePrompt(false)}
          onConfirm={async (date) => {
            const ok = await applyBulk({ invoiceStatus: "Raised", invoiceDate: date });
            if (ok) setBulkInvoicePrompt(false);
          }}
        />
      )}

      {invoicePrompt && (
        <InvoiceDateModal
          candidateName={invoicePrompt.name}
          initialDate={invoicePrompt.date}
          existingUpdates={candidates.find((x) => x.id === invoicePrompt.id)?.invoiceUpdates ?? []}
          onConfirm={confirmInvoiceDate}
          onCancel={() => setInvoicePrompt(null)}
        />
      )}

      {reminderResult && (
        <div className={cn(
          "rounded-lg border px-4 py-3 text-sm",
          reminderResult.includes("sent") || reminderResult.includes("No pending")
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
            : "border-rose-500/30 bg-rose-500/10 text-rose-400"
        )}>
          {reminderResult}
        </div>
      )}

      {/* Invoice roll-up */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <InvoiceTile label="Invoiced" hint="Raised + cleared" bucket={invoiceTotals.invoiced} color="text-foreground" />
        <InvoiceTile label="Cleared" hint="Paid" bucket={invoiceTotals.cleared} color="text-emerald-400" />
        <InvoiceTile label="Outstanding" hint="Raised, not yet cleared" bucket={invoiceTotals.outstanding} color="text-amber-400" />
        <InvoiceTile
          label="Overdue"
          hint={filterOverdue ? "Showing only these — click to clear" : "Past due date — click to filter"}
          bucket={invoiceTotals.overdue}
          color="text-rose-400"
          alert={invoiceTotals.overdue.count > 0}
          active={filterOverdue}
          onClick={() => setFilterOverdue((v) => !v)}
        />
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-3 gap-3">
        <SummaryPill label="DiSC Pending" value={candidates.filter((c) => !c.discStyle).length} color="text-rose-400" icon={Clock} />
        <SummaryPill label="Invoice Not Raised" value={candidates.filter((c) => c.invoiceStatus === "Not Raised").length} color="text-amber-400" icon={AlertCircle} />
        <SummaryPill label="Costing Pending" value={candidates.filter((c) => c.costingStatus === "Not Done").length} color="text-rose-400" icon={Clock} />
      </div>

      {/* Filter bar */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Search + toggle row */}
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidates, clients, coaches…"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
            {search && <button onClick={() => setSearch("")} className="text-muted-foreground/50 hover:text-foreground transition-colors"><X className="h-3.5 w-3.5" /></button>}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
              showFilters ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
            {activeFilterCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </button>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Clear all
            </button>
          )}
        </div>

        {/* Expanded filter dropdowns */}
        {showFilters && (
          <div className="border-t border-border px-4 py-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {[
              { label: "Client",   value: filterClient,  set: setFilterClient,  opts: clients },
              { label: "Partner",  value: filterPartner, set: setFilterPartner, opts: partners },
              { label: "Status",   value: filterStatus,  set: setFilterStatus,
                opts: ["referred","active","candidate_reached","completed","declined"] },
              { label: "Level",    value: filterLevel,   set: setFilterLevel,
                opts: ["Low","Low-Mid","Mid","Mid-High","High"] },
              { label: "Invoice",  value: filterInvoice, set: setFilterInvoice,
                opts: ["Not Raised","Raised","Cleared"] },
              { label: "Costing",  value: filterCosting, set: setFilterCosting,
                opts: ["Not Done","To be reviewed","Done"] },
              { label: "DiSC",     value: filterDisc,    set: setFilterDisc,
                opts: [{ v: "done", l: "Done" }, { v: "not_done", l: "Not Done" }] as { v: string; l: string }[] },
            ].map(({ label, value, set, opts }) => (
              <div key={label} className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                <select
                  value={value}
                  onChange={(e) => (set as (v: string) => void)(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                >
                  <option value="">All</option>
                  {(opts as (string | { v: string; l: string })[]).map((o) =>
                    typeof o === "string"
                      ? <option key={o} value={o}>{o}</option>
                      : <option key={o.v} value={o.v}>{o.l}</option>
                  )}
                </select>
              </div>
            ))}
            {/* Inactive toggle */}
            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Activity</p>
              <button
                onClick={() => setFilterInactive(!filterInactive)}
                className={cn("w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors text-left",
                  filterInactive ? "border-amber-500/50 bg-amber-500/10 text-amber-400" : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {filterInactive ? "⚠ Inactive only" : "Any activity"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results count */}
      {activeFilterCount > 0 && (
        <p className="text-xs text-muted-foreground -mt-3">
          Showing <strong className="text-foreground">{filtered.length}</strong> of {candidates.length} candidates
        </p>
      )}

      {/* Inactivity alerts */}
      {staleAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-amber-500/20">
            <TriangleAlert className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="text-sm font-semibold text-amber-400">
              {staleAlerts.length} candidate{staleAlerts.length !== 1 ? "s" : ""} need attention
            </span>
            <span className="text-xs text-amber-400/60">{staleAlerts.length} no activity (7+ days)</span>
          </div>
          <div className="divide-y divide-amber-500/10">
            {staleAlerts.map(({ candidate: c, lastAction }) => {
              const daysAgo = Math.floor((Date.now() - lastAction!.getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div key={c.id} className="flex items-center gap-4 px-4 py-2.5">
                  <TriangleAlert className="h-3.5 w-3.5 text-amber-400/70 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{c.candidateName}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{c.clientName}</span>
                    <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                      {daysAgo} days inactive
                    </span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      Last action: {lastAction!.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <Link
                    href={`/outplacement/candidates/${c.id}`}
                    className="shrink-0 rounded-lg border border-amber-500/30 px-3 py-1 text-xs font-medium text-amber-400 hover:bg-amber-500/10 transition-colors"
                  >
                    View
                  </Link>
                  <button
                    onClick={() => setDismissedAlerts((prev) => new Set([...prev, c.id]))}
                    className="shrink-0 rounded p-1 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {bulkNotice && (
        <div className={cn("flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm",
          bulkNotice.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-rose-500/30 bg-rose-500/10 text-rose-400")}>
          <span>{bulkNotice.text}</span>
          <button onClick={() => setBulkNotice(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Table + slide-over */}
      <div className="relative flex gap-0 overflow-hidden rounded-xl border border-border bg-card">
        {/* Table */}
        <div className={cn("flex-1 overflow-x-auto transition-all duration-300", selectedId ? "min-w-0" : "")}>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 border-b border-primary/30 bg-primary/10 px-4 py-2.5">
              <span className="text-sm font-semibold text-primary">{selectedIds.length} selected</span>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Invoice
                <select
                  value=""
                  disabled={bulkBusy}
                  onChange={(e) => bulkInvoice(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none disabled:opacity-50"
                >
                  <option value="">Set status…</option>
                  {INVOICE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Costing
                <select
                  value=""
                  disabled={bulkBusy}
                  onChange={(e) => bulkCosting(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none disabled:opacity-50"
                >
                  <option value="">Set status…</option>
                  {COSTING_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
              {bulkBusy && <span className="text-xs text-muted-foreground">Updating…</span>}
              <button onClick={() => setSelected(new Set())} className="ml-auto text-xs font-medium text-muted-foreground hover:text-foreground">Clear selection</button>
            </div>
          )}
          <div className="flex items-center gap-2 border-b border-border bg-sidebar/50 px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">All Candidates — Admin View</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {activeFilterCount > 0 ? `${filtered.length} of ${candidates.length}` : `${candidates.length} total`}
            </span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-sidebar/30">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible candidates"
                    checked={allVisibleSelected}
                    ref={(el) => { if (el) el.indeterminate = selectedIds.length > 0 && !allVisibleSelected; }}
                    onChange={toggleAllVisible}
                    className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                  />
                </th>
                {["Candidate", "Partner", "Client", "Level", "Status", "Start Date", "End Date", "DiSC", "Invoice", "Costing", "Notes"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                ))}
                <th className="w-8 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    No candidates match the current filters.{" "}
                    <button onClick={clearFilters} className="text-primary hover:underline">Clear filters</button>
                  </td>
                </tr>
              )}
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelectedId((prev) => prev === c.id ? null : c.id)}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    selectedId === c.id
                      ? "bg-primary/10"
                      : selected.has(c.id) ? "bg-primary/5" : "hover:bg-sidebar-accent/40"
                  )}
                >
                  <td className="w-10 px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.candidateName}`}
                      checked={selected.has(c.id)}
                      onChange={() => toggleSelected(c.id)}
                      className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {staleAlerts.some(({ candidate }) => candidate.id === c.id) && (
                        <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      )}
                      <p className={cn("font-medium whitespace-nowrap transition-colors", selectedId === c.id ? "text-primary" : "text-foreground group-hover:text-primary")}>{c.candidateName}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{c.leadCoach}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">{c.partner}</td>
                  <td className="px-4 py-3 text-sm text-foreground whitespace-nowrap">{c.clientName}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-400 whitespace-nowrap">{c.levelOfSupport}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase whitespace-nowrap", statusColorMap[c.status] || "bg-muted text-muted-foreground")}>
                      {c.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {c.dateStarted ? new Date(c.dateStarted).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" }) : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {c.endDate ? new Date(c.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" }) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {c.discStyle
                      ? <span className="rounded-full bg-emerald-500/20 border border-emerald-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">Done</span>
                      : <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">Not Done</span>
                    }
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <InlineSelect value={c.invoiceStatus} options={INVOICE_OPTIONS} colorMap={invoiceColors} onChange={(v) => changeInvoiceStatus(c, v)} />
                    {c.invoiceStatus === "Raised" && (
                      c.invoiceDate ? (
                        <button
                          onClick={() => setInvoicePrompt({ id: c.id, name: c.candidateName, date: c.invoiceDate ?? null })}
                          title={`Invoiced ${formatInvoiceDate(c.invoiceDate)} — click to edit`}
                          className={cn("mt-1 block whitespace-nowrap text-left text-[11px] hover:underline", isInvoiceOverdue(c.invoiceDate) ? "font-semibold text-rose-400" : "text-muted-foreground")}
                        >
                          {isInvoiceOverdue(c.invoiceDate) ? "Overdue · due " : "Due "}{formatInvoiceDate(invoiceDueDate(c.invoiceDate)!)}
                        </button>
                      ) : (
                        <button
                          onClick={() => setInvoicePrompt({ id: c.id, name: c.candidateName, date: null })}
                          className="mt-1 block whitespace-nowrap text-left text-[11px] font-medium text-amber-400 hover:underline"
                        >
                          Add invoice date
                        </button>
                      )
                    )}
                    {c.invoiceStatus === "Cleared" && c.invoiceDate && (
                      <span className="mt-1 block whitespace-nowrap text-[11px] text-muted-foreground">Invoiced {formatInvoiceDate(c.invoiceDate)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <InlineSelect value={c.costingStatus} options={COSTING_OPTIONS} colorMap={costingColors} onChange={(v) => updateField(c.id, "costingStatus", v)} />
                  </td>
                  <td className="px-4 py-3 max-w-[160px]">
                    <p className="truncate text-xs text-muted-foreground" title={c.notes}>{c.notes || "—"}</p>
                  </td>
                  <td className="px-3 py-3">
                    <ChevronRight className={cn("h-4 w-4 transition-all", selectedId === c.id ? "text-primary rotate-90" : "text-muted-foreground/30 group-hover:text-muted-foreground")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Slide-over panel */}
        <div className={cn(
          "border-l border-border bg-card flex-shrink-0 overflow-y-auto transition-all duration-300",
          selectedId ? "w-[380px]" : "w-0 border-l-0"
        )}>
          {selectedId && (
            profileLoading || !profile ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : (
              <ProfilePanel
                profile={profile}
                adminDraft={adminDraft}
                editingAdmin={editingAdmin}
                onAdminDraftChange={setAdminDraft}
                onEditAdmin={() => setEditingAdmin(true)}
                onCancelAdmin={() => { setEditingAdmin(false); setAdminDraft(profile.adminNotes ?? ""); }}
                onSaveAdmin={saveAdminNotes}
                onClose={() => setSelectedId(null)}
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Profile Panel ─── */
function ProfilePanel({
  profile, adminDraft, editingAdmin,
  onAdminDraftChange, onEditAdmin, onCancelAdmin, onSaveAdmin, onClose,
}: {
  profile: Candidate;
  adminDraft: string;
  editingAdmin: boolean;
  onAdminDraftChange: (v: string) => void;
  onEditAdmin: () => void;
  onCancelAdmin: () => void;
  onSaveAdmin: () => void;
  onClose: () => void;
}) {
  const standardDone = [
    profile.progress?.introductorySession,
    profile.progress?.cvSessions,
    profile.progress?.linkedinProfile,
    profile.progress?.profiling,
    profile.progress?.networkingPersonalBranding,
  ].filter(Boolean).length;
  const customDone = (profile.progress?.custom ?? []).filter((m) => m.done).length;
  const done = standardDone + customDone;
  const total = 5 + (profile.progress?.custom?.length ?? 0);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 shrink-0">
        <div className="min-w-0">
          <p className="font-semibold text-foreground truncate">{profile.candidateName}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{profile.clientName} · {profile.partner}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/outplacement/candidates/${profile.id}?from=admin`}
            className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="Open full profile"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Full profile
          </Link>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

        {/* Status badges */}
        <div className="flex flex-wrap gap-2">
          <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase", {
            "bg-violet-500/20 text-violet-400": profile.status === "referred",
            "bg-sky-500/20 text-sky-400": profile.status === "candidate_reached",
            "bg-emerald-500/20 text-emerald-400": profile.status === "active",
            "bg-blue-500/20 text-blue-400": profile.status === "completed",
            "bg-rose-500/20 text-rose-400": profile.status === "declined",
          })}>
            {profile.status.replace("_", " ")}
          </span>
          {profile.levelOfSupport && (
            <span className="rounded-full bg-violet-500/20 px-2.5 py-1 text-[11px] font-semibold text-violet-400">
              {profile.levelOfSupport} Support
            </span>
          )}
          {profile.discStyle && (
            <span className="rounded-full bg-primary/20 px-2.5 py-1 text-[11px] font-semibold text-primary">
              DiSC: {profile.discStyle}
            </span>
          )}
        </div>

        {/* Key info */}
        <div className="rounded-xl border border-border bg-sidebar/30 p-4 space-y-3">
          <Row label="Lead Coach" value={profile.leadCoach} />
          <Row label="Support" value={profile.support} />
          <Row label="Duration" value={profile.duration} />
          <Row label="Start Date" value={profile.dateStarted ? new Date(profile.dateStarted).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
          <Row label="End Date" value={profile.endDate ? new Date(profile.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
          <Row label="Sessions" value={`${profile.sessionsCompleted ?? 0} completed`} />
          {profile.budget ? <Row label="Budget" value={`${profile.budgetCurrency ?? "AED"} ${profile.budget.toLocaleString()}`} /> : null}
        </div>

        {/* Contact */}
        {(profile.email || profile.whatsapp || profile.linkedin) && (
          <div className="rounded-xl border border-border bg-sidebar/30 p-4 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Contact</p>
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="flex items-center gap-2 text-xs text-primary hover:underline">
                <MessageCircle className="h-3.5 w-3.5 shrink-0" /> {profile.email}
              </a>
            )}
            {profile.whatsapp && (
              <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-green-400 hover:underline">
                <MessageCircle className="h-3.5 w-3.5 shrink-0" /> {profile.whatsapp}
              </a>
            )}
            {profile.linkedin && (
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-blue-400 hover:underline truncate">
                <ExternalLink className="h-3.5 w-3.5 shrink-0" /> LinkedIn
              </a>
            )}
          </div>
        )}

        {/* Program Progress */}
        <div className="rounded-xl border border-border bg-sidebar/30 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Program Progress</p>
            <span className="text-xs text-muted-foreground">{done}/{total} · {pct}%</span>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="space-y-1.5">
            {progressSteps.map((step) => {
              const isDone = !!profile.progress?.[step.key as keyof typeof profile.progress];
              return (
                <div key={step.key} className="flex items-center gap-2">
                  {isDone
                    ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    : <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/30" />}
                  <span className={cn("text-xs", isDone ? "text-foreground" : "text-muted-foreground")}>{step.label}</span>
                </div>
              );
            })}
            {(profile.progress?.custom ?? []).map((m) => (
              <div key={m.id} className="flex items-center gap-2">
                {m.done
                  ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  : <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/30" />}
                <span className={cn("text-xs", m.done ? "text-foreground" : "text-muted-foreground")}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        {profile.notes && (
          <div className="rounded-xl border border-border bg-sidebar/30 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Notes</p>
            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">{profile.notes}</p>
          </div>
        )}

        {/* Admin Notes */}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <span className="text-sm">🔒</span>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">Admin Notes</p>
            </div>
            {!editingAdmin && (
              <button onClick={onEditAdmin} className="text-[10px] text-amber-500/60 hover:text-amber-400 transition-colors border border-amber-500/30 rounded px-2 py-0.5">
                {profile.adminNotes ? "Edit" : "+ Add"}
              </button>
            )}
          </div>
          {editingAdmin ? (
            <div className="space-y-2">
              <textarea
                autoFocus
                value={adminDraft}
                onChange={(e) => onAdminDraftChange(e.target.value)}
                rows={4}
                placeholder="Internal notes visible only to admins…"
                className="w-full rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-amber-500/50 resize-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) onSaveAdmin();
                  if (e.key === "Escape") onCancelAdmin();
                }}
              />
              <div className="flex gap-2 justify-end">
                <button onClick={onCancelAdmin} className="rounded px-2.5 py-1 text-[10px] text-muted-foreground hover:text-foreground border border-border transition-colors">Cancel</button>
                <button onClick={onSaveAdmin} className="rounded px-2.5 py-1 text-[10px] font-semibold bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30 transition-colors">Save</button>
              </div>
            </div>
          ) : profile.adminNotes ? (
            <p className="text-xs text-amber-300/80 leading-relaxed whitespace-pre-wrap">{profile.adminNotes}</p>
          ) : (
            <p className="text-xs text-muted-foreground/40 italic">No admin notes yet.</p>
          )}
        </div>

      </div>
    </div>
  );
}

/* ─── Helpers ─── */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <span className="text-xs font-medium text-foreground text-right">{value || "—"}</span>
    </div>
  );
}

function InlineSelect<T extends string>({ value, options, colorMap, onChange }: { value: T; options: T[]; colorMap: Record<T, string>; onChange: (v: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer focus:outline-none", colorMap[value] || "bg-muted text-muted-foreground")}
    >
      {options.map((o) => <option key={o} value={o} style={{ backgroundColor: "rgba(255,255,255,0.85)", color: "black" }}>{o}</option>)}
    </select>
  );
}

function InvoiceTile({ label, hint, bucket, color, alert, active, onClick }: {
  label: string; hint: string; bucket: InvoiceBucket; color: string; alert?: boolean; active?: boolean; onClick?: () => void;
}) {
  const amounts = formatBucketAmounts(bucket);
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "rounded-xl border p-4 text-left",
        alert ? "border-rose-500/40 bg-rose-500/10" : "border-border bg-card",
        active && "ring-1 ring-rose-400",
        onClick && "transition-colors hover:border-rose-500/60"
      )}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-2xl font-bold", color)}>{bucket.count}</p>
      <p className="mt-0.5 min-h-[1rem] text-xs font-medium text-foreground/80">{amounts || "\u00a0"}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>
    </Tag>
  );
}

function SummaryPill({ label, value, color, icon: Icon }: { label: string; value: number; color: string; icon: React.ElementType }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
      <Icon className={cn("h-5 w-5", color)} />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn("text-xl font-bold", color)}>{value}</p>
      </div>
    </div>
  );
}
