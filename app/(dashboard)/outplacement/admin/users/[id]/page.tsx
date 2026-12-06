"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  ArrowLeft,
  Mail,
  Phone,
  Globe,
  Linkedin,
  MapPin,
  Calendar,
  Users,
  Clock,
  Activity,
  Award,
  Briefcase,
  CheckCircle2,
  Bell,
  BellOff,
  Pencil,
  UserPlus,
  ShieldCheck,
  User,
  BookOpen,
  Languages,
} from "lucide-react";
import { cn } from "@/lib/utils";

type UserRole = "admin" | "team_member" | "candidate";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  disabled: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  additionalEmails?: string[];
  // Extended profile fields (populated as the data model evolves)
  bio?: string;
  timezone?: string;
  linkedinUrl?: string;
  yearsExperience?: number;
  specialisations?: string[];
  industries?: string[];
  qualifications?: string[];
  languages?: string[];
};

type AssignedCandidate = {
  id: string;
  candidateName: string;
  clientName: string;
  status: string;
  progress: number;
};

type UpcomingSession = {
  id: string;
  candidateName: string;
  type: string;
  date: string;
  time: string;
};

type NotificationPrefs = {
  newAssignment: boolean;
  sessionReminder: boolean;
  candidateUpdate: boolean;
  weeklyReport: boolean;
};

/* ─── Helpers ────────────────────────────────────────────────── */
function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function RoleBadge({ role }: { role: UserRole }) {
  if (role === "admin")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-violet-500/15 text-violet-400 border border-violet-500/20">
        <ShieldCheck className="h-3 w-3" />
        Admin
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
      <Briefcase className="h-3 w-3" />
      Career Coach
    </span>
  );
}

function StatusBadge({ disabled, mustChangePassword }: { disabled: boolean; mustChangePassword?: boolean }) {
  if (disabled)
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-500/15 text-rose-400">
        Inactive
      </span>
    );
  if (mustChangePassword)
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-500/15 text-amber-400">
        Invite Pending
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-emerald-500/15 text-emerald-400">
      <CheckCircle2 className="h-3 w-3" />
      Active
    </span>
  );
}

const statusColors: Record<string, string> = {
  active: "text-emerald-400",
  completed: "text-blue-400",
  referred: "text-violet-400",
  declined: "text-rose-400",
};

/* ─── Stat Card ──────────────────────────────────────────────── */
function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

/* ─── Section Card ───────────────────────────────────────────── */
function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/* ─── Tag ────────────────────────────────────────────────────── */
function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-sidebar px-2.5 py-1 text-xs text-foreground">
      {children}
    </span>
  );
}

/* ─── Toggle Switch ──────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
        checked ? "bg-primary" : "bg-muted"
      )}
    >
      <span
        className={cn(
          "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-4.5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

/* ─── Progress Bar ───────────────────────────────────────────── */
function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

/* ─── Empty State ────────────────────────────────────────────── */
function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-muted-foreground italic">{message}</p>;
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function TeamMemberProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignedCandidates, setAssignedCandidates] = useState<AssignedCandidate[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    newAssignment: true,
    sessionReminder: true,
    candidateUpdate: false,
    weeklyReport: true,
  });

  // Mock upcoming sessions — replace with real API when available
  const upcomingSessions: UpcomingSession[] = [
    { id: "1", candidateName: "Alexander Kowald", type: "CV Review", date: "Today", time: "2:00 PM" },
    { id: "2", candidateName: "Sony Tharayil", type: "LinkedIn & Profile", date: "Tomorrow", time: "10:00 AM" },
    { id: "3", candidateName: "Safwan Ashraf", type: "Introductory Session", date: "Thu 12 Dec", time: "3:30 PM" },
  ];

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return; }
    if (status === "authenticated" && session?.user?.role !== "admin") { router.push("/outplacement"); return; }
    if (status === "authenticated") loadUser();
  }, [status, session]);

  async function loadUser() {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}`);
      if (!res.ok) { router.push("/outplacement/admin/users"); return; }
      const data = await res.json();
      setUser(data);
      // Also try to load candidates assigned to this user
      const cRes = await fetch(`/api/candidates?coachId=${userId}`);
      if (cRes.ok) {
        const candidates = await cRes.json();
        if (Array.isArray(candidates)) {
          setAssignedCandidates(
            candidates.map((c) => ({
              id: c.id,
              candidateName: c.candidateName,
              clientName: c.clientName,
              status: c.status ?? "active",
              progress: c.progress ?? 0,
            }))
          );
        }
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading profile…</p>
      </div>
    );
  }

  if (!user) return null;

  const initials = getInitials(user.name);
  const joinDate = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const specialisations = user.specialisations ?? [];
  const industries = user.industries ?? [];
  const qualifications = user.qualifications ?? [];
  const languages = user.languages ?? ["English"];

  return (
    <div className="p-6 space-y-6">
      {/* Back nav */}
      <Link
        href="/outplacement/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to User Management
      </Link>

      {/* Header Card */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          {/* Left: avatar + identity */}
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xl font-bold text-primary">
              {initials}
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge disabled={user.disabled} mustChangePassword={user.mustChangePassword} />
                <RoleBadge role={user.role} />
              </div>
              {user.bio ? (
                <p className="max-w-xl text-sm text-muted-foreground leading-relaxed">{user.bio}</p>
              ) : (
                <p className="text-sm text-muted-foreground/50 italic">No bio added yet.</p>
              )}
            </div>
          </div>
          {/* Right: actions */}
          <div className="flex shrink-0 gap-2">
            <Link
              href={`/outplacement/admin/users?edit=${user.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-transparent px-3.5 py-2 text-sm font-medium text-foreground hover:bg-sidebar-accent transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </Link>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity">
              <UserPlus className="h-3.5 w-3.5" />
              Assign Candidate
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Assigned Candidates" value={assignedCandidates.length} />
        <StatCard label="Total Sessions Delivered" value="—" sub="Not tracked yet" />
        <StatCard label="Active Programmes" value={assignedCandidates.filter((c) => c.status === "active").length} />
        <StatCard label="Last Active" value="Today" />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        {/* Left column */}
        <div className="space-y-5">
          {/* Contact Information */}
          <SectionCard title="Contact Information" icon={Mail}>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm text-foreground">{user.email}</span>
              </div>
              {user.phone ? (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm text-foreground">{user.phone}</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                  <span className="text-sm text-muted-foreground/50 italic">No phone number</span>
                </div>
              )}
              {user.timezone ? (
                <div className="flex items-center gap-3">
                  <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm text-foreground">{user.timezone}</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Globe className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                  <span className="text-sm text-muted-foreground/50 italic">No timezone set</span>
                </div>
              )}
            </div>
          </SectionCard>

          {/* Professional Background */}
          <SectionCard title="Professional Background" icon={Briefcase}>
            <div className="space-y-5">
              {/* Years of experience */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Years of Experience</span>
                <span className="text-sm font-semibold text-foreground">
                  {user.yearsExperience ? `${user.yearsExperience} years` : "—"}
                </span>
              </div>

              {/* Specialisations */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Specialisations</p>
                {specialisations.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {specialisations.map((s) => <Tag key={s}>{s}</Tag>)}
                  </div>
                ) : (
                  <EmptyState message="No specialisations added yet." />
                )}
              </div>

              {/* Industries */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Industries</p>
                {industries.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {industries.map((i) => <Tag key={i}>{i}</Tag>)}
                  </div>
                ) : (
                  <EmptyState message="No industries added yet." />
                )}
              </div>

              {/* Qualifications */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Qualifications</p>
                {qualifications.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {qualifications.map((q) => <Tag key={q}>{q}</Tag>)}
                  </div>
                ) : (
                  <EmptyState message="No qualifications added yet." />
                )}
              </div>

              {/* LinkedIn */}
              {user.linkedinUrl && (
                <div className="flex items-center gap-3">
                  <Linkedin className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={user.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline truncate"
                  >
                    {user.linkedinUrl}
                  </a>
                </div>
              )}

              {/* Languages */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Languages</p>
                <div className="flex flex-wrap gap-1.5">
                  {languages.map((l) => <Tag key={l}>{l}</Tag>)}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Assigned Candidates */}
          <SectionCard title="Assigned Candidates" icon={Users}>
            {assignedCandidates.length === 0 ? (
              <EmptyState message="No candidates assigned yet." />
            ) : (
              <div className="space-y-3">
                {assignedCandidates.map((c) => (
                  <Link
                    key={c.id}
                    href={`/outplacement/candidates/${c.id}`}
                    className="flex items-center gap-3 rounded-lg border border-border bg-sidebar p-3 hover:bg-sidebar-accent transition-colors"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                      {getInitials(c.candidateName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-foreground">{c.candidateName}</p>
                        <span className={cn("shrink-0 text-xs font-semibold", statusColors[c.status] ?? "text-muted-foreground")}>
                          {c.progress}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{c.clientName}</p>
                      <ProgressBar value={c.progress} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Role & Access */}
          <SectionCard title="Role & Access" icon={ShieldCheck}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">System Role</span>
                <RoleBadge role={user.role} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Date Joined</span>
                <span className="text-sm text-foreground">{joinDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Account Status</span>
                <StatusBadge disabled={user.disabled} mustChangePassword={user.mustChangePassword} />
              </div>
              {user.additionalEmails && user.additionalEmails.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-sm text-muted-foreground">Additional Emails</p>
                  {user.additionalEmails.map((em) => (
                    <p key={em} className="text-xs text-foreground font-mono break-all">{em}</p>
                  ))}
                </div>
              )}
            </div>
          </SectionCard>

          {/* Upcoming Sessions */}
          <SectionCard title="Upcoming Sessions" icon={Calendar}>
            {upcomingSessions.length === 0 ? (
              <EmptyState message="No upcoming sessions." />
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((s) => (
                  <div key={s.id} className="flex items-start gap-3 rounded-lg border border-border bg-sidebar p-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{s.candidateName}</p>
                      <p className="text-xs text-muted-foreground">{s.type}</p>
                      <p className="mt-1 text-xs text-primary font-medium">
                        {s.date} · {s.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Notification Preferences */}
          <SectionCard title="Notification Preferences" icon={Bell}>
            <div className="space-y-4">
              {(
                [
                  { key: "newAssignment", label: "New Assignment", desc: "When a candidate is assigned" },
                  { key: "sessionReminder", label: "Session Reminders", desc: "24h before a scheduled session" },
                  { key: "candidateUpdate", label: "Candidate Updates", desc: "Progress milestones reached" },
                  { key: "weeklyReport", label: "Weekly Report", desc: "Summary every Monday morning" },
                ] as { key: keyof NotificationPrefs; label: string; desc: string }[]
              ).map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  <Toggle
                    checked={notifPrefs[key]}
                    onChange={(v) => setNotifPrefs((p) => ({ ...p, [key]: v }))}
                  />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
