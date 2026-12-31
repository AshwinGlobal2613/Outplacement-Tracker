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
  Link2,
  CalendarDays,
  Briefcase,
  CheckCircle2,
  Bell,
  Pencil,
  UserPlus,
  ShieldCheck,
  X,
  Plus,
  Save,
  Wallet,
  User as UserIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MemberEarningsTab } from "@/components/member-earnings";

/* ─── Types ──────────────────────────────────────────────────── */
type UserRole = "admin" | "team_member" | "candidate";

interface ProfileData {
  bio?: string;
  timezone?: string;
  linkedinUrl?: string;
  yearsExperience?: number;
  specialisations?: string[];
  industries?: string[];
  qualifications?: string[];
  languages?: string[];
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  disabled: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  additionalEmails?: string[];
  profile?: ProfileData;
}


interface NotifPrefs {
  newAssignment: boolean;
  sessionReminder: boolean;
  candidateUpdate: boolean;
  weeklyReport: boolean;
}

const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  newAssignment: true,
  sessionReminder: true,
  candidateUpdate: false,
  weeklyReport: true,
};

/* ─── Helpers ────────────────────────────────────────────────── */
function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function RoleBadge({ role }: { role: UserRole }) {
  if (role === "admin")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-400">
        <ShieldCheck className="h-3 w-3" /> Admin
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
      <Briefcase className="h-3 w-3" /> Career Coach
    </span>
  );
}

function StatusBadge({ disabled, mustChangePassword }: { disabled: boolean; mustChangePassword?: boolean }) {
  if (disabled)
    return <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-400">Inactive</span>;
  if (mustChangePassword)
    return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">Invite Pending</span>;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
      <CheckCircle2 className="h-3 w-3" /> Active
    </span>
  );
}

function Tag({ children, onRemove }: { children: React.ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-sidebar px-2.5 py-1 text-xs text-foreground">
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} className="ml-0.5 text-muted-foreground/50 hover:text-rose-400 transition-colors">
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 items-center rounded-full transition-colors", checked ? "bg-primary" : "bg-muted")}
    >
      <span className={cn("inline-block h-3.5 w-3.5 translate-x-0.5 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
    </button>
  );
}


function SectionCard({ title, icon: Icon, onEdit, children }: { title: string; icon: React.ElementType; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Icon className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        </div>
        {onEdit && (
          <button onClick={onEdit} className="rounded-md p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, empty }: { label: string; value?: string | number; empty?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className={cn("text-right text-sm", value ? "text-foreground" : "italic text-muted-foreground/50")}>
        {value ?? empty ?? "—"}
      </span>
    </div>
  );
}

/* ─── Timezone data ──────────────────────────────────────────── */
const TIMEZONES = [
  { label: "Abu Dhabi, Muscat (GMT+4)", value: "Asia/Muscat (GMT+4)" },
  { label: "Amsterdam, Berlin, Rome (GMT+1)", value: "Europe/Amsterdam (GMT+1)" },
  { label: "Athens, Helsinki, Kyiv (GMT+2)", value: "Europe/Athens (GMT+2)" },
  { label: "Auckland, Wellington (GMT+12)", value: "Pacific/Auckland (GMT+12)" },
  { label: "Baghdad (GMT+3)", value: "Asia/Baghdad (GMT+3)" },
  { label: "Bangkok, Jakarta (GMT+7)", value: "Asia/Bangkok (GMT+7)" },
  { label: "Beijing, Shanghai (GMT+8)", value: "Asia/Shanghai (GMT+8)" },
  { label: "Beirut (GMT+2)", value: "Asia/Beirut (GMT+2)" },
  { label: "Brussels, Copenhagen, Madrid (GMT+1)", value: "Europe/Brussels (GMT+1)" },
  { label: "Buenos Aires (GMT-3)", value: "America/Argentina/Buenos_Aires (GMT-3)" },
  { label: "Cairo (GMT+2)", value: "Africa/Cairo (GMT+2)" },
  { label: "Cape Town, Johannesburg (GMT+2)", value: "Africa/Johannesburg (GMT+2)" },
  { label: "Chicago (GMT-6)", value: "America/Chicago (GMT-6)" },
  { label: "Colombo (GMT+5:30)", value: "Asia/Colombo (GMT+5:30)" },
  { label: "Denver (GMT-7)", value: "America/Denver (GMT-7)" },
  { label: "Dhaka (GMT+6)", value: "Asia/Dhaka (GMT+6)" },
  { label: "Dubai (GMT+4)", value: "Asia/Dubai (GMT+4)" },
  { label: "Dublin, Lisbon, London (GMT+0)", value: "Europe/London (GMT+0)" },
  { label: "Hong Kong (GMT+8)", value: "Asia/Hong_Kong (GMT+8)" },
  { label: "Istanbul (GMT+3)", value: "Europe/Istanbul (GMT+3)" },
  { label: "Karachi (GMT+5)", value: "Asia/Karachi (GMT+5)" },
  { label: "Kolkata, Mumbai, New Delhi (GMT+5:30)", value: "Asia/Kolkata (GMT+5:30)" },
  { label: "Kuala Lumpur, Singapore (GMT+8)", value: "Asia/Singapore (GMT+8)" },
  { label: "Kuwait, Riyadh (GMT+3)", value: "Asia/Riyadh (GMT+3)" },
  { label: "Lagos, Nairobi (GMT+1)", value: "Africa/Lagos (GMT+1)" },
  { label: "Lima, Bogotá (GMT-5)", value: "America/Lima (GMT-5)" },
  { label: "London (BST, GMT+1)", value: "Europe/London BST (GMT+1)" },
  { label: "Los Angeles, Seattle (GMT-8)", value: "America/Los_Angeles (GMT-8)" },
  { label: "Mexico City (GMT-6)", value: "America/Mexico_City (GMT-6)" },
  { label: "Miami, New York (GMT-5)", value: "America/New_York (GMT-5)" },
  { label: "Moscow (GMT+3)", value: "Europe/Moscow (GMT+3)" },
  { label: "Nairobi (GMT+3)", value: "Africa/Nairobi (GMT+3)" },
  { label: "Oslo, Paris, Zurich (GMT+1)", value: "Europe/Paris (GMT+1)" },
  { label: "Santiago (GMT-3)", value: "America/Santiago (GMT-3)" },
  { label: "São Paulo (GMT-3)", value: "America/Sao_Paulo (GMT-3)" },
  { label: "Seoul, Tokyo (GMT+9)", value: "Asia/Tokyo (GMT+9)" },
  { label: "Sydney, Melbourne (GMT+11)", value: "Australia/Sydney (GMT+11)" },
  { label: "Taipei (GMT+8)", value: "Asia/Taipei (GMT+8)" },
  { label: "Tehran (GMT+3:30)", value: "Asia/Tehran (GMT+3:30)" },
  { label: "Toronto, Ottawa (GMT-5)", value: "America/Toronto (GMT-5)" },
  { label: "Vancouver (GMT-8)", value: "America/Vancouver (GMT-8)" },
  { label: "Warsaw, Prague (GMT+1)", value: "Europe/Warsaw (GMT+1)" },
];

function TimezoneSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  const filtered = query.trim()
    ? TIMEZONES.filter((tz) => tz.label.toLowerCase().includes(query.toLowerCase()) || tz.value.toLowerCase().includes(query.toLowerCase()))
    : TIMEZONES;

  function select(tz: { label: string; value: string }) {
    onChange(tz.value);
    setQuery(tz.value);
    setOpen(false);
  }

  return (
    <div className="relative">
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search timezone…"
        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-border bg-card shadow-xl">
          {filtered.map((tz) => (
            <button
              key={tz.value}
              type="button"
              onMouseDown={() => select(tz)}
              className={cn(
                "w-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-sidebar-accent",
                value === tz.value ? "bg-primary/10 text-primary font-medium" : "text-foreground"
              )}
            >
              {tz.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Tag Input ──────────────────────────────────────────────── */
function TagInput({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState("");
  function add() {
    const v = input.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setInput("");
  }
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <div className="flex flex-wrap gap-1.5 min-h-[2rem]">
        {values.map((v) => (
          <Tag key={v} onRemove={() => onChange(values.filter((x) => x !== v))}>{v}</Tag>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder ?? "Type and press Enter"}
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <button type="button" onClick={add} disabled={!input.trim()} className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-40 transition-colors">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Edit Modal ─────────────────────────────────────────────── */
function EditProfileModal({ user, onClose, onSaved }: { user: UserProfile; onClose: () => void; onSaved: (updated: UserProfile) => void }) {
  const p = user.profile ?? {};
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(p.bio ?? "");
  const [timezone, setTimezone] = useState(p.timezone ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(p.linkedinUrl ?? "");
  const [yearsExperience, setYearsExperience] = useState(p.yearsExperience?.toString() ?? "");
  const [specialisations, setSpecialisations] = useState<string[]>(p.specialisations ?? []);
  const [industries, setIndustries] = useState<string[]>(p.industries ?? []);
  const [qualifications, setQualifications] = useState<string[]>(p.qualifications ?? []);
  const [languages, setLanguages] = useState<string[]>(p.languages?.length ? p.languages : ["English"]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        profile: {
          bio,
          timezone,
          linkedinUrl,
          yearsExperience: yearsExperience ? parseInt(yearsExperience) : undefined,
          specialisations,
          industries,
          qualifications,
          languages,
        },
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Failed to save.");
      return;
    }
    const updated = await res.json();
    onSaved(updated);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold text-foreground">Edit Profile</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>
          )}

          {/* Basic */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Basic Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Full Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+971 50 000 0000" className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Timezone</label>
                <TimezoneSelect value={timezone} onChange={setTimezone} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">LinkedIn URL</label>
                <input value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Bio</label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="A short bio about your background and coaching style..." className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
            </div>
          </div>

          {/* Professional */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Professional Background</h3>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Years of Experience</label>
              <input type="number" min="0" max="50" value={yearsExperience} onChange={(e) => setYearsExperience(e.target.value)} placeholder="e.g. 10" className="w-32 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <TagInput label="Specialisations" values={specialisations} onChange={setSpecialisations} placeholder="e.g. Career Transitions" />
            <TagInput label="Industries" values={industries} onChange={setIndustries} placeholder="e.g. Finance" />
            <TagInput label="Qualifications" values={qualifications} onChange={setQualifications} placeholder="e.g. ICF Certified Coach" />
            <TagInput label="Languages" values={languages} onChange={setLanguages} placeholder="e.g. Arabic" />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button onClick={onClose} className="rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 transition-opacity">
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function TeamMemberProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState<"overview" | "earnings">("overview");
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(DEFAULT_NOTIF_PREFS);
  const [notifSaving, setNotifSaving] = useState(false);
  const [totalSessions, setTotalSessions] = useState<number | null>(null);

  const upcomingSessions = [
    { id: "1", candidateName: "Alexander Kowald", type: "CV Review", date: "Today", time: "2:00 PM" },
    { id: "2", candidateName: "Sony Tharayil", type: "LinkedIn & Profile", date: "Tomorrow", time: "10:00 AM" },
    { id: "3", candidateName: "Safwan Ashraf", type: "Introductory Session", date: "Thu 12 Dec", time: "3:30 PM" },
  ];

  const isAdmin = session?.user?.role === "admin";
  const isSelf = session?.user?.id === userId;
  // Members can view each other's profiles but only admins and the owner can edit
  const canEdit = isAdmin || isSelf;
  // Earnings are private to admins and the member themselves
  const showTabs = isAdmin || isSelf;

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return; }
    if (status === "authenticated") {
      // All authenticated users can view profiles; sensitive sections are hidden for non-self non-admins
      loadUser();
    }
  }, [status, session]);

  async function loadUser() {
    setLoading(true);
    try {
      const [userRes, candidatesRes] = await Promise.all([
        fetch(`/api/users/${userId}`),
        fetch("/api/candidates"),
      ]);
      if (!userRes.ok) { router.push(isAdmin ? "/outplacement/admin/users" : "/outplacement/members"); return; }
      const data = await userRes.json();
      setUser(data);
      if (data.notificationPreferences) {
        setNotifPrefs({ ...DEFAULT_NOTIF_PREFS, ...data.notificationPreferences });
      }
      if (candidatesRes.ok) {
        const candidates = await candidatesRes.json();
        const name = (data.name ?? "").trim().toLowerCase();
        let count = 0;
        for (const c of candidates) {
          const coaches = [
            ...(c.leadCoach ?? "").split(",").map((n: string) => n.trim().toLowerCase()).filter(Boolean),
            ...(c.support ?? "").split(",").map((n: string) => n.trim().toLowerCase()).filter(Boolean),
          ];
          if (coaches.some((coach: string) => coach === name || name.includes(coach) || coach.includes(name))) {
            count += typeof c.sessionsCompleted === "number" ? c.sessionsCompleted : 0;
          }
        }
        setTotalSessions(count);
      }
    } catch { /* ignore */ } finally {
      setLoading(false);
    }
  }

  async function saveNotifPrefs(prefs: NotifPrefs) {
    setNotifSaving(true);
    try {
      await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationPreferences: prefs }),
      });
    } finally {
      setNotifSaving(false);
    }
  }

  function handleNotifToggle(key: keyof NotifPrefs, value: boolean) {
    const updated = { ...notifPrefs, [key]: value };
    setNotifPrefs(updated);
    saveNotifPrefs(updated);
  }

  if (status === "loading" || loading) {
    return <div className="flex h-64 items-center justify-center"><p className="text-sm text-muted-foreground">Loading profile…</p></div>;
  }
  if (!user) return null;

  const p = user.profile ?? {};
  const initials = getInitials(user.name);
  const joinDate = new Date(user.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const specialisations = p.specialisations ?? [];
  const industries = p.industries ?? [];
  const qualifications = p.qualifications ?? [];
  const languages = p.languages?.length ? p.languages : [];

  return (
    <div className="p-6 space-y-6">
      {/* Back */}
      <Link href={isAdmin ? "/outplacement/admin/users" : "/outplacement/members"} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" /> {isAdmin ? "Back to User Management" : "Back to Members"}
      </Link>

      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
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
              {p.bio ? (
                <p className="max-w-xl text-sm text-muted-foreground leading-relaxed">{p.bio}</p>
              ) : (
                <p className="text-sm text-muted-foreground/40 italic">
                  {canEdit ? "No bio added yet — click Edit Profile to add one." : "No bio added yet."}
                </p>
              )}
            </div>
          </div>
          {canEdit && (
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-transparent px-3.5 py-2 text-sm font-medium text-foreground hover:bg-sidebar-accent transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Profile
              </button>
              {isAdmin && (
                <button className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity">
                  <UserPlus className="h-3.5 w-3.5" /> Assign Candidate
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Sessions Delivered", value: totalSessions !== null ? String(totalSessions) : "—" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card px-5 py-4">
            <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs — admins and the member themselves only */}
      {showTabs && (
        <div className="flex gap-1 border-b border-border">
          {([
            { id: "overview", label: "Overview", icon: UserIcon },
            { id: "earnings", label: "Earnings", icon: Wallet },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                tab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      )}

      {showTabs && tab === "earnings" && (
        <MemberEarningsTab memberId={user.id} memberName={user.name} isAdmin={isAdmin} />
      )}

      {/* Two-column layout */}
      {(!showTabs || tab === "overview") && (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        {/* Left */}
        <div className="space-y-5">
          {/* Contact: visible to admins and the user themselves only */}
          {(isAdmin || isSelf) && (
          <SectionCard title="Contact Information" icon={Mail} onEdit={() => setEditOpen(true)}>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm text-foreground">{user.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                {user.phone ? (
                  <span className="text-sm text-foreground">{user.phone}</span>
                ) : (
                  <span className="text-sm italic text-muted-foreground/50">No phone number</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
                {p.timezone ? (
                  <span className="text-sm text-foreground">{p.timezone}</span>
                ) : (
                  <span className="text-sm italic text-muted-foreground/50">No timezone set</span>
                )}
              </div>
              {p.linkedinUrl && (
                <div className="flex items-center gap-3">
                  <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <a href={p.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline truncate">
                    {p.linkedinUrl}
                  </a>
                </div>
              )}
            </div>
          </SectionCard>
          )}

          {/* Professional Background */}
          <SectionCard title="Professional Background" icon={Briefcase} onEdit={canEdit ? () => setEditOpen(true) : undefined}>
            <div className="space-y-5">
              <InfoRow label="Years of Experience" value={p.yearsExperience ? `${p.yearsExperience} years` : undefined} empty="Not set" />

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Specialisations</p>
                {specialisations.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">{specialisations.map((s) => <Tag key={s}>{s}</Tag>)}</div>
                ) : <p className="text-sm italic text-muted-foreground/50">None added yet.</p>}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Industries</p>
                {industries.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">{industries.map((i) => <Tag key={i}>{i}</Tag>)}</div>
                ) : <p className="text-sm italic text-muted-foreground/50">None added yet.</p>}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Qualifications</p>
                {qualifications.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">{qualifications.map((q) => <Tag key={q}>{q}</Tag>)}</div>
                ) : <p className="text-sm italic text-muted-foreground/50">None added yet.</p>}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Languages</p>
                {languages.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">{languages.map((l) => <Tag key={l}>{l}</Tag>)}</div>
                ) : <p className="text-sm italic text-muted-foreground/50">None added yet.</p>}
              </div>
            </div>
          </SectionCard>

        </div>

        {/* Right — only visible to admins or the profile owner */}
        {(isAdmin || isSelf) && (
          <div className="space-y-5">
            {/* Role & Access */}
            <SectionCard title="Role & Access" icon={ShieldCheck}>
              <div className="space-y-3 divide-y divide-border/50">
                <InfoRow label="System Role" value={user.role === "admin" ? "Admin" : "Team Member"} />
                <div className="pt-3"><InfoRow label="Date Joined" value={joinDate} /></div>
                <div className="pt-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Account Status</span>
                  <StatusBadge disabled={user.disabled} mustChangePassword={user.mustChangePassword} />
                </div>
                {user.additionalEmails && user.additionalEmails.length > 0 && (
                  <div className="pt-3 space-y-1">
                    <p className="text-sm text-muted-foreground">Additional Emails</p>
                    {user.additionalEmails.map((em) => (
                      <p key={em} className="text-xs font-mono text-foreground break-all">{em}</p>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Upcoming Sessions */}
            <SectionCard title="Upcoming Sessions" icon={CalendarDays}>
              <div className="space-y-3">
                {upcomingSessions.map((s) => (
                  <div key={s.id} className="flex items-start gap-3 rounded-lg border border-border bg-sidebar p-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <CalendarDays className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{s.candidateName}</p>
                      <p className="text-xs text-muted-foreground">{s.type}</p>
                      <p className="mt-1 text-xs font-medium text-primary">{s.date} · {s.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Notifications */}
            <SectionCard title="Notification Preferences" icon={Bell}>
              <div className="space-y-4">
                {(
                  [
                    { key: "newAssignment", label: "New Assignment", desc: "When a candidate is assigned" },
                    { key: "sessionReminder", label: "Session Reminders", desc: "24h before a scheduled session" },
                    { key: "candidateUpdate", label: "Candidate Updates", desc: "Progress milestones reached" },
                    { key: "weeklyReport", label: "Weekly Report", desc: "Summary every Monday morning" },
                  ] as { key: keyof NotifPrefs; label: string; desc: string }[]
                ).map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                    <Toggle checked={notifPrefs[key]} onChange={(v) => handleNotifToggle(key, v)} />
                  </div>
                ))}
                {notifSaving && (
                  <p className="text-right text-xs text-muted-foreground">Saving…</p>
                )}
              </div>
            </SectionCard>
          </div>
        )}
      </div>
      )}

      {/* Edit Modal */}
      {editOpen && user && canEdit && (
        <EditProfileModal
          user={user}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => setUser(updated)}
        />
      )}
    </div>
  );
}
