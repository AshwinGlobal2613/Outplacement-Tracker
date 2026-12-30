"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";

type Member = {
  id: string;
  name: string;
  role: "admin" | "team_member";
  bio: string;
  yearsExperience: number | null;
  specialisations: string[];
  industries: string[];
  languages: string[];
};

function initialsOf(name: string) {
  return name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/members")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setMembers)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [m.name, ...m.specialisations, ...m.industries, ...m.languages].some((s) => s.toLowerCase().includes(q))
    );
  }, [members, query]);

  return (
    <div>
      <PageHeader title="Members" description="Browse the profiles of everyone on the team" />
      <div className="space-y-5 p-4 sm:p-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, specialism, industry or language"
            className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading members…</p>
        ) : failed ? (
          <p className="text-sm text-muted-foreground">Couldn&apos;t load the team. Refresh the page to try again.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No members match &ldquo;{query}&rdquo;.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((m) => (
              <Link
                key={m.id}
                href={`/outplacement/admin/users/${m.id}`}
                className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                    {initialsOf(m.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground group-hover:text-primary">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.role === "admin" ? "Admin" : "Team Member"}
                      {m.yearsExperience ? ` · ${m.yearsExperience} yrs experience` : ""}
                    </p>
                  </div>
                </div>
                {m.bio && <p className="line-clamp-3 text-sm text-muted-foreground">{m.bio}</p>}
                {m.specialisations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.specialisations.slice(0, 4).map((s) => (
                      <span key={s} className={cn("rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary")}>
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
