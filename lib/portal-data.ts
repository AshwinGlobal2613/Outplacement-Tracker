export const PORTAL_KEYS = ["actionPlan", "myJobs"] as const;
export type PortalKey = (typeof PORTAL_KEYS)[number];

export function isPortalKey(key: unknown): key is PortalKey {
  return typeof key === "string" && (PORTAL_KEYS as readonly string[]).includes(key);
}

const JOB_STATUSES = ["Saved", "Applied", "Interview", "Offer", "Closed", "Archived"];

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function strList(v: unknown, maxItems: number, maxLen: number): string[] | null {
  if (!Array.isArray(v) || v.length > maxItems) return null;
  const out = new Set<string>();
  for (const item of v) {
    if (typeof item !== "string") return null;
    out.add(item.slice(0, maxLen));
  }
  return [...out];
}

function opt(v: unknown, max: number): string | undefined {
  return str(v, max) || undefined;
}

function safeUrl(v: unknown): string | undefined {
  const s = str(v, 500).trim();
  return /^https?:\/\//i.test(s) ? s : undefined;
}

// Returns a cleaned value, or null when the input is not acceptable.
export function sanitizePortalValue(key: PortalKey, value: unknown): unknown {
  if (key === "actionPlan") {
    if (!value || typeof value !== "object") return null;
    const v = value as Record<string, unknown>;
    const completed = strList(v.completed, 100, 40);
    const skipped = strList(v.skipped, 100, 40);
    return completed && skipped ? { completed, skipped } : null;
  }

  if (key === "myJobs") {
    if (!Array.isArray(value) || value.length > 500) return null;
    const jobs = [];
    for (const raw of value) {
      if (!raw || typeof raw !== "object") return null;
      const j = raw as Record<string, unknown>;
      const id = str(j.id, 64);
      if (!id) return null;
      jobs.push({
        id,
        jobTitle: str(j.jobTitle, 200),
        company: str(j.company, 200),
        location: opt(j.location, 200),
        dateSaved: str(j.dateSaved, 32),
        followUpDate: opt(j.followUpDate, 32),
        status: JOB_STATUSES.includes(j.status as string) ? j.status : "Saved",
        applyLink: safeUrl(j.applyLink),
        notes: opt(j.notes, 5000),
      });
    }
    return jobs;
  }

  return null;
}
