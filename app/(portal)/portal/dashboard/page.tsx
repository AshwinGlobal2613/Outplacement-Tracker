"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { OnboardingWizard, type OnboardingRecord } from "@/components/portal/onboarding-wizard";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard, Compass, Briefcase, GraduationCap, UserCircle,
  FileText, Network, BookOpen, MessageSquare, CheckCircle2,
  Target, Lightbulb, Sunset, Heart, ChevronRight, ChevronDown,
  Bell, LogOut, Plus, ExternalLink, Search, List, Sparkles,
  MapPin, Building2, Calendar, Volume2, Zap, Filter, Clock,
  Loader2, AlertCircle, ChevronLeft, Globe, X, Users, Mail, Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePortalData } from "@/lib/use-portal-data";

// ─── Job Search types ─────────────────────────────────────────────────────────
type Job = {
  job_id: string;
  job_title: string;
  employer_name: string;
  employer_logo?: string;
  job_city?: string;
  job_country?: string;
  job_employment_type?: string;
  job_is_remote?: boolean;
  job_posted_at_datetime_utc?: string;
  job_description?: string;
  job_apply_link?: string;
  job_min_salary?: number;
  job_max_salary?: number;
  job_salary_currency?: string;
  job_salary_period?: string;
};

function timeAgo(dateStr?: string): string {
  if (!dateStr) return "";
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function employerInitial(name: string) {
  return name ? name[0].toUpperCase() : "?";
}

const EMPLOYER_COLORS = [
  "bg-violet-600","bg-blue-600","bg-emerald-600","bg-rose-600",
  "bg-amber-600","bg-cyan-600","bg-fuchsia-600","bg-indigo-600",
];
function employerColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return EMPLOYER_COLORS[Math.abs(h) % EMPLOYER_COLORS.length];
}

function JobSearchSection({ defaultKeyword, defaultLocation }: { defaultKeyword: string; defaultLocation: string }) {
  const [keyword, setKeyword] = useState(defaultKeyword);
  const [location, setLocation] = useState(defaultLocation);
  const [datePosted, setDatePosted] = useState("all");
  const [empType, setEmpType] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [selected, setSelected] = useState<Job | null>(null);
  const [totalPages, setTotalPages] = useState(1);

  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (kw: string, loc: string, dp: string, et: string, ro: boolean, pg: number) => {
    if (!kw.trim()) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    setError("");
    setHasSearched(true);
    try {
      const params = new URLSearchParams({
        query: kw,
        location: loc,
        date_posted: dp,
        employment_types: et,
        remote_jobs_only: ro ? "true" : "false",
        page: String(pg),
      });
      const res = await fetch(`/api/portal/jobs/search?${params.toString()}`, {
        signal: abortRef.current.signal,
      });
      if (!res.ok) { setError("Search failed. Please try again."); return; }
      const data = await res.json();
      setJobs(data.data ?? []);
      setTotalPages(data.num_pages ?? 1);
      setSelected(null);
    } catch (e: unknown) {
      if ((e as Error).name !== "AbortError") setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  function handleSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setPage(1);
    search(keyword, location, datePosted, empType, remoteOnly, 1);
  }

  function goPage(p: number) {
    setPage(p);
    search(keyword, location, datePosted, empType, remoteOnly, p);
  }

  // Auto-search on mount if we have a default keyword
  useEffect(() => {
    if (defaultKeyword) search(defaultKeyword, defaultLocation, "all", "", false, 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Job Search</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Search live jobs from LinkedIn, Indeed, Glassdoor and 50+ boards.</p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Job title, keyword, or company"
            className="w-full rounded-xl border border-border bg-card pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="relative w-56">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or country"
            className="w-full rounded-xl border border-border bg-card pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !keyword.trim()}
          className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </button>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <select value={datePosted} onChange={(e) => setDatePosted(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary">
          <option value="all">Any time</option>
          <option value="today">Today</option>
          <option value="3days">Last 3 days</option>
          <option value="week">Last week</option>
          <option value="month">Last month</option>
        </select>
        <select value={empType} onChange={(e) => setEmpType(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary">
          <option value="">All types</option>
          <option value="FULLTIME">Full-time</option>
          <option value="PARTTIME">Part-time</option>
          <option value="CONTRACTOR">Contract</option>
          <option value="INTERN">Internship</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
          <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)}
            className="rounded border-border accent-primary" />
          Remote only
        </label>
        {hasSearched && (
          <button onClick={() => { setKeyword(""); setLocation(""); setDatePosted("all"); setEmpType(""); setRemoteOnly(false); setJobs([]); setHasSearched(false); setSelected(null); }}
            className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1,2,3,4,5].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4 animate-pulse">
              <div className="flex gap-3">
                <div className="h-10 w-10 rounded-lg bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-muted" />
                  <div className="h-3 w-1/3 rounded bg-muted" />
                  <div className="h-3 w-1/4 rounded bg-muted" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Results */}
      {!loading && hasSearched && (
        <>
          {jobs.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-10 text-center">
              <p className="text-sm text-muted-foreground">No jobs found. Try different keywords or filters.</p>
            </div>
          ) : (
            <div className={cn("grid gap-4", selected ? "grid-cols-[1fr_1.4fr]" : "grid-cols-1")}>
              {/* List */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground px-1">{jobs.length} result{jobs.length !== 1 ? "s" : ""} · page {page}</p>
                {jobs.map((job) => (
                  <button key={job.job_id} onClick={() => setSelected(job)}
                    className={cn(
                      "w-full text-left rounded-xl border bg-card p-4 transition-colors hover:border-primary/40",
                      selected?.job_id === job.job_id ? "border-primary ring-1 ring-primary" : "border-border"
                    )}>
                    <div className="flex gap-3 items-start">
                      {job.employer_logo ? (
                        <img src={job.employer_logo} alt={job.employer_name} className="h-10 w-10 rounded-lg object-contain bg-white shrink-0" />
                      ) : (
                        <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0", employerColor(job.employer_name))}>
                          {employerInitial(job.employer_name)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-foreground leading-snug truncate">{job.job_title}</p>
                        <p className="text-xs text-muted-foreground truncate">{job.employer_name}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                          {(job.job_city || job.job_country) && (
                            <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                              <MapPin className="h-3 w-3" />
                              {[job.job_city, job.job_country].filter(Boolean).join(", ")}
                            </span>
                          )}
                          {job.job_is_remote && <span className="text-[10px] rounded-full bg-emerald-500/15 text-emerald-400 px-2 py-0.5 font-medium">Remote</span>}
                          {job.job_employment_type && <span className="text-[10px] rounded-full bg-primary/10 text-primary px-2 py-0.5 font-medium">{job.job_employment_type}</span>}
                          {job.job_posted_at_datetime_utc && (
                            <span className="text-[11px] text-muted-foreground/70 flex items-center gap-0.5 ml-auto">
                              <Clock className="h-3 w-3" />{timeAgo(job.job_posted_at_datetime_utc)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button onClick={() => goPage(page - 1)} disabled={page <= 1}
                      className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
                    <button onClick={() => goPage(page + 1)} disabled={page >= totalPages}
                      className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Detail panel */}
              {selected && (
                <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col sticky top-0 max-h-[calc(100vh-180px)]">
                  <div className="p-5 border-b border-border flex items-start gap-3">
                    {selected.employer_logo ? (
                      <img src={selected.employer_logo} alt={selected.employer_name} className="h-12 w-12 rounded-lg object-contain bg-white shrink-0" />
                    ) : (
                      <div className={cn("h-12 w-12 rounded-lg flex items-center justify-center text-white font-bold shrink-0", employerColor(selected.employer_name))}>
                        {employerInitial(selected.employer_name)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h2 className="font-semibold text-foreground leading-snug">{selected.job_title}</h2>
                      <p className="text-sm text-muted-foreground">{selected.employer_name}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                        {(selected.job_city || selected.job_country) && (
                          <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" />{[selected.job_city, selected.job_country].filter(Boolean).join(", ")}
                          </span>
                        )}
                        {selected.job_is_remote && <span className="text-[11px] rounded-full bg-emerald-500/15 text-emerald-400 px-2 py-0.5 font-medium">Remote</span>}
                        {selected.job_employment_type && <span className="text-[11px] rounded-full bg-primary/10 text-primary px-2 py-0.5 font-medium">{selected.job_employment_type}</span>}
                      </div>
                      {(selected.job_min_salary || selected.job_max_salary) && (
                        <p className="text-xs text-emerald-400 mt-1 font-medium">
                          {selected.job_salary_currency ?? ""} {selected.job_min_salary?.toLocaleString()} – {selected.job_max_salary?.toLocaleString()} {selected.job_salary_period ?? ""}
                        </p>
                      )}
                    </div>
                    <button onClick={() => setSelected(null)} className="shrink-0 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex gap-2 p-4 border-b border-border">
                    {selected.job_apply_link && (
                      <a href={selected.job_apply_link} target="_blank" rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                        Apply Now <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <a href={`https://www.google.com/search?q=${encodeURIComponent(selected.job_title + " " + selected.employer_name)}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                      <Globe className="h-3.5 w-3.5" /> Research
                    </a>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Job Description</h3>
                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{selected.job_description ?? "No description available."}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Empty state before search */}
      {!loading && !hasSearched && (
        <div className="rounded-xl border border-border bg-card p-12 text-center space-y-3">
          <Search className="h-10 w-10 text-muted-foreground/30 mx-auto" />
          <p className="text-sm font-medium text-foreground">Search for your next opportunity</p>
          <p className="text-xs text-muted-foreground">Enter a job title or keyword above to search live listings from LinkedIn, Indeed, Glassdoor and 50+ job boards.</p>
        </div>
      )}
    </div>
  );
}

// ─── My Jobs tracker ──────────────────────────────────────────────────────────
type JobStatus = "Saved" | "Applied" | "Interview" | "Offer" | "Closed" | "Archived";

type SavedJob = {
  id: string;
  jobTitle: string;
  company: string;
  location?: string;
  dateSaved: string;
  followUpDate?: string;
  status: JobStatus;
  applyLink?: string;
  notes?: string;
};

const STATUS_COLORS: Record<JobStatus, string> = {
  Saved:     "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Applied:   "bg-violet-500/15 text-violet-400 border-violet-500/30",
  Interview: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Offer:     "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Closed:    "bg-muted/50 text-muted-foreground border-border",
  Archived:  "bg-muted/30 text-muted-foreground/60 border-border",
};

const ALL_STATUSES: JobStatus[] = ["Saved", "Applied", "Interview", "Offer", "Closed", "Archived"];

function MyJobsSection({ onSearchClick }: { onSearchClick: () => void }) {
  const [jobs, setJobs] = usePortalData<SavedJob[]>("myJobs", []);
  const [statusFilter, setStatusFilter] = useState<JobStatus | null>(null);
  const [sortBy, setSortBy] = useState<"followUp" | "dateSaved" | "title">("followUp");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editJob, setEditJob] = useState<SavedJob | null>(null);

  // Add / edit form state
  const [form, setForm] = useState({ jobTitle: "", company: "", location: "", followUpDate: "", status: "Saved" as JobStatus, applyLink: "", notes: "" });

  function openAdd() { setForm({ jobTitle: "", company: "", location: "", followUpDate: "", status: "Saved", applyLink: "", notes: "" }); setEditJob(null); setShowAddModal(true); }
  function openEdit(job: SavedJob) { setForm({ jobTitle: job.jobTitle, company: job.company, location: job.location ?? "", followUpDate: job.followUpDate ?? "", status: job.status, applyLink: job.applyLink ?? "", notes: job.notes ?? "" }); setEditJob(job); setShowAddModal(true); }

  function saveJob() {
    if (!form.jobTitle.trim() || !form.company.trim()) return;
    if (editJob) {
      setJobs(prev => prev.map(j => j.id === editJob.id ? { ...j, ...form } : j));
    } else {
      setJobs(prev => [...prev, { id: Date.now().toString(), ...form, dateSaved: new Date().toISOString().split("T")[0] }]);
    }
    setShowAddModal(false);
  }

  function deleteJob(id: string) { setJobs(prev => prev.filter(j => j.id !== id)); }

  function downloadCSV() {
    const header = "Job Title,Company,Location,Date Saved,Follow-up Date,Status,Apply Link";
    const rows = jobs.map(j => `"${j.jobTitle}","${j.company}","${j.location ?? ""}","${j.dateSaved}","${j.followUpDate ?? ""}","${j.status}","${j.applyLink ?? ""}"`);
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "my-jobs.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = jobs
    .filter(j => statusFilter ? j.status === statusFilter : true)
    .sort((a, b) => {
      if (sortBy === "followUp") return (a.followUpDate ?? "9999") < (b.followUpDate ?? "9999") ? -1 : 1;
      if (sortBy === "dateSaved") return a.dateSaved < b.dateSaved ? 1 : -1;
      return a.jobTitle.localeCompare(b.jobTitle);
    });

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Manage <span className="text-primary">My Jobs</span></h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your saved jobs so you can track which jobs you want to apply for and which you've gotten responses from.</p>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0">Sort by:</span>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary">
            <option value="followUp">Follow-up Date</option>
            <option value="dateSaved">Date Saved</option>
            <option value="title">Job Title</option>
          </select>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button onClick={downloadCSV} disabled={jobs.length === 0}
            className="flex items-center gap-1.5 text-xs text-primary hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline transition-colors">
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Download CSV
          </button>
          <button onClick={openAdd}
            className="flex items-center gap-1.5 text-xs text-primary hover:underline transition-colors">
            <Plus className="h-3.5 w-3.5" /> Save an outside job
          </button>
        </div>
      </div>

      {/* Status filters */}
      <div className="flex flex-wrap items-center gap-2">
        {ALL_STATUSES.map(s => (
          <button key={s} onClick={() => setStatusFilter(statusFilter === s ? null : s)}
            className={cn("rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
              statusFilter === s ? STATUS_COLORS[s] : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40"
            )}>
            {s}
          </button>
        ))}
        {statusFilter && (
          <button onClick={() => setStatusFilter(null)} className="text-xs text-primary hover:underline ml-1">
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden border border-border">
        {/* Table header */}
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] bg-primary px-4 py-3 gap-4">
          {["Job Title", "Date Saved", "Follow-up", "Status", ""].map(h => (
            <span key={h} className="text-xs font-semibold text-primary-foreground uppercase tracking-wide">{h}</span>
          ))}
        </div>

        {/* Rows */}
        {filtered.length === 0 ? (
          <div className="bg-card px-4 py-16 text-center space-y-3">
            <div className="text-5xl mx-auto w-fit">🔍</div>
            <p className="text-base font-semibold text-foreground">No Saved Jobs</p>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
              When you find a job posting you want to save, click <strong>Save an outside job</strong> above or save directly from Job Search. Those jobs will appear here so you can track your applications.
            </p>
            <button onClick={onSearchClick} className="text-sm text-primary hover:underline">Start searching now.</button>
          </div>
        ) : (
          filtered.map((job, i) => (
            <div key={job.id} onClick={() => openEdit(job)} className={cn(
              "grid grid-cols-[2fr_1fr_1fr_1fr_auto] px-4 py-3.5 gap-4 items-center cursor-pointer transition-colors hover:bg-sidebar-accent",
              i % 2 === 0 ? "bg-card" : "bg-card/60"
            )}>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{job.jobTitle}</p>
                <p className="text-xs text-muted-foreground truncate">{job.company}{job.location ? ` · ${job.location}` : ""}</p>
              </div>
              <p className="text-xs text-muted-foreground">{job.dateSaved}</p>
              <p className="text-xs text-muted-foreground">{job.followUpDate || "—"}</p>
              <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium w-fit", STATUS_COLORS[job.status])}>
                {job.status}
              </span>
              <button onClick={e => { e.stopPropagation(); deleteJob(job.id); }}
                className="p-1 rounded text-muted-foreground/40 hover:text-destructive transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-sm font-semibold text-foreground">{editJob ? "Edit Job" : "Save an Outside Job"}</h2>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              {[
                { label: "Job Title *", key: "jobTitle", placeholder: "e.g. Senior Marketing Manager" },
                { label: "Company *",   key: "company",  placeholder: "e.g. Accenture" },
                { label: "Location",    key: "location", placeholder: "e.g. Dubai, UAE" },
                { label: "Apply Link",  key: "applyLink",placeholder: "https://..." },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
                  <input value={form[key as keyof typeof form] as string}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Follow-up Date</label>
                  <input type="date" value={form.followUpDate} onChange={e => setForm(f => ({ ...f, followUpDate: e.target.value }))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as JobStatus }))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
                    {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any notes about this role…" rows={2}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
              </div>
            </div>
            <div className="flex gap-2 px-6 pb-5">
              <button onClick={() => setShowAddModal(false)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                Cancel
              </button>
              <button onClick={saveJob} disabled={!form.jobTitle.trim() || !form.company.trim()}
                className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {editJob ? "Save Changes" : "Save Job"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// ─── End My Jobs tracker ───────────────────────────────────────────────────────

type NavItem = {
  id: string;
  label: string;
  Icon: React.ElementType;
  children?: { id: string; label: string }[];
};

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard",         label: "Dashboard",            Icon: LayoutDashboard },
  { id: "my-team",           label: "My Team",              Icon: Users },
  { id: "orientation",       label: "Orientation",          Icon: Compass,
    children: [
      { id: "orientation-welcome",  label: "Welcome Message" },
      { id: "orientation-action",   label: "Action Plan" },
      { id: "orientation-vera",     label: "Meet Vera" },
      { id: "orientation-resource", label: "Resource Centre" },
    ] },
  { id: "jobs",              label: "Jobs",                 Icon: Briefcase,
    children: [
      { id: "jobs-search",      label: "Job Search" },
      { id: "jobs-myjobs",      label: "My Jobs" },
      { id: "jobs-boards",      label: "Job Boards" },
      { id: "jobs-recruiters",  label: "Recruiters" },
      { id: "jobs-resources",   label: "Resource Centre" },
    ] },
  { id: "skills",            label: "Skills & Assessments", Icon: GraduationCap,
    children: [
      { id: "skills-inventory",    label: "Skills Inventory" },
      { id: "skills-assessments",  label: "Personal Assessments" },
      { id: "skills-resources",    label: "Resource Centre" },
    ] },
  { id: "personal-brand",   label: "Personal Brand",        Icon: UserCircle,
    children: [
      { id: "brand-toolkit",    label: "Marketing Toolkit" },
      { id: "brand-bio",        label: "Executive Bio" },
      { id: "brand-cover",      label: "Cover Letters" },
      { id: "brand-references", label: "References" },
      { id: "brand-samples",    label: "Samples Library" },
      { id: "brand-resources",  label: "Resource Centre" },
    ] },
  { id: "cv",               label: "CV",                    Icon: FileText,
    children: [
      { id: "cv-builder",    label: "CV Development" },
      { id: "cv-samples",    label: "Samples Library" },
      { id: "cv-resources",  label: "Resource Centre" },
    ] },
  { id: "networking",        label: "Networking",            Icon: Network,
    children: [
      { id: "networking-navigator",  label: "Network Navigator" },
      { id: "networking-social",     label: "Using Social Media" },
      { id: "networking-resources",  label: "Resource Centre" },
    ] },
  { id: "research",          label: "Research & Learning",   Icon: BookOpen,
    children: [
      { id: "research-learning",  label: "Online Learning" },
      { id: "research-company",   label: "Company Research" },
      { id: "research-industry",  label: "Industry Research" },
      { id: "research-career",    label: "Career Exploration" },
      { id: "research-resources", label: "Resource Centre" },
    ] },
  { id: "interview",         label: "Interview",             Icon: MessageSquare,
    children: [
      { id: "interview-prepare",   label: "Prepare to Interview" },
      { id: "interview-practise",  label: "Practise Interviewing" },
      { id: "interview-followup",  label: "Follow Up & Negotiation" },
      { id: "interview-samples",   label: "Samples Library" },
      { id: "interview-resources", label: "Resource Centre" },
    ] },
  { id: "onboarding",       label: "Onboarding Success",    Icon: CheckCircle2,
    children: [
      { id: "onboarding-plan",      label: "Onboarding Plan" },
      { id: "onboarding-resources", label: "Resource Centre" },
    ] },
  { id: "career-mgmt",      label: "Career Management",     Icon: Target,
    children: [
      { id: "career-transitions", label: "Career Transitions" },
      { id: "career-leadership",  label: "Leadership" },
      { id: "career-growth",      label: "Growth" },
      { id: "career-resources",   label: "Resource Centre" },
    ] },
  { id: "entrepreneurship", label: "Entrepreneurship",      Icon: Lightbulb,
    children: [
      { id: "entre-starting",    label: "Starting a Business" },
      { id: "entre-consulting",  label: "Consulting and Franchising" },
      { id: "entre-board",       label: "Board Service" },
      { id: "entre-resources",   label: "Resource Centre" },
    ] },
  { id: "retirement",       label: "Retirement",            Icon: Sunset,
    children: [
      { id: "retire-mindset",     label: "Mindset and Transition" },
      { id: "retire-purpose",     label: "Finding Purpose" },
      { id: "retire-wellbeing",   label: "Wellbeing" },
      { id: "retire-relations",   label: "Relationships" },
      { id: "retire-leisure",     label: "Leisure" },
      { id: "retire-development", label: "Personal Development" },
      { id: "retire-resources",   label: "Resource Centre" },
    ] },
  { id: "wellness",         label: "Wellness",              Icon: Heart,
    children: [
      { id: "wellness-selfcare",   label: "Self-Care" },
      { id: "wellness-mindful",    label: "Mindfulness Mastery" },
      { id: "wellness-resources",  label: "Resource Centre" },
    ] },
];

const AVATAR_COLORS = [
  "bg-rose-500", "bg-violet-500", "bg-blue-500", "bg-emerald-500",
  "bg-amber-500", "bg-cyan-500", "bg-fuchsia-500", "bg-indigo-500",
];

function avatarColor(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const PLACEHOLDER_JOBS = [
  { id: "1", title: "Senior Marketing Manager",       company: "Accenture",           location: "Dubai, UAE" },
  { id: "2", title: "Head of Business Development",   company: "KPMG Middle East",    location: "Abu Dhabi, UAE" },
  { id: "3", title: "Strategy Consultant",             company: "McKinsey & Company", location: "Riyadh, KSA" },
];

const PLACEHOLDER_INSIGHTS = [
  { id: "1", title: "Read the Market, Shape Your Strategy",       author: "Emma Collins", date: "15 Oct 2026" },
  { id: "2", title: '"Killer Skills" That Can Drain Your Career', author: "James Wright", date: "08 Oct 2026" },
  { id: "3", title: "Transferable Skills You May Be Overlooking", author: "Sara Ahmed",   date: "01 Oct 2026" },
];

type TeamMember = {
  id: string; name: string; role: "lead_coach" | "support"; email: string; phone: string | null;
  profile: {
    bio: string; timezone: string; linkedinUrl: string; yearsExperience: number | null;
    specialisations: string[]; industries: string[]; qualifications: string[]; languages: string[];
  };
};

function TeamChips({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((i) => <span key={i} className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-foreground">{i}</span>)}
      </div>
    </div>
  );
}

// The candidate's own coaching team, with how to reach them.
function MyTeamSection() {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/portal/team", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setTeam(d.team ?? []))
      .catch(() => setError(true));
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-xl font-light text-foreground">Meet <span className="font-bold">Your Team</span></h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
          These are the people supporting you through your programme. Reach out to them directly at any time.
        </p>
      </div>

      {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">We couldn&apos;t load your team right now. Please try again shortly.</p>}
      {!error && team === null && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      {team && team.length === 0 && (
        <p className="rounded-xl border border-border bg-card px-5 py-6 text-sm text-muted-foreground">
          Your team hasn&apos;t been assigned yet. You&apos;ll see them here as soon as they are.
        </p>
      )}

      {team?.map((m) => {
        const initials = m.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
        return (
          <div key={m.id} className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white", avatarColor(m.name))}>{initials}</div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-foreground">{m.name}</h3>
                <span className="mt-1 inline-block rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  {m.role === "lead_coach" ? "Lead Coach" : "Support"}
                </span>
                {(m.profile.yearsExperience || m.profile.timezone) && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {[m.profile.yearsExperience ? `${m.profile.yearsExperience} years' experience` : "", m.profile.timezone ? `Timezone: ${m.profile.timezone}` : ""].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
            </div>

            {m.profile.bio && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{m.profile.bio}</p>}

            <div className="grid gap-3 sm:grid-cols-2">
              <TeamChips label="Specialisations" items={m.profile.specialisations} />
              <TeamChips label="Industries" items={m.profile.industries} />
              <TeamChips label="Qualifications" items={m.profile.qualifications} />
              <TeamChips label="Languages" items={m.profile.languages} />
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              {m.email && (
                <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                  <Mail className="h-3.5 w-3.5" /> {m.email}
                </a>
              )}
              {m.phone && (
                <a href={`tel:${m.phone.replace(/\s+/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-sidebar-accent transition-colors">
                  <Phone className="h-3.5 w-3.5" /> {m.phone}
                </a>
              )}
              {/^https?:\/\//i.test(m.profile.linkedinUrl) && (
                <a href={m.profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-sidebar-accent transition-colors">
                  <ExternalLink className="h-3.5 w-3.5" /> LinkedIn
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WelcomeMessage({ fullName, goal, bio, jobTitle, location }: { fullName: string; goal: string; bio?: string; jobTitle?: string; location?: string }) {
  return (
    <div className="flex gap-5 items-start py-2">

      {/* Left column: Section 1 + Section 1.1 */}
      <div className="flex-1 min-w-0 space-y-5">
        {/* Section 1 — hero greeting */}
        <div className="rounded-2xl border border-primary/20 bg-primary/5 px-8 py-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary/60 mb-2">Welcome</p>
          <h1 className="text-2xl font-bold text-foreground leading-snug">
            Hello {fullName},
          </h1>
          <h2 className="text-xl font-semibold text-primary mt-1">Welcome to Altius</h2>
        </div>

        {/* Section 1.1 — programme overview */}
        <div className="rounded-2xl border border-border bg-card px-8 py-7 space-y-4">
          <p className="text-[15px] text-foreground leading-relaxed">
            Your Altius career transition programme includes access to our career management platform
            with resources on CV development, developing your personal brand, interview preparation,
            networking and more. We know career transitions can be stressful and knowing where you are
            heading tricky.
          </p>
          <p className="text-[15px] text-foreground leading-relaxed">
            Successful career transitions are more than just crafting a great CV and applying for jobs;
            it&apos;s acknowledging how a transition impacts other aspects of a person&apos;s life and
            well-being. For this reason, we&apos;ve included wellness resources to support you on your
            journey and to a range of tools and resources at your fingertips.
          </p>
          <p className="text-[15px] text-foreground leading-relaxed">
            <span className="font-semibold text-primary">Altius</span> is your personal career
            management tool designed to help you achieve your next move, whatever the situation.
          </p>
          <div className="rounded-xl border border-primary/20 bg-primary/5 px-5 py-4">
            <p className="text-[14px] text-foreground leading-relaxed">
              Based on what you have shared with us during onboarding, you are interested in{" "}
              <span className="font-semibold text-primary">{goal}</span>. We want to help you do that.
            </p>
          </div>
        </div>
      </div>

      {/* Right column: Section 2 + info cards */}
      <div className="flex-1 min-w-0 space-y-5">

        {/* Section 2 — goals text (restored) */}
        <div className="rounded-2xl border border-border bg-card px-8 py-7 space-y-4">
          <h3 className="text-base font-semibold text-foreground">
            Here are the other insights you shared with us about your goals and motivations:
          </h3>
          <div className="rounded-xl border border-border bg-sidebar-accent/40 px-5 py-4 space-y-3">
            <p className="text-[14px] text-foreground leading-relaxed">
              You indicated you are interested in{" "}
              <span className="font-semibold text-primary">{goal}</span>
              {jobTitle ? (
                <>, with a focus on{" "}<span className="font-semibold text-primary">{jobTitle}</span></>
              ) : null}
              . We are confident you can achieve this goal, and we&apos;re here to support you.
            </p>
            {bio && (
              <p className="text-[13px] text-muted-foreground leading-relaxed italic border-t border-border/60 pt-3">
                &ldquo;{bio}&rdquo;
              </p>
            )}
          </div>
        </div>

        {/* Info cards — Transition Goal, Location, Timeline, Goals & Motivations */}
        <div className="rounded-2xl border border-border bg-card px-8 py-7">
          <div className="grid grid-cols-2 grid-rows-2 gap-3">

            {/* Transition Goal */}
            <div className="rounded-xl border border-border bg-sidebar-accent/30 px-4 py-4 flex min-h-[108px] items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Transition Goal:</p>
                <p className="text-sm text-foreground font-medium capitalize leading-snug">
                  {goal || "Not set"}
                </p>
                <button className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors text-left">
                  Update Your Transition Goal
                </button>
              </div>
              <Briefcase className="h-7 w-7 shrink-0 text-primary/50 mt-0.5" />
            </div>

            {/* Location */}
            <div className="rounded-xl border border-border bg-sidebar-accent/30 px-4 py-4 flex min-h-[108px] items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Location:</p>
                {location ? (
                  <p className="text-sm text-foreground font-medium leading-snug">{location}</p>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Not specified</p>
                )}
                <button className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors text-left">
                  Update Your Desired Location
                </button>
              </div>
              <MapPin className="h-7 w-7 shrink-0 text-primary/50 mt-0.5" />
            </div>

            {/* Timeline */}
            <div className="rounded-xl border border-border bg-sidebar-accent/30 px-4 py-4 flex min-h-[108px] items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Timeline:</p>
                <p className="text-sm text-foreground font-medium leading-snug">No set timeline</p>
                <button className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors text-left">
                  Update Your Desired Timeline
                </button>
              </div>
              <Calendar className="h-7 w-7 shrink-0 text-primary/50 mt-0.5" />
            </div>

            {/* Goals and Motivations */}
            <div className="rounded-xl border border-border bg-sidebar-accent/30 px-4 py-4 flex min-h-[108px] items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Goals and Motivations:</p>
                {bio ? (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{bio}</p>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Not provided</p>
                )}
                <button className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors text-left">
                  View Your Goals
                </button>
              </div>
              <UserCircle className="h-7 w-7 shrink-0 text-primary/50 mt-0.5" />
            </div>

          </div>
        </div>

        {/* Closing message card */}
        <div className="rounded-2xl border border-border bg-card px-8 py-7 flex gap-8 items-start">
          <div className="flex-1 min-w-0 space-y-4">
            <p className="text-[14px] text-foreground leading-relaxed">
              Thank you for sharing this important background with us. Whenever you want to change your
              settings or update your preferences,{" "}
              <span className="text-primary underline underline-offset-2 cursor-pointer hover:text-primary/80 transition-colors">
                please visit your profile page
              </span>{" "}
              so that we can continue to offer you resources that align with and match your career goals.
              We&apos;ve also prepared a{" "}
              <span className="text-primary underline underline-offset-2 cursor-pointer hover:text-primary/80 transition-colors">
                Help Centre
              </span>{" "}
              that can answer some frequently asked questions, and you can of course always{" "}
              <span className="text-primary underline underline-offset-2 cursor-pointer hover:text-primary/80 transition-colors">
                share feedback with us here
              </span>
              .
            </p>
            <p className="text-[14px] text-foreground leading-relaxed">
              Additionally, to further help you achieve your goal, we&apos;ve built your custom{" "}
              <span className="text-primary underline underline-offset-2 cursor-pointer hover:text-primary/80 transition-colors">
                Action Plan
              </span>{" "}
              designed to give you the right guidance at the right time during your career transition. If
              you find you want to skip a resource or mark it as completed, you can do that at any time
              and your progress tracker will automatically advance.
            </p>
            <p className="text-[14px] text-foreground leading-relaxed">
              Finally, before you dive into your career transition, we want to remind you that we
              understand the challenges of finding yourself in an unexpected career transition. Stay
              positive — we are here to support you, and we hope you see{" "}
              <span className="font-semibold text-primary">Altius</span> as your career transition home.
            </p>
            <div className="pt-1 space-y-0.5">
              <p className="text-[14px] text-foreground">Very Sincerely,</p>
              <p className="text-[14px] font-semibold text-foreground">The Entire Altius Team</p>
            </div>
          </div>

          {/* Decorative illustration */}
          <div className="shrink-0 w-36 h-36 flex items-center justify-center opacity-70">
            <svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              {/* Ground */}
              <ellipse cx="70" cy="118" rx="58" ry="16" fill="hsl(var(--primary)/0.12)" />
              {/* Sand/path */}
              <ellipse cx="70" cy="116" rx="42" ry="10" fill="hsl(var(--primary)/0.08)" />
              {/* Tree left */}
              <rect x="22" y="68" width="6" height="28" rx="2" fill="hsl(var(--primary)/0.35)" />
              <polygon points="25,30 10,72 40,72" fill="hsl(var(--primary)/0.55)" />
              <polygon points="25,18 12,52 38,52" fill="hsl(var(--primary)/0.7)" />
              {/* Tree right */}
              <rect x="102" y="60" width="8" height="36" rx="2" fill="hsl(var(--primary)/0.35)" />
              <polygon points="106,22 88,66 124,66" fill="hsl(var(--primary)/0.55)" />
              <polygon points="106,10 90,46 122,46" fill="hsl(var(--primary)/0.7)" />
              {/* Person sitting */}
              <circle cx="68" cy="78" r="7" fill="hsl(var(--foreground)/0.8)" />
              <path d="M61 86 Q60 100 65 108 Q68 112 72 108 Q76 102 74 92" stroke="hsl(var(--foreground)/0.8)" strokeWidth="4" strokeLinecap="round" fill="none" />
              {/* Arm reaching up */}
              <path d="M64 90 Q55 78 60 68" stroke="hsl(var(--foreground)/0.8)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              {/* Sun */}
              <circle cx="108" cy="32" r="8" fill="hsl(var(--primary)/0.6)" />
              <circle cx="108" cy="32" r="5" fill="hsl(var(--primary)/0.9)" />
            </svg>
          </div>
        </div>

      </div>

    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <svg width="88" height="88" className="rotate-[-90deg]">
      <circle cx="44" cy="44" r={r} fill="none" stroke="currentColor" strokeWidth="7" className="text-border" />
      <circle
        cx="44" cy="44" r={r} fill="none" stroke="currentColor" strokeWidth="7"
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        className="text-primary transition-all duration-700"
      />
    </svg>
  );
}

function Sidebar({ activeId, onSelect, goalLabel }: { activeId: string; onSelect: (id: string) => void; goalLabel: string }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function toggle(id: string) {
    setExpanded((p) => ({ ...p, [id]: !p[id] }));
  }

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-border bg-card">
      {/* Goal card */}
      <div className="mx-3 mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-primary/70 mb-1">Your Goal</p>
        <p className="text-xs font-semibold text-foreground leading-snug capitalize">{goalLabel}</p>
        <button className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
          View Action Plan <ChevronRight className="h-3 w-3" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 mt-1">
        <ul className="space-y-px">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id || item.children?.some((c) => c.id === activeId);
            const isOpen = expanded[item.id];
            const hasChildren = !!item.children?.length;

            return (
              <li key={item.id}>
                <button
                  onClick={() => { hasChildren ? toggle(item.id) : onSelect(item.id); }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-all",
                    isActive && !hasChildren
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                  )}
                >
                  <item.Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {hasChildren && (
                    isOpen
                      ? <ChevronDown className="h-3 w-3 shrink-0 opacity-50" />
                      : <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
                  )}
                </button>

                {hasChildren && isOpen && (
                  <ul className="ml-7 mt-0.5 space-y-px">
                    {item.children!.map((child) => (
                      <li key={child.id}>
                        <button
                          onClick={() => onSelect(child.id)}
                          className={cn(
                            "w-full rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition-all",
                            activeId === child.id
                              ? "text-primary font-semibold"
                              : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                          )}
                        >
                          {child.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Sign out */}
      <div className="border-t border-border p-2">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

export default function CandidateDashboard() {
  const { data: session } = useSession();
  const [activeNav, setActiveNav] = useState("dashboard");
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const [dontShowAgain, setDontShowAgain, tpwReady] = usePortalData<boolean>("tpwAccepted", false);

  const fullName = session?.user?.name || "there";
  const firstName = fullName.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const quote = "A robust professional network can open doors to mentorship, collaboration, and new career opportunities.";

  const GOAL_LABELS: Record<string, string> = {
    "new-role":      "finding a new role",
    "career-change": "changing careers",
    "own-business":  "working for yourself",
    "retirement":    "transitioning to retirement",
  };

  // Saved to the candidate's account (not the browser), so it follows them to any device.
  const [onboardingData, setOnboardingData, onboardingReady] = usePortalData<OnboardingRecord | null>("onboarding", null);
  const [legacyChecked, setLegacyChecked] = useState(false);

  // Stable key: prefer user id, fall back to email (used for the old browser-only copies below)
  const candidateKey = session?.user?.id || session?.user?.email || "";

  // One-time move of answers an earlier version kept only in this browser.
  useEffect(() => {
    if (!candidateKey || !onboardingReady || !tpwReady) return;
    try {
      if (!onboardingData) {
        const done = localStorage.getItem(`elevate_onboarded_${candidateKey}`);
        const raw = localStorage.getItem(`elevate_onboarding_${candidateKey}`);
        if (done || raw) {
          const old = raw ? JSON.parse(raw) : {};
          setOnboardingData({
            completed: true, goal: old.goal ?? "", lastRole: "", experienceLevel: "", upskilling: "",
            notificationPref: "standard", jobTitle: old.jobTitle ?? "", location: old.location ?? "",
            industry: old.industry ?? "", timezone: "", linkedin: "", bio: old.bio ?? "", cvFileName: "",
          });
        }
      }
      if (!dontShowAgain && localStorage.getItem("altius-tpw-accepted") === "true") setDontShowAgain(true);
    } catch { /* ignore */ }
    setLegacyChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateKey, onboardingReady, tpwReady]);

  const showOnboarding = onboardingReady && legacyChecked && !onboardingData?.completed;

  function handleOnboardingComplete(record: OnboardingRecord) {
    setOnboardingData(record);
  }

  const goalLabel = onboardingData?.goal ? (GOAL_LABELS[onboardingData.goal] ?? onboardingData.goal) : "landing a similar job";
  const candidateGoal = goalLabel;

  // ── Vera chat state ──────────────────────────────────────────────
  const [veraMessages, setVeraMessages] = useState<Array<{role: "user"|"assistant"; content: string}>>([]);
  const [veraInput, setVeraInput] = useState("");
  const [veraLoading, setVeraLoading] = useState(false);
  const [actionPlan, setActionPlan] = usePortalData<{ completed: string[]; skipped: string[] }>("actionPlan", { completed: [], skipped: [] });
  const completedTasks = new Set(actionPlan.completed);
  const skippedTasks = new Set(actionPlan.skipped);
  function completeTask(id: string) {
    setActionPlan(p => ({ completed: [...p.completed.filter(x => x !== id), id], skipped: p.skipped.filter(x => x !== id) }));
  }
  function skipTask(id: string) {
    setActionPlan(p => ({ completed: p.completed.filter(x => x !== id), skipped: [...p.skipped.filter(x => x !== id), id] }));
  }
  function undoTask(id: string) {
    setActionPlan(p => ({ completed: p.completed.filter(x => x !== id), skipped: p.skipped.filter(x => x !== id) }));
  }

  async function sendVeraMessage(text: string) {
    if (!text.trim() || veraLoading) return;
    const userMsg: { role: "user" | "assistant"; content: string } = { role: "user", content: text.trim() };
    setVeraMessages(prev => [...prev, userMsg]);
    setVeraInput("");
    setVeraLoading(true);
    try {
      const context = onboardingData
        ? `Candidate goal: ${goalLabel}. Target role: ${onboardingData.jobTitle || "not specified"}. Location: ${onboardingData.location || "not specified"}.`
        : undefined;
      const res = await fetch("/api/portal/vera/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...veraMessages, userMsg], candidateContext: context }),
      });
      const data = await res.json();
      setVeraMessages(prev => [...prev, { role: "assistant" as const, content: data.reply ?? "I'm sorry, I couldn't respond right now." }]);
    } catch {
      setVeraMessages(prev => [...prev, { role: "assistant" as const, content: "I'm having trouble connecting right now. Please try again shortly." }]);
    } finally {
      setVeraLoading(false);
    }
  }

  // Show onboarding wizard overlay for new candidates
  if (showOnboarding && candidateKey) {
    return (
      <OnboardingWizard
        candidateName={fullName}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  if (activeNav === "my-team") {
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <MyTeamSection />
      </div>
    );
  }

  if (activeNav === "jobs-search") {
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto">
          <JobSearchSection defaultKeyword={onboardingData?.jobTitle || ""} defaultLocation={onboardingData?.location || ""} />
        </div>
      </div>
    );
  }

  // ── Jobs sub-sections ──────────────────────────────────────────────────────
  const JOB_BOARDS = [
    { name: "LinkedIn Jobs",    url: "https://www.linkedin.com/jobs/",          desc: "The world's largest professional network job board." },
    { name: "Indeed",           url: "https://www.indeed.com/",                 desc: "Search millions of jobs from thousands of company websites." },
    { name: "Glassdoor",        url: "https://www.glassdoor.com/Job/",          desc: "Find jobs with salary transparency and company reviews." },
    { name: "Reed",             url: "https://www.reed.co.uk/",                 desc: "UK's largest job site with 250,000+ live vacancies." },
    { name: "Totaljobs",        url: "https://www.totaljobs.com/",              desc: "One of the UK's leading job boards." },
    { name: "CV-Library",       url: "https://www.cv-library.co.uk/",           desc: "UK job board with millions of registered candidates." },
    { name: "Bayt",             url: "https://www.bayt.com/",                   desc: "The Middle East's leading job site." },
    { name: "GulfTalent",       url: "https://www.gulftalent.com/",             desc: "Premier job site for professionals in the Gulf region." },
    { name: "Naukri Gulf",      url: "https://www.naukrigulf.com/",             desc: "Largest Gulf-focused job board with 50,000+ vacancies." },
    { name: "eFinancialCareers",url: "https://www.efinancialcareers.com/",      desc: "Global financial services job board." },
    { name: "Jobsite",          url: "https://www.jobsite.co.uk/",              desc: "UK job board covering all industries." },
    { name: "CWJobs",           url: "https://www.cwjobs.co.uk/",               desc: "UK's leading tech and IT job board." },
  ];

  const RECRUITERS = [
    { name: "Michael Page",    url: "https://www.michaelpage.com/",         speciality: "Executive & professional recruitment, all sectors" },
    { name: "Robert Half",     url: "https://www.roberthalf.com/",          speciality: "Finance, tech, legal, HR, and marketing" },
    { name: "Hays",            url: "https://www.hays.com/",                speciality: "Global specialist recruitment across 20+ sectors" },
    { name: "Spencer Stuart",  url: "https://www.spencerstuart.com/",       speciality: "C-suite and board-level executive search" },
    { name: "Korn Ferry",      url: "https://www.kornferry.com/",           speciality: "Executive search and leadership consulting" },
    { name: "Egon Zehnder",    url: "https://www.egonzehnder.com/",         speciality: "Senior executive and board-level search" },
    { name: "Bayt Recruiter",  url: "https://www.bayt.com/",                speciality: "MENA region specialist roles" },
    { name: "Gulf Recruiter",  url: "https://www.gulftalent.com/",          speciality: "GCC and Middle East professional placements" },
    { name: "Antal International", url: "https://www.antal.com/",           speciality: "Mid to senior-level roles, global network" },
    { name: "Marks Sattin",    url: "https://www.markssattin.co.uk/",       speciality: "Finance and accounting specialists" },
  ];

  if (activeNav === "jobs-myjobs") {
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto">
          <MyJobsSection onSearchClick={() => setActiveNav("jobs-search")} />
        </div>
      </div>
    );
  }

  if (["jobs-boards", "jobs-recruiters", "jobs-resources"].includes(activeNav)) {
    const titles: Record<string, string> = {
      "jobs-boards":     "Job Boards",
      "jobs-recruiters": "Recruiters",
      "jobs-resources":  "Resource Centre",
    };
    const descriptions: Record<string, string> = {
      "jobs-boards":     "Browse curated job boards relevant to your industry and location.",
      "jobs-recruiters": "Connect with specialist recruiters who can open doors.",
      "jobs-resources":  "Templates, guides, and tools to support your job search.",
    };

    return (
      <>
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h1 className="text-xl font-bold text-foreground">{titles[activeNav]}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{descriptions[activeNav]}</p>
          </div>

          {/* ── My Jobs ── rendered separately below ── */}

          {/* ── Job Boards ── */}
          {activeNav === "jobs-boards" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {JOB_BOARDS.map((board) => (
                <button
                  key={board.name}
                  onClick={() => {
                    if (dontShowAgain) {
                      window.open(board.url, "_blank", "noopener,noreferrer");
                    } else {
                      setPendingUrl(board.url);
                    }
                  }}
                  className="group rounded-xl border border-border bg-card p-5 hover:border-primary/40 transition-colors space-y-1.5 text-left w-full"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{board.name}</p>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-primary transition-colors" />
                  </div>
                  <p className="text-xs text-muted-foreground leading-snug">{board.desc}</p>
                </button>
              ))}
            </div>
          )}

          {/* ── Recruiters ── */}
          {activeNav === "jobs-recruiters" && (
            <div className="space-y-5">
              {/* Intro text */}
              <div className="space-y-2 text-sm text-muted-foreground leading-relaxed max-w-4xl">
                <p>Recruiters can be valuable intermediaries during your job search by providing access to opportunities that may not be posted on traditional job boards and insights about your target industry or company. Partnering with a recruiter requires you to invest energy in locating a firm that specialises in your industry and career level. As you conduct research to identify your target recruiters pay close attention to what type of placements they do — permanent or temporary — as well as the industries and career levels that are the focus of their placements. Aligning your goals with the recruiter&apos;s will ensure a productive partnership.</p>
                <p>The resources below will help you target recruiters for your search. With the MENA Recruiter and Staffing Agency Search function you can easily build a list of target recruiters as you view them in the platform and follow-up later.</p>
              </div>

              {/* Card 1 — MENA Recruiter Search */}
              <div className="flex overflow-hidden rounded-2xl border border-border bg-card/60">
                <div className="flex-1 p-6 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Search className="h-5 w-5 text-primary shrink-0" />
                    <h3 className="text-base font-semibold text-primary">MENA Recruiter and Staffing Agency Search</h3>
                  </div>
                  <p className="text-sm text-primary/80 leading-relaxed">
                    Search our curated directory of executive recruiters and staffing agencies across the Middle East and North Africa region by firm type and industry specialisation to find the right fit for you. Whether you are seeking expertise in placement in finance, technology, construction, oil &amp; gas or one of the many other industries in our list, you will be able to find firm websites as well as recruiter contact information to get started connecting.
                  </p>
                  <button
                    className="mt-1 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background hover:bg-foreground/80 transition-colors opacity-50 cursor-not-allowed"
                    disabled
                  >
                    Search MENA Recruiters — Coming Soon
                  </button>
                </div>
                <div className="w-48 shrink-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <div className="p-6 text-center space-y-1">
                    <Network className="h-10 w-10 text-primary/40 mx-auto" />
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">MENA Region</p>
                  </div>
                </div>
              </div>

              {/* Card 2 — My Recruiters */}
              <div className="flex overflow-hidden rounded-2xl border border-border bg-card/60">
                <div className="flex-1 p-6 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Plus className="h-5 w-5 text-primary shrink-0" />
                    <h3 className="text-base font-semibold text-primary">My Recruiters</h3>
                  </div>
                  <p className="text-sm text-primary/80 leading-relaxed">
                    Create a list of the recruiter contacts you want to target. As you make connections, keep track of the CV version you&apos;ve shared with them along with notes and guidance they have provided to you. Any follow-up dates you add here will automatically populate into your dashboard reminders to help keep you on track.
                  </p>
                  <button
                    className="mt-1 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background hover:bg-foreground/80 transition-colors opacity-50 cursor-not-allowed"
                    disabled
                  >
                    My Recruiters — Coming Soon
                  </button>
                </div>
                <div className="w-48 shrink-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <div className="p-6 text-center space-y-1">
                    <Briefcase className="h-10 w-10 text-primary/40 mx-auto" />
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">Track Contacts</p>
                  </div>
                </div>
              </div>

              {/* Card 3 — Recruiter Introduction Scripts */}
              <div className="flex overflow-hidden rounded-2xl border border-border bg-card/60">
                <div className="flex-1 p-6 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="h-5 w-5 text-primary shrink-0" />
                    <h3 className="text-base font-semibold text-primary">Recruiter Introduction Scripts</h3>
                  </div>
                  <p className="text-sm text-primary/80 leading-relaxed">
                    A professional introduction is critical to catching a recruiter&apos;s eye when you begin reaching out. Review the sample scripts provided below or use our AI assistant, Vera, to help you create your custom script.
                  </p>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <button
                      className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background hover:bg-foreground/80 transition-colors opacity-50 cursor-not-allowed"
                      disabled
                    >
                      Create Introduction — Coming Soon
                    </button>
                    <button className="text-sm text-primary hover:underline opacity-50 cursor-not-allowed flex items-center gap-1" disabled>
                      View Sample Scripts <MessageSquare className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="w-48 shrink-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <div className="p-6 text-center space-y-1">
                    <FileText className="h-10 w-10 text-primary/40 mx-auto" />
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">Scripts</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Resource Centre ── */}
          {activeNav === "jobs-resources" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { title: "CV Writing Guide",             desc: "Step-by-step guide to writing a CV that gets interviews.",        icon: "📄" },
                { title: "Cover Letter Templates",       desc: "Customisable templates for different industries and seniority levels.", icon: "✉️" },
                { title: "LinkedIn Optimisation",        desc: "How to make your LinkedIn profile stand out to recruiters.",       icon: "🔗" },
                { title: "Job Application Tracker",      desc: "Template to manage and track all your applications in one place.", icon: "📊" },
                { title: "Salary Research Guide",        desc: "How to research market rates and negotiate your package.",         icon: "💷" },
                { title: "Networking Email Templates",   desc: "Scripts for reaching out to contacts and recruiters.",             icon: "🤝" },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-border bg-card p-5 space-y-2">
                  <div className="text-2xl">{item.icon}</div>
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground leading-snug">{item.desc}</p>
                  <button className="mt-1 text-xs text-primary hover:underline opacity-50 cursor-not-allowed" disabled>
                    Download — Coming Soon
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Third-Party Disclaimer Modal ── */}
      {pendingUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPendingUrl(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-semibold text-foreground">Links to Third-Party Websites</h2>
              <button
                onClick={() => setPendingUrl(null)}
                className="shrink-0 rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground/80">
                Please be aware that you are about to leave the Altius platform and be directed to a third-party website. Global Management Consultants has no control over the accuracy, legality, reliability, content, privacy practices or security of third-party websites. Links to third-party websites are provided for convenience only and do not constitute our endorsement of such websites.
              </p>
              <p>
                If you decide to access any third-party website from the Altius platform, you agree that you do so at your own risk and that Global Management Consultants is not responsible or liable for the consequences of your interactions with that website. We encourage you to familiarise yourself with the privacy and security practices of any linked third-party websites before providing any personal data.
              </p>
            </div>
            <p className="text-sm font-medium text-foreground">Do you wish to continue?</p>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => {
                  setDontShowAgain(e.target.checked);
                }}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-primary cursor-pointer"
              />
              <span className="text-xs text-muted-foreground leading-relaxed">
                Check this box if you understand and accept the risks of linking to third-party websites and do not want to see this notice again.
              </span>
            </label>
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => {
                  window.open(pendingUrl, "_blank", "noopener,noreferrer");
                  setPendingUrl(null);
                }}
                className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                YES
              </button>
              <button
                onClick={() => setPendingUrl(null)}
                className="rounded-xl border border-border bg-card px-5 py-2 text-sm font-semibold text-foreground hover:bg-sidebar-accent transition-colors"
              >
                NO
              </button>
            </div>
          </div>
        </div>
      )}
      </>
    );
  }
  // ── End Jobs sub-sections ───────────────────────────────────────────────────

  if (activeNav === "skills-assessments") {
    const assessments = [
      {
        id: "preferences",
        title: "Personal Preferences",
        desc: "This interactive assessment will analyse your values, interests and personality to identify career paths, industries, and work environments that may be a good fit for your personal preferences.",
        btnLabel: "Start Personal Preferences",
        accentLabel: "Preferences",
        Icon: Heart,
      },
      {
        id: "temperament",
        title: "Temperament Assessment",
        desc: "Your temperament identifies your natural approach to life and the conditions in which you are most comfortable. Understanding your temperament as well as the traits and qualities that come with it will serve you well in all aspects of your career.",
        btnLabel: "Start Temperament",
        accentLabel: "Temperament",
        Icon: Sparkles,
      },
      {
        id: "values",
        title: "Values Assessment",
        desc: "Your values shape the environments where you excel and the kinds of people you enjoy being around. Assess your top values and keep these in mind as you evaluate corporate culture and leadership at target organisations.",
        btnLabel: "Start Values",
        accentLabel: "Values",
        Icon: Target,
      },
    ];

    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 max-w-4xl space-y-6">

          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-xl font-light text-foreground">
              Identify Your <span className="font-bold">Personal Preferences</span>
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
              Your personality, interests, temperament, and values all affect your career preferences. Use the assessments below to identify the preferences that are inherent to who you are and learn ways to apply them to your career choices.
            </p>
          </div>

          {/* Assessment cards */}
          {assessments.map(({ id, title, desc, btnLabel, accentLabel, Icon }) => (
            <div key={id} className="flex overflow-hidden rounded-2xl border border-border bg-primary/5">
              <div className="flex-1 p-6 space-y-3">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="text-base font-semibold text-primary">{title}</h3>
                </div>
                <p className="text-sm text-primary/80 leading-relaxed">{desc}</p>
                <button
                  className="mt-1 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors opacity-50 cursor-not-allowed"
                  disabled
                >
                  {btnLabel} — Coming Soon
                </button>
              </div>
              <div className="w-52 shrink-0 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center rounded-r-2xl">
                <div className="p-6 text-center space-y-2">
                  <Icon className="h-12 w-12 text-primary/30 mx-auto" />
                  <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">{accentLabel}</p>
                </div>
              </div>
            </div>
          ))}

        </div>
      </div>
    );
  }

  if (activeNav === "skills-inventory") {
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 max-w-4xl space-y-8">

          {/* ── Section 1: Map Your Skills Inventory ── */}
          <div className="space-y-3">
            <h1 className="text-xl font-light text-foreground">
              Map Your <span className="font-bold">Skills Inventory</span>
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
              Understanding your current skills inventory and identifying opportunities for growth are critical to your career search success. Use the Skills Gap Exercise to evaluate where you are today and create a plan to enhance your skills in the future.
            </p>
            <button
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors opacity-50 cursor-not-allowed"
              disabled
            >
              Start the Skills Gaps Assessment — Coming Soon
            </button>
          </div>

          <div className="border-t border-border" />

          {/* ── Section 2: Complete Skills Assessments ── */}
          <div className="space-y-3">
            <h2 className="text-xl font-light text-foreground">
              Complete <span className="font-bold">Skills Assessments</span>
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
              Remember your skills inventory encompasses both hard and soft skills — be sure to assess both! With your key strengths in mind you can craft a compelling pitch, tailor your CV to highlight your skills, and prepare engaging stories for your interviews.
            </p>
          </div>

          {/* ── Skills Gap Assessment Card ── */}
          <div className="flex overflow-hidden rounded-2xl border border-border bg-primary/5">
            <div className="flex-1 p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <Lightbulb className="h-5 w-5 text-primary shrink-0" />
                <h3 className="text-base font-semibold text-primary">Skills Gap Assessment</h3>
              </div>
              <p className="text-sm text-primary/80 leading-relaxed">
                This assessment will help you identify and rank your professional skills so that you can compare your skills to any career.
              </p>
              <button
                className="mt-1 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors opacity-50 cursor-not-allowed"
                disabled
              >
                Start Skills Gap — Coming Soon
              </button>
            </div>
            <div className="w-52 shrink-0 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center rounded-r-2xl">
              <div className="p-6 text-center space-y-2">
                <Target className="h-12 w-12 text-primary/30 mx-auto" />
                <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">Skills Analysis</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  }

  if (activeNav === "orientation-welcome") {
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            <WelcomeMessage fullName={fullName} goal={candidateGoal} bio={onboardingData?.bio} jobTitle={onboardingData?.jobTitle} location={onboardingData?.location} />
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // ── ACTION PLAN ───────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  if (activeNav === "orientation-action") {
    const phases = [
      { label: "Day 1", color: "emerald" as const, tasks: [
        { id: "a1", title: "Review Your Welcome Message", desc: "Read through your personalised welcome and understand how Altius will support your transition.", type: "Reading" },
        { id: "a2", title: "Set Up Your Candidate Profile", desc: "Add your photo, contact details, and key career history to your candidate profile.", type: "Exercise" },
        { id: "a3", title: "Meet Vera — Your AI Career Coach", desc: "Introduce yourself to Vera and ask her anything about your career transition.", type: "Tool" },
        { id: "a4", title: "Explore the Platform", desc: "Take a quick tour of the sections most relevant to your transition goal.", type: "Reading" },
        { id: "a5", title: "Confirm Your Transition Goal", desc: "Review and confirm your primary goal and desired timeline.", type: "Exercise" },
      ]},
      { label: "Week 1", color: "blue" as const, tasks: [
        { id: "b1", title: "Complete Your Skills Inventory", desc: "Map your hard and soft skills to identify your strengths and development areas.", type: "Exercise" },
        { id: "b2", title: `Research Target Roles${onboardingData?.jobTitle ? ` — ${onboardingData.jobTitle}` : ""}`, desc: "Explore job descriptions for your target role and note recurring requirements.", type: "Tool" },
        { id: "b3", title: "Draft or Update Your CV", desc: "Begin the CV development process using our structured CV builder.", type: "Exercise" },
        { id: "b4", title: "Build Your Target Company List", desc: "Identify 10–15 target employers in your industry and region.", type: "Exercise" },
        { id: "b5", title: "Complete a Personal Assessment", desc: "Take one personal assessment to deepen your self-awareness.", type: "Tool" },
      ]},
      { label: "Week 2", color: "violet" as const, tasks: [
        { id: "c1", title: "Optimise Your LinkedIn Profile", desc: "Apply our personal branding guide to make your LinkedIn profile stand out to recruiters.", type: "Reading" },
        { id: "c2", title: "Start Networking", desc: "Reconnect with 5 key contacts and build your networking strategy using the Network Navigator.", type: "Exercise" },
        { id: "c3", title: "Recruiter Outreach", desc: "Identify 3 specialist recruiters in your field and send professional introductions.", type: "Exercise" },
        { id: "c4", title: "Start Interview Preparation", desc: "Review core interview frameworks and practise your 60-second introduction pitch.", type: "Reading" },
        { id: "c5", title: "Set Your Weekly Job Search Routine", desc: "Block dedicated time in your calendar for job search activities each day.", type: "Tool" },
      ]},
    ];
    const colorMap: Record<"emerald"|"blue"|"violet", { badge: string; border: string; fill: string }> = {
      emerald: { badge: "bg-emerald-500/15 text-emerald-400", border: "border-emerald-500/30", fill: "bg-emerald-500" },
      blue:    { badge: "bg-blue-500/15 text-blue-400",       border: "border-blue-500/30",    fill: "bg-blue-500" },
      violet:  { badge: "bg-violet-500/15 text-violet-400",   border: "border-violet-500/30",  fill: "bg-violet-500" },
    };
    const typeBadge: Record<string, string> = {
      Reading: "bg-muted text-muted-foreground", Exercise: "bg-primary/10 text-primary", Tool: "bg-amber-500/15 text-amber-400",
    };
    const totalTasks = phases.reduce((s, p) => s + p.tasks.length, 0);
    const pct = Math.round((completedTasks.size / totalTasks) * 100);
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 max-w-5xl space-y-6">
          <div className="flex items-start gap-6">
            <div className="flex-1 space-y-1">
              <h1 className="text-xl font-bold text-foreground">Your Action Plan</h1>
              <p className="text-sm text-muted-foreground">A personalised roadmap built around your goal: <span className="text-primary font-medium capitalize">{candidateGoal}</span>.</p>
            </div>
            <div className="relative flex items-center justify-center shrink-0">
              <ProgressRing pct={pct} />
              <span className="absolute text-[14px] font-bold text-foreground">{pct}%</span>
            </div>
          </div>
          {phases.map((phase) => {
            const c = colorMap[phase.color];
            return (
              <div key={phase.label} className={cn("rounded-2xl border bg-card overflow-hidden", c.border)}>
                <div className={cn("px-5 py-3 border-b", c.border)}>
                  <span className={cn("text-xs font-semibold uppercase tracking-wide rounded-full px-3 py-1", c.badge)}>{phase.label}</span>
                </div>
                <div className="divide-y divide-border">
                  {phase.tasks.map((task) => {
                    const done = completedTasks.has(task.id);
                    const skipped = skippedTasks.has(task.id);
                    return (
                      <div key={task.id} className={cn("flex items-start gap-4 px-5 py-4 transition-opacity", (done || skipped) && "opacity-50")}>
                        <div className={cn("mt-1 h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors", done ? `${c.fill} border-transparent` : "border-border bg-card")}>
                          {done && <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={cn("text-sm font-medium", (done || skipped) ? "line-through text-muted-foreground" : "text-foreground")}>{task.title}</p>
                            <span className={cn("text-[10px] font-medium rounded-full px-2 py-0.5", typeBadge[task.type])}>{task.type}</span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{task.desc}</p>
                        </div>
                        {!done && !skipped ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button onClick={() => completeTask(task.id)}
                              className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/20 transition-colors">
                              Complete
                            </button>
                            <button onClick={() => skipTask(task.id)}
                              className="rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                              Skip
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => undoTask(task.id)}
                            className="shrink-0 text-[11px] text-muted-foreground/50 hover:text-muted-foreground transition-colors">
                            Undo
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // ── MEET VERA ─────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  if (activeNav === "orientation-vera") {
    const SUGGESTED = [
      "Help me write a professional summary for my CV",
      "What are the top interview questions for my target role?",
      "How should I explain my reason for leaving my last job?",
      "Give me a 60-second elevator pitch template",
      "How do I approach a recruiter on LinkedIn?",
    ];
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="border-b border-border px-6 py-4 flex items-center gap-3 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-[15px] font-bold text-foreground">Meet Vera</h1>
              <p className="text-xs text-muted-foreground">Your AI career transition assistant, powered by Altius</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs text-muted-foreground">Online</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {veraMessages.length === 0 && (
              <div className="space-y-6">
                <div className="max-w-2xl mx-auto rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center space-y-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 mx-auto">
                    <Sparkles className="h-7 w-7 text-primary" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">Hello, I&apos;m Vera</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
                    Your AI-powered career transition coach. I can help you craft your CV, prepare for interviews, build your personal brand, and navigate the MENA job market. What can I help you with today?
                  </p>
                </div>
                <div className="max-w-2xl mx-auto space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide text-center">Suggested prompts</p>
                  <div className="grid grid-cols-1 gap-2">
                    {SUGGESTED.map((s) => (
                      <button key={s} onClick={() => sendVeraMessage(s)}
                        className="w-full text-left rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {veraMessages.map((msg, i) => (
              <div key={i} className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
                {msg.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 mt-0.5">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div className={cn("max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                  msg.role === "user" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border text-foreground rounded-tl-sm"
                )}>
                  {msg.content}
                </div>
              </div>
            ))}
            {veraLoading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 mt-0.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-border p-4 shrink-0">
            <form onSubmit={(e) => { e.preventDefault(); sendVeraMessage(veraInput); }} className="flex gap-2">
              <input value={veraInput} onChange={(e) => setVeraInput(e.target.value)}
                placeholder="Ask Vera anything about your career transition…"
                disabled={veraLoading}
                className="flex-1 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60" />
              <button type="submit" disabled={!veraInput.trim() || veraLoading}
                className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-1.5">
                {veraLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
              </button>
            </form>
            <p className="text-[10px] text-muted-foreground/50 mt-2 text-center">
              Vera is an AI assistant. Always verify important information with a qualified professional.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // ── RESOURCE CENTRES ──────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  type RCItem = { title: string; tag: string; min: number; excerpt: string };
  type RCData = { heading: string; desc: string; items: RCItem[] };
  const RESOURCE_ARTICLES: Record<string, RCData> = {
    "orientation-resource": { heading: "Orientation Resource Centre", desc: "Guides and articles to help you get started on your transition journey.", items: [
      { title: "How to Get the Most From Your Altius Programme", tag: "Platform Guide", min: 5, excerpt: "A step-by-step walkthrough of the platform features designed to accelerate your career transition." },
      { title: "Setting Your Career Transition Goal", tag: "Goal Setting", min: 7, excerpt: "Learn how to frame a clear, achievable transition goal that keeps you motivated and on track." },
      { title: "The Psychology of Career Change", tag: "Mindset", min: 8, excerpt: "Understanding the emotional stages of a career transition helps you stay resilient and focused." },
      { title: "Getting Started with Vera — Your AI Career Coach", tag: "Vera Guide", min: 4, excerpt: "Tips for getting the most out of your AI assistant, from CV feedback to interview prep." },
      { title: "Your First 30 Days: A Structured Approach", tag: "Planning", min: 10, excerpt: "A practical framework for the first month of your job search to build momentum quickly." },
      { title: "Managing Stress During a Career Transition", tag: "Wellbeing", min: 6, excerpt: "Evidence-based techniques to maintain your mental health and energy throughout your search." },
    ]},
    "skills-resources": { heading: "Skills & Assessments Resource Centre", desc: "Tools and articles to help you identify, articulate, and develop your skills.", items: [
      { title: "Identifying Your Transferable Skills", tag: "Skills", min: 7, excerpt: "How to recognise and communicate skills that are valuable across industries and roles." },
      { title: "Hard Skills vs Soft Skills: Why Both Matter", tag: "Skills", min: 5, excerpt: "The importance of balancing technical expertise with interpersonal and leadership capabilities." },
      { title: "Closing Your Skills Gap: A Practical Guide", tag: "Development", min: 9, excerpt: "How to prioritise and address skills gaps through targeted learning and development." },
      { title: "Top Online Learning Platforms for Professionals", tag: "Learning", min: 6, excerpt: "An overview of Coursera, LinkedIn Learning, edX, and other platforms for upskilling." },
      { title: "Competency Frameworks Explained", tag: "Assessment", min: 8, excerpt: "Understanding competency-based frameworks and how to use them in your job search." },
      { title: "How to Demonstrate Skills in Interviews", tag: "Interview Prep", min: 5, excerpt: "Turning your skills inventory into compelling interview stories using the STAR method." },
    ]},
    "brand-resources": { heading: "Personal Brand Resource Centre", desc: "Build a compelling professional identity that resonates with your target employers.", items: [
      { title: "What Is a Personal Brand and Why Does It Matter?", tag: "Foundations", min: 6, excerpt: "Understanding how your visible professional identity affects your career opportunities." },
      { title: "Crafting Your LinkedIn Headline and Summary", tag: "LinkedIn", min: 7, excerpt: "Step-by-step guidance for writing a profile that attracts recruiters and hiring managers." },
      { title: "The 60-Second Elevator Pitch Formula", tag: "Pitching", min: 5, excerpt: "How to introduce yourself confidently and memorably in networking situations." },
      { title: "Managing Your Online Presence", tag: "Digital Brand", min: 8, excerpt: "Auditing and curating your digital footprint across LinkedIn, Google, and social platforms." },
      { title: "Building Thought Leadership on LinkedIn", tag: "Content", min: 9, excerpt: "How posting and engaging on LinkedIn can accelerate your visibility in target industries." },
      { title: "Personal Brand for Senior Executives", tag: "Executive", min: 10, excerpt: "Advanced strategies for C-suite professionals positioning themselves for board and leadership roles." },
    ]},
    "cv-resources": { heading: "CV Resource Centre", desc: "Expert guidance on writing a CV that gets you interviews.", items: [
      { title: "The Anatomy of a High-Impact CV", tag: "CV Writing", min: 8, excerpt: "A breakdown of every CV section and what hiring managers are really looking for." },
      { title: "Writing Achievement Statements That Land Interviews", tag: "Achievements", min: 7, excerpt: "How to quantify your impact and frame accomplishments with the Problem-Action-Result model." },
      { title: "ATS Optimisation: Getting Past the Robots", tag: "ATS", min: 6, excerpt: "How applicant tracking systems work and how to format your CV to pass screening filters." },
      { title: "CV Formats for the Gulf Region", tag: "MENA", min: 5, excerpt: "Understanding regional expectations for CV length, photo, and personal information." },
      { title: "Common CV Mistakes and How to Fix Them", tag: "Mistakes", min: 5, excerpt: "The 10 most common CV errors that cause applications to be rejected immediately." },
      { title: "One-Page CV vs Full CV: When to Use Each", tag: "Format", min: 4, excerpt: "Guidance on when a brief executive profile works better than a comprehensive career history." },
    ]},
    "networking-resources": { heading: "Networking Resource Centre", desc: "Build and leverage your network to open doors to new opportunities.", items: [
      { title: "The Art of Networking Without Feeling Awkward", tag: "Foundations", min: 7, excerpt: "Practical frameworks for building genuine professional relationships and asking for help." },
      { title: "LinkedIn Networking: Quality Over Quantity", tag: "LinkedIn", min: 6, excerpt: "How to build a targeted network rather than simply accumulating connections." },
      { title: "How to Request and Run an Informational Interview", tag: "Outreach", min: 8, excerpt: "A script-based guide to arranging conversations with people in your target roles." },
      { title: "Networking at Events and Conferences", tag: "In-Person", min: 5, excerpt: "Tips for making the most of professional gatherings in the Gulf region and beyond." },
      { title: "Follow-Up Email Templates for Networking", tag: "Templates", min: 4, excerpt: "Five ready-to-use email templates for staying in touch after a networking conversation." },
      { title: "Building a Networking Target List", tag: "Strategy", min: 6, excerpt: "How to systematically identify and approach the right contacts for your transition." },
    ]},
    "research-resources": { heading: "Research & Learning Resource Centre", desc: "Develop the knowledge and insights to position yourself as a top candidate.", items: [
      { title: "How to Research a Company in 30 Minutes", tag: "Company Research", min: 6, excerpt: "A checklist for quickly gathering the most important facts about any potential employer." },
      { title: "Understanding MENA Industry Trends in 2026", tag: "Industry", min: 10, excerpt: "Key sectors driving growth in the Gulf — technology, infrastructure, finance, and healthcare." },
      { title: "Using LinkedIn for Market Intelligence", tag: "Research Tools", min: 5, excerpt: "How to use LinkedIn's company pages, alumni networks, and posting activity for insights." },
      { title: "Setting Up a News & Trends Monitoring System", tag: "Media", min: 4, excerpt: "Using Google Alerts, news aggregators, and industry publications to stay informed." },
      { title: "Career Exploration: Mapping Adjacent Opportunities", tag: "Exploration", min: 8, excerpt: "A structured approach to discovering new roles and sectors that fit your skills and interests." },
      { title: "Best Online Learning Resources for MENA Professionals", tag: "Learning", min: 7, excerpt: "Platform-by-platform guide to online courses, certifications, and micro-credentials." },
    ]},
    "interview-resources": { heading: "Interview Resource Centre", desc: "Prepare, practise, and perform at your best in every interview.", items: [
      { title: "The Complete Interview Preparation Checklist", tag: "Preparation", min: 8, excerpt: "Everything you need to research, prepare, and practise before any job interview." },
      { title: "Mastering the STAR Interview Method", tag: "Technique", min: 7, excerpt: "How to structure compelling, evidence-based answers to competency interview questions." },
      { title: "50 Questions to Ask at the End of Your Interview", tag: "Questions", min: 5, excerpt: "Thoughtful questions that show curiosity, preparation, and strategic thinking." },
      { title: "Virtual Interview Best Practices", tag: "Video", min: 5, excerpt: "Technical setup, lighting, eye contact, and professional presence for online interviews." },
      { title: "Salary Negotiation: A Step-by-Step Guide", tag: "Negotiation", min: 9, excerpt: "How to research market rates, make the first move, and handle counter-offers with confidence." },
      { title: "Post-Interview Follow-Up: What to Do and When", tag: "Follow-Up", min: 4, excerpt: "Timing, tone, and templates for thank-you notes and follow-up emails after an interview." },
    ]},
    "onboarding-resources": { heading: "Onboarding Success Resource Centre", desc: "Set yourself up for success in your new role from day one.", items: [
      { title: "Your First 90 Days: A Complete Guide", tag: "Onboarding", min: 10, excerpt: "A framework for building relationships, demonstrating value, and exceeding expectations quickly." },
      { title: "Building Key Relationships in a New Role", tag: "Relationships", min: 7, excerpt: "How to map stakeholders, build allies, and navigate the political landscape of a new organisation." },
      { title: "Managing Up: Working Effectively With Your Manager", tag: "Management", min: 6, excerpt: "Strategies for understanding expectations, communicating proactively, and delivering results." },
      { title: "Your First Week Checklist", tag: "Quick Start", min: 4, excerpt: "Prioritised actions for making a strong first impression and setting up for long-term success." },
      { title: "Understanding Corporate Culture", tag: "Culture", min: 8, excerpt: "How to read an organisation's unwritten rules and adapt your approach accordingly." },
      { title: "Remote and Hybrid Onboarding Challenges", tag: "Remote Work", min: 6, excerpt: "Special strategies for building relationships and visibility when you're not always in the office." },
    ]},
    "career-resources": { heading: "Career Management Resource Centre", desc: "Strategies for navigating, growing, and sustaining your career long-term.", items: [
      { title: "How to Plan a Successful Career Change", tag: "Transitions", min: 10, excerpt: "A structured approach to pivoting your career while leveraging your existing experience." },
      { title: "Developing Your Leadership Presence", tag: "Leadership", min: 8, excerpt: "How senior professionals can project confidence, credibility, and strategic vision." },
      { title: "Building a Career Growth Plan", tag: "Growth", min: 7, excerpt: "Setting development goals, identifying sponsors, and creating accountability for advancement." },
      { title: "Managing Your Career Portfolio", tag: "Portfolio", min: 5, excerpt: "How to document your achievements, build a career portfolio, and prepare for future moves." },
      { title: "Professional Development in the Digital Age", tag: "Development", min: 6, excerpt: "Blending formal learning, mentoring, and self-directed development for continuous growth." },
      { title: "Managing Up, Across, and Down", tag: "Politics", min: 7, excerpt: "Advanced strategies for navigating complex organisational relationships at a senior level." },
    ]},
    "entre-resources": { heading: "Entrepreneurship Resource Centre", desc: "Tools and insights for starting, growing, or advising businesses in MENA and beyond.", items: [
      { title: "Starting a Business in the UAE: A Practical Guide", tag: "MENA Business", min: 10, excerpt: "Legal structures, licensing, free zones, and costs for launching a business in the UAE." },
      { title: "Independent Consulting: From Employee to Advisor", tag: "Consulting", min: 8, excerpt: "How to position yourself, find clients, structure engagements, and set your rates." },
      { title: "Franchise Opportunities in the Gulf Region", tag: "Franchising", min: 7, excerpt: "An overview of franchise sectors and due diligence for evaluating a franchise investment." },
      { title: "Board Directorship: What You Need to Know", tag: "Board Service", min: 9, excerpt: "Requirements, responsibilities, and how to position yourself for a non-executive director role." },
      { title: "Business Planning Essentials", tag: "Planning", min: 6, excerpt: "The key components of a credible business plan for investors, partners, or personal clarity." },
      { title: "Funding Options for Gulf Region Entrepreneurs", tag: "Funding", min: 7, excerpt: "An overview of venture capital, angel investment, government grants, and bootstrapping in MENA." },
    ]},
    "retire-resources": { heading: "Retirement Resource Centre", desc: "Guides for navigating the transition to a fulfilling, purposeful retirement.", items: [
      { title: "The Retirement Transition: What to Expect", tag: "Transition", min: 8, excerpt: "A realistic look at the emotional and practical challenges of moving from career to retirement." },
      { title: "Finding Purpose Beyond Your Career", tag: "Purpose", min: 7, excerpt: "Research-backed strategies for maintaining identity, meaning, and contribution after retiring." },
      { title: "Wellbeing in Retirement: A Holistic Approach", tag: "Wellbeing", min: 6, excerpt: "Physical, mental, and social wellbeing practices that support a healthy, happy retirement." },
      { title: "Maintaining Professional Networks in Retirement", tag: "Connections", min: 5, excerpt: "How to stay connected, relevant, and engaged with your professional community." },
      { title: "Volunteer and Advisory Opportunities for Retirees", tag: "Giving Back", min: 7, excerpt: "How to contribute expertise through board roles, mentoring, NGOs, and advisory positions." },
      { title: "Financial Planning for Retirement in the Gulf", tag: "Finance", min: 9, excerpt: "Overview of retirement savings, healthcare, housing, and estate planning considerations." },
    ]},
    "wellness-resources": { heading: "Wellness Resource Centre", desc: "Tools and guidance for maintaining your health and wellbeing during your transition.", items: [
      { title: "Managing Job Search Stress and Anxiety", tag: "Stress", min: 7, excerpt: "Practical coping strategies for the emotional ups and downs of a career transition." },
      { title: "Mindfulness Basics: A Starter Guide", tag: "Mindfulness", min: 5, excerpt: "Simple mindfulness practices you can build into your daily job search routine." },
      { title: "Maintaining Your Routine During a Career Transition", tag: "Routine", min: 6, excerpt: "How structure and routine support mental health and productivity during uncertain times." },
      { title: "Building Your Support Network", tag: "Support", min: 5, excerpt: "Identifying and nurturing the relationships that will sustain you through your transition." },
      { title: "Resilience: Bouncing Back from Rejection", tag: "Resilience", min: 8, excerpt: "Evidence-based techniques for maintaining motivation and perspective when faced with setbacks." },
      { title: "Work-Life Integration During a Career Transition", tag: "Balance", min: 6, excerpt: "How to carve out time for self-care, family, and rest while actively job searching." },
    ]},
  };

  if (RESOURCE_ARTICLES[activeNav]) {
    const { heading, desc, items } = RESOURCE_ARTICLES[activeNav];
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h1 className="text-xl font-bold text-foreground">{heading}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{desc}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((article) => (
              <div key={article.title} className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-primary/10 text-primary text-[10px] font-semibold uppercase tracking-wide px-2.5 py-0.5">{article.tag}</span>
                  <span className="text-[11px] text-muted-foreground/60 flex items-center gap-1"><Clock className="h-3 w-3" />{article.min} min</span>
                </div>
                <p className="text-[13px] font-semibold text-foreground leading-snug flex-1">{article.title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{article.excerpt}</p>
                <button className="mt-auto flex items-center gap-1 text-xs text-primary hover:underline opacity-50 cursor-not-allowed" disabled>
                  Read Article — Coming Soon <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // ── FEATURE PAGES (data-driven) ───────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  type FPageCard = { id: string; Icon: React.ElementType; heading: string; body: string; accentLabel: string; btnLabel: string };
  type FPage = { title: string; intro: string; cards: FPageCard[] };
  const FEATURE_PAGES: Record<string, FPage> = {
    "brand-toolkit": { title: "Marketing Toolkit", intro: "Build the core marketing documents that communicate who you are professionally.", cards: [
      { id: "brand-stmt", Icon: Sparkles, heading: "Personal Brand Statement", body: "Craft a compelling personal brand statement that captures your unique value proposition in 2–3 sentences. Use Vera to workshop your statement until it perfectly reflects your strengths.", accentLabel: "Brand", btnLabel: "Build Your Brand Statement" },
      { id: "pitch", Icon: Volume2, heading: "Elevator Pitch Builder", body: "Develop and rehearse a compelling 60-second introduction for networking events, recruiter calls, and informal interviews. Practice makes perfect — record and review with Vera.", accentLabel: "Pitch", btnLabel: "Create Your Pitch" },
      { id: "reason", Icon: MessageSquare, heading: "Reason for Leaving", body: "Craft a confident, professional explanation for your career transition that is honest, positive, and forward-looking. Never be caught off guard by this common interview question.", accentLabel: "Narrative", btnLabel: "Write Your Narrative" },
    ]},
    "brand-bio": { title: "Executive Bio", intro: "Your executive bio is a powerful document for networking events, conference programmes, and board nominations.", cards: [
      { id: "bio-write", Icon: FileText, heading: "How to Write an Executive Bio", body: "A step-by-step course covering structure, tone, length, and what to include at different career levels. Includes both short-form (100 words) and long-form (300 words) formats.", accentLabel: "Guide", btnLabel: "Start the Bio Course" },
      { id: "bio-samples", Icon: BookOpen, heading: "Sample Executive Bios", body: "Browse a curated library of sample executive bios across industries including finance, technology, consulting, and operations. Use these as inspiration for your own.", accentLabel: "Samples", btnLabel: "Browse Sample Bios" },
    ]},
    "brand-cover": { title: "Cover Letters", intro: "Compelling cover letters open doors — especially in markets where they are still expected.", cards: [
      { id: "cover-vera", Icon: Sparkles, heading: "Cover Letter Builder with Vera", body: "Tell Vera the role you're applying for and your key experience, and she'll generate a tailored cover letter draft in seconds. Edit and refine until it's exactly right.", accentLabel: "AI Builder", btnLabel: "Build with Vera" },
      { id: "cover-course", Icon: BookOpen, heading: "Cover Letter Short Course", body: "Learn how to write cover letters that get read — covering structure, tone, common mistakes, and industry-specific variations.", accentLabel: "Course", btnLabel: "Take the Course" },
      { id: "cover-saved", Icon: FileText, heading: "My Saved Letters", body: "Store and manage your customised cover letters for different roles and industries. Access, edit, and download them any time.", accentLabel: "Library", btnLabel: "My Cover Letters" },
    ]},
    "brand-references": { title: "References", intro: "Strong references can be the deciding factor in a competitive hiring process.", cards: [
      { id: "ref-tracker", Icon: Network, heading: "References Tracker", body: "Build and manage your list of professional references. Track who you've briefed, when you last spoke, and what roles they've supported you for.", accentLabel: "Tracker", btnLabel: "Manage My References" },
      { id: "ref-scripts", Icon: MessageSquare, heading: "Reference Request Scripts", body: "Sample emails and conversation starters for asking colleagues and managers to serve as references. Includes tips for briefing them on key talking points.", accentLabel: "Scripts", btnLabel: "View Scripts" },
    ]},
    "brand-samples": { title: "Personal Brand Samples Library", intro: "Browse a curated library of executive bios, LinkedIn summaries, and pitch scripts across industries.", cards: [
      { id: "samples-brand", Icon: BookOpen, heading: "Brand Document Library", body: "Explore examples of personal brand statements, executive bios, elevator pitches, and LinkedIn profiles from senior professionals across finance, consulting, technology, and operations.", accentLabel: "Library", btnLabel: "Browse Library" },
    ]},
    "cv-builder": { title: "CV Development", intro: "Build a CV that clearly communicates your value and passes every screening process.", cards: [
      { id: "cv-create", Icon: FileText, heading: "CV Builder", body: "Create a professional CV using our guided builder. Add your work history, education, achievements, and skills — then export as a polished, ATS-friendly document.", accentLabel: "Builder", btnLabel: "Start Building My CV" },
      { id: "cv-accomplish", Icon: Zap, heading: "Accomplishment Statements", body: "Transform your job responsibilities into powerful achievement statements. Our structured approach helps you quantify your impact using the Problem-Action-Result framework.", accentLabel: "Achievements", btnLabel: "Build My Statements" },
      { id: "cv-quiz", Icon: CheckCircle2, heading: "CV Readiness Quiz", body: "Before applying, run your CV through our readiness quiz to identify gaps, inconsistencies, and opportunities to strengthen your presentation.", accentLabel: "Quiz", btnLabel: "Take the Quiz" },
    ]},
    "cv-samples": { title: "CV Samples Library", intro: "Browse professionally crafted CV samples across a range of seniority levels and industries.", cards: [
      { id: "cv-samples-lib", Icon: BookOpen, heading: "CV Samples by Industry & Level", body: "Explore a curated collection of CV samples for finance, marketing, technology, consulting, HR, and operations professionals — from manager to C-suite level.", accentLabel: "Library", btnLabel: "Browse CV Samples" },
    ]},
    "networking-navigator": { title: "Network Navigator", intro: "Build and leverage your professional network strategically to access the hidden job market.", cards: [
      { id: "net-prefs", Icon: Target, heading: "Networking Preferences Assessment", body: "Understand your natural networking style — whether you prefer one-to-one coffee meetings, industry events, or online outreach — and build a strategy that works for you.", accentLabel: "Assessment", btnLabel: "Start Assessment" },
      { id: "net-brief", Icon: FileText, heading: "Networking Brief Builder", body: "Create a concise networking brief — a one-pager summarising who you are, what you're looking for, and how your contacts can help. Perfect for sharing at events or via email.", accentLabel: "Brief", btnLabel: "Build My Brief" },
      { id: "net-tracker", Icon: Network, heading: "Connections Tracker", body: "Track your outreach efforts — who you've contacted, when you spoke, what was discussed, and your follow-up plans. Keep your network warm and organised.", accentLabel: "Tracker", btnLabel: "Open Tracker" },
    ]},
    "networking-social": { title: "Using Social Media", intro: "Use LinkedIn and other platforms strategically to build your visibility and attract opportunities.", cards: [
      { id: "linkedin-strat", Icon: Globe, heading: "LinkedIn Strategy Guide", body: "A comprehensive guide to optimising your LinkedIn presence — from your headline and summary to posting strategy, engagement, and inbound lead generation.", accentLabel: "LinkedIn", btnLabel: "Read the Guide" },
      { id: "social-guide", Icon: Network, heading: "Social Media for Professionals", body: "Beyond LinkedIn — how to use Twitter/X, industry forums, and niche platforms to build your professional profile and stay visible in your target industry.", accentLabel: "Social Media", btnLabel: "Explore Guide" },
    ]},
    "research-learning": { title: "Online Learning", intro: "Stay competitive by continuously developing your skills through curated online learning resources.", cards: [
      { id: "learn-platforms", Icon: BookOpen, heading: "Top Learning Platforms", body: "An overview of Coursera, LinkedIn Learning, edX, Udemy, and industry-specific platforms. We highlight the most relevant courses for professionals in MENA markets.", accentLabel: "Platforms", btnLabel: "Explore Platforms" },
      { id: "learn-path", Icon: Target, heading: "Learning Path Builder", body: "Create a personalised learning plan based on your skills gaps and career goals. Set milestones and track your progress toward new qualifications and certifications.", accentLabel: "Learning Path", btnLabel: "Build My Path" },
    ]},
    "research-company": { title: "Company Research", intro: "Know more about your target employers than any other candidate in the room.", cards: [
      { id: "co-research", Icon: Search, heading: "Company Research Tool", body: "Access our structured company research framework to gather intelligence on culture, financials, leadership, strategy, and recent news before applying or interviewing.", accentLabel: "Research", btnLabel: "Start Research" },
      { id: "co-list", Icon: List, heading: "My Target Companies", body: "Build and manage your list of target employers. Add notes, track your outreach, and monitor company news to stay informed and ready.", accentLabel: "Target List", btnLabel: "Build My List" },
    ]},
    "research-industry": { title: "Industry Research", intro: "Develop deep industry knowledge to position yourself as a credible, informed candidate.", cards: [
      { id: "ind-insights", Icon: BookOpen, heading: "Industry Insights Hub", body: "Curated reports and articles on key MENA industries — including banking & finance, consulting, technology, infrastructure, and healthcare — to keep you informed.", accentLabel: "Insights", btnLabel: "Explore Insights" },
      { id: "ind-trends", Icon: Zap, heading: "Trend Tracker", body: "Set up a personalised news feed monitoring your target industries. Stay ahead of market movements, company announcements, and hiring trends.", accentLabel: "Trends", btnLabel: "Set Up Tracker" },
    ]},
    "research-career": { title: "Career Exploration", intro: "Explore new career paths that align with your skills, interests, and lifestyle goals.", cards: [
      { id: "career-explore", Icon: Compass, heading: "Career Explorer", body: "Discover adjacent career paths and emerging roles that match your background. Browse career profiles including day-in-the-life descriptions, typical pay bands, and growth outlook.", accentLabel: "Explorer", btnLabel: "Explore Careers" },
      { id: "career-assess", Icon: Target, heading: "Career Fit Assessment", body: "Use our structured career fit framework to evaluate how well different career options align with your skills, values, lifestyle goals, and market opportunities.", accentLabel: "Assessment", btnLabel: "Start Assessment" },
    ]},
    "interview-prepare": { title: "Prepare to Interview", intro: "Thorough preparation is the most reliable path to interview success.", cards: [
      { id: "int-guide", Icon: BookOpen, heading: "Complete Interview Guide", body: "A comprehensive resource covering interview types, common questions, research frameworks, and the fundamentals of presenting yourself confidently and credibly.", accentLabel: "Guide", btnLabel: "Read the Guide" },
      { id: "int-qbank", Icon: MessageSquare, heading: "Question & Answer Bank", body: "Browse 200+ common interview questions across competency, behavioural, situational, and industry-specific categories, with guidance on structuring effective answers.", accentLabel: "Questions", btnLabel: "Open Question Bank" },
      { id: "int-pitch", Icon: Volume2, heading: "My 60-Second Pitch", body: "Build and practise your personal introduction — the most important thing you say in any interview. Use Vera to refine your pitch until it's confident and compelling.", accentLabel: "Pitch", btnLabel: "Build My Pitch" },
    ]},
    "interview-practise": { title: "Practise Interviewing", intro: "The only way to become a confident interviewee is to practise — a lot.", cards: [
      { id: "mock-int", Icon: MessageSquare, heading: "Mock Interview Simulator", body: "Simulate a full interview experience with a randomised mix of competency, situational, and role-specific questions. Record your answers and review them critically.", accentLabel: "Mock Interview", btnLabel: "Start Mock Interview" },
      { id: "vera-prac", Icon: Sparkles, heading: "Practise with Vera", body: "Ask Vera to conduct a practice interview for your target role. She will ask realistic questions, listen to your answers, and provide constructive feedback and suggestions.", accentLabel: "Vera Practice", btnLabel: "Practise with Vera" },
    ]},
    "interview-followup": { title: "Follow Up & Negotiation", intro: "What you do after the interview can be just as important as the interview itself.", cards: [
      { id: "followup-scripts", Icon: MessageSquare, heading: "Post-Interview Follow-Up Scripts", body: "Professionally crafted thank-you email templates and follow-up scripts for different interview outcomes — from thank-you notes to status check-ins.", accentLabel: "Scripts", btnLabel: "View Scripts" },
      { id: "neg-guide", Icon: Target, heading: "Salary & Package Negotiation Guide", body: "A step-by-step guide to researching market rates, initiating the conversation, handling counter-offers, and negotiating non-salary elements of your package.", accentLabel: "Negotiation", btnLabel: "Read the Guide" },
    ]},
    "interview-samples": { title: "Interview Samples Library", intro: "Learn from real examples of outstanding interview performances.", cards: [
      { id: "int-samples-lib", Icon: BookOpen, heading: "Sample Answers & Scripts", body: "A curated library of high-quality interview answer examples across common competency questions — including leadership, conflict, achievement, and failure scenarios.", accentLabel: "Library", btnLabel: "Browse Samples" },
    ]},
    "onboarding-plan": { title: "Onboarding Plan", intro: "Start your new role with clarity, confidence, and a plan for rapid impact.", cards: [
      { id: "onb-quiz", Icon: CheckCircle2, heading: "Onboarding Readiness Quiz", body: "Before you start, assess your readiness across key onboarding dimensions — relationship building, expectation setting, early wins, and cultural fit.", accentLabel: "Quiz", btnLabel: "Take the Quiz" },
      { id: "onb-90days", Icon: Calendar, heading: "90 Days Checklist", body: "A structured 30-60-90 day action plan for your first three months. Set clear milestones, identify key stakeholders, and demonstrate value early.", accentLabel: "Checklist", btnLabel: "Open My 90-Day Plan" },
      { id: "onb-goals", Icon: Target, heading: "Goal Setting for a New Role", body: "Work with your manager and use our framework to set meaningful 30, 60, and 90-day goals that align with organisational priorities and your own development.", accentLabel: "Goals", btnLabel: "Set My Goals" },
    ]},
    "career-transitions": { title: "Career Transitions", intro: "Navigating a career change requires strategy, patience, and a clear sense of direction.", cards: [
      { id: "trans-assess", Icon: Compass, heading: "Career Change Assessment", body: "Evaluate the viability of your intended career change by analysing skills overlap, market demand, transferability, and the investment required to make the move.", accentLabel: "Assessment", btnLabel: "Start Assessment" },
      { id: "trans-plan", Icon: Target, heading: "Transition Planning Tool", body: "Build a step-by-step plan for your career change — identifying skill gaps, networking targets, learning requirements, and realistic timelines for the transition.", accentLabel: "Planning", btnLabel: "Build My Plan" },
    ]},
    "career-leadership": { title: "Leadership", intro: "Develop the leadership skills and presence that open doors to senior opportunities.", cards: [
      { id: "lead-assess", Icon: Sparkles, heading: "Leadership Style Assessment", body: "Understand your natural leadership style, identify your strengths as a leader, and discover how to flex your style for different team and organisational contexts.", accentLabel: "Assessment", btnLabel: "Start Assessment" },
      { id: "lead-plan", Icon: Target, heading: "Leadership Development Plan", body: "Create a targeted plan for developing the leadership competencies most valued in your target industry. Include learning, mentoring, and stretch assignment goals.", accentLabel: "Development", btnLabel: "Build My Plan" },
    ]},
    "career-growth": { title: "Growth", intro: "Invest in your professional development to stay competitive and advance your career.", cards: [
      { id: "growth-plan", Icon: Zap, heading: "Career Growth Planner", body: "Set short, medium, and long-term career goals, identify development actions, and build in accountability checkpoints to keep yourself on track.", accentLabel: "Planning", btnLabel: "Build My Plan" },
      { id: "growth-skills", Icon: GraduationCap, heading: "Skill Builder Programme", body: "Access a structured programme of skill-building activities tailored to your career goals and the capabilities in highest demand in your target industry.", accentLabel: "Skills", btnLabel: "Start Programme" },
    ]},
    "entre-starting": { title: "Starting a Business", intro: "Turn your entrepreneurial vision into a viable, fundable business reality.", cards: [
      { id: "biz-plan", Icon: FileText, heading: "Business Plan Framework", body: "A structured approach to developing your business plan — covering market opportunity, value proposition, financial model, and go-to-market strategy.", accentLabel: "Planning", btnLabel: "Start My Plan" },
      { id: "biz-research", Icon: Search, heading: "Market Research Guide", body: "Validate your business idea with structured market research. Learn how to assess market size, competition, and customer demand before committing to your venture.", accentLabel: "Research", btnLabel: "Read the Guide" },
    ]},
    "entre-consulting": { title: "Consulting and Franchising", intro: "Leverage your expertise as an independent consultant or explore franchising opportunities.", cards: [
      { id: "consult-toolkit", Icon: Briefcase, heading: "Independent Consulting Toolkit", body: "Everything you need to launch a consulting practice — from positioning and packaging your services to setting rates, finding clients, and managing engagements.", accentLabel: "Consulting", btnLabel: "Open Toolkit" },
      { id: "franchise", Icon: Building2, heading: "Franchise Research Guide", body: "An overview of franchise sectors, how to evaluate franchise opportunities, what to look for in a franchise agreement, and resources for Gulf region franchise options.", accentLabel: "Franchising", btnLabel: "Explore Guide" },
    ]},
    "entre-board": { title: "Board Service", intro: "Contribute your expertise at the highest level through non-executive director and advisory roles.", cards: [
      { id: "board-guide", Icon: BookOpen, heading: "Board Director Guide", body: "A comprehensive introduction to board roles — including governance responsibilities, the typical path to a first NED role, and what search firms look for in board candidates.", accentLabel: "Guide", btnLabel: "Read the Guide" },
      { id: "board-cv", Icon: FileText, heading: "Board CV & Profile Builder", body: "A board CV is different from a standard executive CV. Use our builder and guidance to create a profile optimised for NED applications and board search mandates.", accentLabel: "Builder", btnLabel: "Build My Board CV" },
    ]},
    "retire-mindset": { title: "Mindset and Transition", intro: "Navigating the psychological and emotional aspects of retirement for a confident, positive transition.", cards: [
      { id: "retire-mindset-assess", Icon: Sparkles, heading: "Retirement Readiness Mindset Check", body: "Evaluate your emotional and psychological readiness for retirement across key dimensions — identity, purpose, relationships, structure, and financial confidence.", accentLabel: "Assessment", btnLabel: "Start Check" },
      { id: "retire-trans-guide", Icon: BookOpen, heading: "Retirement Transition Guide", body: "A compassionate and practical guide to navigating the identity shift and emotional landscape of moving from a career into retirement.", accentLabel: "Guide", btnLabel: "Read the Guide" },
    ]},
    "retire-purpose": { title: "Finding Purpose", intro: "Retirement offers a unique opportunity to refocus on what truly matters to you.", cards: [
      { id: "purpose-ex", Icon: Target, heading: "Purpose Discovery Exercise", body: "A guided reflection exercise to help you identify what gives you meaning, energy, and satisfaction — and how to build more of it into your retirement life.", accentLabel: "Exercise", btnLabel: "Start Exercise" },
      { id: "activities-ex", Icon: Heart, heading: "Activities & Contributions Explorer", body: "Discover new activities, volunteer roles, mentoring opportunities, and passion projects that align with your values and keep you engaged in retirement.", accentLabel: "Explorer", btnLabel: "Explore Activities" },
    ]},
    "retire-wellbeing": { title: "Wellbeing", intro: "Invest in your physical, mental, and emotional health for a long and fulfilling retirement.", cards: [
      { id: "wellbeing-assess", Icon: Heart, heading: "Wellbeing Assessment", body: "Assess your current wellbeing across physical health, mental health, social connection, financial security, and sense of purpose.", accentLabel: "Assessment", btnLabel: "Take Assessment" },
      { id: "health-resources", Icon: BookOpen, heading: "Health & Wellbeing Resources", body: "Curated articles and tools covering physical fitness, nutrition, sleep, mental health, and preventive healthcare strategies for active retirees.", accentLabel: "Resources", btnLabel: "Browse Resources" },
    ]},
    "retire-relations": { title: "Relationships", intro: "Maintain and strengthen the relationships that make retirement fulfilling.", cards: [
      { id: "retire-rels", Icon: Network, heading: "Relationships in Retirement", body: "Research and practical guidance on navigating changes in family dynamics, friendships, and professional relationships during the retirement transition.", accentLabel: "Relationships", btnLabel: "Read the Guide" },
      { id: "social-activities", Icon: Calendar, heading: "Social Activities Planner", body: "Build a social calendar that keeps you connected, active, and engaged. Discover clubs, groups, events, and community activities relevant to your interests.", accentLabel: "Social Planning", btnLabel: "Plan My Social Life" },
    ]},
    "retire-leisure": { title: "Leisure", intro: "Explore hobbies, travel, and interests that bring you joy and fulfilment in retirement.", cards: [
      { id: "leisure-plan", Icon: Calendar, heading: "Leisure & Travel Planning", body: "Practical guidance for planning meaningful travel and leisure activities in retirement — from bucket-list trips to local discovery and cultural experiences.", accentLabel: "Planning", btnLabel: "Start Planning" },
      { id: "hobby-explore", Icon: Heart, heading: "Hobby & Interest Explorer", body: "Discover new hobbies and creative pursuits that align with your personality and lifestyle. Browse categories from arts and crafts to sport, learning, and volunteering.", accentLabel: "Hobbies", btnLabel: "Explore Hobbies" },
    ]},
    "retire-development": { title: "Personal Development", intro: "Retirement is a perfect time to pursue learning, creativity, and personal growth.", cards: [
      { id: "retire-dev-plan", Icon: Target, heading: "Personal Development Plan", body: "Set meaningful personal development goals for your retirement years — including learning, creative pursuits, fitness, and contribution — and track your progress.", accentLabel: "Planning", btnLabel: "Build My Plan" },
      { id: "retire-learn", Icon: BookOpen, heading: "Learning Resources for Retirees", body: "Access curated online learning resources, university programmes for seniors, and community education opportunities to keep your mind active and engaged.", accentLabel: "Learning", btnLabel: "Explore Resources" },
    ]},
    "wellness-selfcare": { title: "Self-Care", intro: "Practical tools and guidance for maintaining your physical and mental health during your career transition.", cards: [
      { id: "selfcare-toolkit", Icon: Heart, heading: "Self-Care Toolkit", body: "A comprehensive resource covering physical activity, nutrition, sleep, and mental health practices that support resilience and wellbeing during a career transition.", accentLabel: "Toolkit", btnLabel: "Open Toolkit" },
      { id: "routine-builder", Icon: Calendar, heading: "Daily Routine Builder", body: "Build a structured daily routine that balances job search activities with self-care, exercise, and social connection. Consistency is key to sustained performance.", accentLabel: "Routine", btnLabel: "Build My Routine" },
      { id: "stress-assess", Icon: Target, heading: "Stress & Resilience Assessment", body: "Understand your current stress levels and identify your personal resilience strategies. Use the results to build a personalised self-care plan.", accentLabel: "Assessment", btnLabel: "Take Assessment" },
    ]},
    "wellness-mindful": { title: "Mindfulness Mastery", intro: "Evidence-based mindfulness practices to calm the mind and maintain focus during your transition.", cards: [
      { id: "mindful-intro", Icon: Sparkles, heading: "Introduction to Mindfulness", body: "A beginner-friendly overview of mindfulness — what it is, the evidence behind it, and how even small daily practices can reduce anxiety and improve focus.", accentLabel: "Introduction", btnLabel: "Read Introduction" },
      { id: "daily-practice", Icon: Calendar, heading: "Daily Mindfulness Practice", body: "Build a sustainable daily mindfulness practice with our structured programme — starting with just 5 minutes a day and gradually developing your capacity for calm and presence.", accentLabel: "Practice", btnLabel: "Start Practice" },
      { id: "meditation-resources", Icon: Heart, heading: "Meditation & Relaxation Resources", body: "Guided meditations, breathing exercises, and relaxation techniques specifically designed for the stress and uncertainty of career transitions.", accentLabel: "Resources", btnLabel: "Browse Resources" },
    ]},
  };

  if (FEATURE_PAGES[activeNav]) {
    const { title, intro, cards } = FEATURE_PAGES[activeNav];
    return (
      <div className="flex h-full overflow-hidden">
        <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />
        <div className="flex-1 overflow-y-auto p-6 max-w-4xl space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">{intro}</p>
          </div>
          <div className="space-y-5">
            {cards.map(({ id, Icon, heading, body, accentLabel, btnLabel }) => (
              <div key={id} className="flex overflow-hidden rounded-2xl border border-border bg-primary/5">
                <div className="flex-1 p-6 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-5 w-5 text-primary shrink-0" />
                    <h3 className="text-base font-semibold text-primary">{heading}</h3>
                  </div>
                  <p className="text-sm text-primary/80 leading-relaxed">{body}</p>
                  <button className="mt-1 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors opacity-50 cursor-not-allowed" disabled>
                    {btnLabel} — Coming Soon
                  </button>
                </div>
                <div className="w-52 shrink-0 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center rounded-r-2xl">
                  <div className="p-6 text-center space-y-2">
                    <Icon className="h-12 w-12 text-primary/30 mx-auto" />
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest">{accentLabel}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar activeId={activeNav} onSelect={setActiveNav} goalLabel={candidateGoal} />

      {/* ── Main scroll area ── */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex gap-5 p-6 min-h-full">

          {/* ── Content column ── */}
          <div className="flex-1 min-w-0 space-y-5">

            {/* Greeting */}
            <div>
              <h1 className="text-xl font-bold text-foreground">My Dashboard</h1>
              <p className="text-sm text-muted-foreground mt-0.5">{greeting}, {firstName}!</p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">{quote}</p>
            </div>

            {/* ── Hero cards ── */}
            <div className="grid grid-cols-3 gap-4">

              {/* Action Plan */}
              <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground text-[15px]">Action Plan</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">You&apos;re on Day One.</p>
                  </div>
                  <Calendar className="h-4 w-4 text-muted-foreground/30 mt-0.5" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center shrink-0">
                    <ProgressRing pct={2} />
                    <span className="absolute text-[13px] font-bold text-foreground">2%</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Not sure where to start?{" "}
                    <span className="text-primary font-medium cursor-pointer hover:underline">Click here</span>
                    {" "}and get started on the plan we created for you!
                  </p>
                </div>
                <button className="mt-auto w-full rounded-xl bg-primary py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                  View Your Weekly Actions
                </button>
              </div>

              {/* Target Jobs */}
              <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-foreground text-[15px]">Target Jobs</h3>
                  <Briefcase className="h-4 w-4 text-primary/50 mt-0.5" />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  With My Jobs you can easily track your job search progress. Get started by saving a few target jobs now.
                </p>
                <div className="mt-auto space-y-2">
                  <button className="w-full rounded-xl border border-primary/30 py-2 text-[13px] font-medium text-primary hover:bg-primary/10 transition-colors flex items-center justify-center gap-1.5">
                    <Search className="h-3.5 w-3.5" /> Search Job Postings
                  </button>
                  <button className="w-full rounded-xl border border-border py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors flex items-center justify-center gap-1.5">
                    <List className="h-3.5 w-3.5" /> Job Boards List
                  </button>
                </div>
              </div>

              {/* Meet Vera */}
              <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-foreground text-[15px]">Meet Vera</h3>
                  <Sparkles className="h-4 w-4 text-primary/50 mt-0.5" />
                </div>
                <p className="text-xs font-medium text-foreground">Meet Vera, Your AI-Based Assistant</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Getting started can be hard but that&apos;s where Vera comes in. Ask for career advice, CV feedback, interview prep, and more.
                </p>
                <button className="mt-auto w-full rounded-xl border border-primary py-2.5 text-[13px] font-semibold text-primary hover:bg-primary/10 transition-colors">
                  Learn About Vera
                </button>
              </div>
            </div>

            {/* ── Lower row ── */}
            <div className="grid grid-cols-2 gap-4">

              {/* Job Search Tools */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="border-b border-border px-5 py-4">
                  <h3 className="font-semibold text-foreground text-[15px]">Job Search Tools</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Search for posted opportunities or use our catalog of job boards.
                  </p>
                </div>
                <div className="divide-y divide-border">
                  {PLACEHOLDER_JOBS.map((job) => (
                    <div key={job.id} className="flex items-center gap-3 px-5 py-3.5">
                      <div className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold text-white",
                        avatarColor(job.company)
                      )}>
                        {job.company[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium text-foreground truncate">{job.title}</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Building2 className="h-3 w-3 shrink-0" />
                          <span className="truncate">{job.company}</span>
                          <span className="mx-0.5">·</span>
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{job.location}</span>
                        </p>
                      </div>
                      <button className="shrink-0 rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                        View
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coach Insights */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="border-b border-border px-5 py-4">
                  <h3 className="font-semibold text-foreground text-[15px]">Most Recent Coach Insights</h3>
                </div>
                <div className="divide-y divide-border">
                  {PLACEHOLDER_INSIGHTS.map((article) => (
                    <div key={article.id} className="flex items-center gap-3 px-5 py-3.5">
                      <div className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold text-white",
                        avatarColor(article.author)
                      )}>
                        {article.author[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12.5px] font-medium text-foreground leading-snug line-clamp-2">{article.title}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{article.author} · {article.date}</p>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                          <ExternalLink className="h-3 w-3" /> Read Now
                        </button>
                        <button className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                          <Volume2 className="h-3 w-3" /> Listen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Right panel: Reminders ── */}
          <aside className="w-64 shrink-0 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div>
                <h3 className="font-semibold text-foreground text-[15px]">Reminders</h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Job search can be stressful. Let us help you plan your day to day.
                </p>
              </div>
              <button className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2.5 text-[13px] font-medium text-foreground hover:bg-sidebar-accent transition-colors">
                <Plus className="h-4 w-4" /> New Reminder
              </button>
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <Bell className="h-7 w-7 text-muted-foreground/20 mb-2" />
                <p className="text-[13px] text-muted-foreground">No reminders yet</p>
                <p className="text-xs text-muted-foreground/60 mt-0.5">Add one to stay on track</p>
              </div>
              <button className="text-[12px] text-primary hover:underline w-full text-center">
                See All Reminders
              </button>
            </div>

            {/* Quick links */}
            <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2 px-1">Quick Links</p>
              {[
                { label: "See All Reminders", Icon: Bell },
                { label: "View Action Plan",  Icon: Target },
                { label: "My Sessions",       Icon: Calendar },
                { label: "My Coach",          Icon: UserCircle },
              ].map(({ label, Icon }) => (
                <button key={label} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
