"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { OnboardingWizard } from "@/components/portal/onboarding-wizard";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard, Compass, Briefcase, GraduationCap, UserCircle,
  FileText, Network, BookOpen, MessageSquare, CheckCircle2,
  Target, Lightbulb, Sunset, Heart, ChevronRight, ChevronDown,
  Bell, LogOut, Plus, ExternalLink, Search, List, Sparkles,
  MapPin, Building2, Calendar, Volume2, Zap, Filter, Clock,
  Loader2, AlertCircle, ChevronLeft, Globe, X,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [jobs, setJobs] = useState<SavedJob[]>([]);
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
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("altius-tpw-accepted") === "true";
    }
    return false;
  });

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

  const [onboardingData, setOnboardingData] = useState<{ goal: string; jobTitle: string; bio: string; location: string } | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Stable key: prefer user id, fall back to email so the check works even if id is absent
  const candidateKey = session?.user?.id || session?.user?.email || "";

  useEffect(() => {
    if (!candidateKey) return;
    try {
      const raw = localStorage.getItem(`elevate_onboarding_${candidateKey}`);
      if (raw) setOnboardingData(JSON.parse(raw));
      // Show wizard if this candidate has never completed onboarding on this browser
      const done = localStorage.getItem(`elevate_onboarded_${candidateKey}`);
      if (!done) setShowOnboarding(true);
    } catch { /* ignore */ }
  }, [candidateKey]);

  function handleOnboardingComplete() {
    setShowOnboarding(false);
    // Reload onboarding data so Welcome Message and sidebar reflect new answers
    try {
      const raw = localStorage.getItem(`elevate_onboarding_${candidateKey}`);
      if (raw) setOnboardingData(JSON.parse(raw));
    } catch { /* ignore */ }
  }

  const goalLabel = onboardingData?.goal ? (GOAL_LABELS[onboardingData.goal] ?? onboardingData.goal) : "landing a similar job";
  const candidateGoal = goalLabel;

  // Show onboarding wizard overlay for new candidates
  if (showOnboarding && candidateKey) {
    return (
      <OnboardingWizard
        candidateName={fullName}
        candidateId={candidateKey}
        onComplete={handleOnboardingComplete}
      />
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
                  if (e.target.checked) {
                    localStorage.setItem("altius-tpw-accepted", "true");
                  } else {
                    localStorage.removeItem("altius-tpw-accepted");
                  }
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
