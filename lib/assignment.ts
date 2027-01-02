// Who is assigned to a candidate.
//
// Assignments are stored as staff user ids (candidate.leadCoachIds / supportIds). The free-text
// Lead Coach and Support columns remain for display, and are the fallback for candidates that
// have not been migrated to ids yet. The ids are derived from the names whenever an admin saves
// the text (see deriveAssignmentIds), so renaming a staff account no longer breaks assignment.

export interface StaffRef { id: string; name: string }

export interface Assignable {
  leadCoach?: string | null;
  support?: string | null;
  leadCoachIds?: string[] | null;
  supportIds?: string[] | null;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

// The Lead Coach / Support columns can each hold several people ("Ashwin Noronha,Saima Asghar",
// "Mehvish,Ashwin"), sometimes just a first name.
export function splitNames(field: string | null | undefined): string[] {
  return (field ?? "")
    .split(/[,;&/\n]|\band\b/i)
    .map(norm)
    .filter(Boolean);
}

function nameMatches(names: string[], fullName: string): boolean {
  const full = norm(fullName);
  return names.some((a) => full === a || full.startsWith(a + " "));
}

export type AssignedRole = "lead_coach" | "support";

export function hasStoredAssignment(c: Assignable): boolean {
  return (c.leadCoachIds?.length ?? 0) + (c.supportIds?.length ?? 0) > 0;
}

// The role the staff member holds on the candidate, or null if unassigned.
// Lead coach wins when they appear in both columns.
export function assignedRole(c: Assignable, staff: StaffRef): AssignedRole | null {
  if (hasStoredAssignment(c)) {
    if (c.leadCoachIds?.includes(staff.id)) return "lead_coach";
    if (c.supportIds?.includes(staff.id)) return "support";
    return null;
  }
  // Not migrated yet: fall back to the names
  if (nameMatches(splitNames(c.leadCoach), staff.name)) return "lead_coach";
  if (nameMatches(splitNames(c.support), staff.name)) return "support";
  return null;
}

// Everyone assigned to the candidate, lead coaches first, each person once.
export function assignedStaff<U extends StaffRef>(c: Assignable, users: U[]): { user: U; role: AssignedRole }[] {
  const out: { user: U; role: AssignedRole }[] = [];
  for (const user of users) {
    const role = assignedRole(c, user);
    if (role) out.push({ user, role });
  }
  return out.sort((a, b) => (a.role === b.role ? a.user.name.localeCompare(b.user.name) : a.role === "lead_coach" ? -1 : 1));
}

export interface ResolvedNames {
  ids: string[];
  unresolved: string[]; // no staff account matches
  ambiguous: string[]; // more than one staff account matches, so none was guessed
}

// Turn the names in a Lead Coach / Support field into staff ids. An exact full-name match wins;
// otherwise a name that is the leading word(s) of exactly one staff name ("Mehvish") matches it.
export function resolveStaffIds(field: string | null | undefined, staff: StaffRef[]): ResolvedNames {
  const ids: string[] = [];
  const unresolved: string[] = [];
  const ambiguous: string[] = [];
  for (const a of splitNames(field)) {
    let found = staff.filter((s) => norm(s.name) === a);
    if (found.length === 0) found = staff.filter((s) => norm(s.name).startsWith(a + " "));
    if (found.length === 1) { if (!ids.includes(found[0].id)) ids.push(found[0].id); }
    else if (found.length === 0) unresolved.push(a);
    else ambiguous.push(a);
  }
  return { ids, unresolved, ambiguous };
}

export function deriveAssignmentIds(
  leadCoach: string | null | undefined,
  support: string | null | undefined,
  staff: StaffRef[]
) {
  const lead = resolveStaffIds(leadCoach, staff);
  const sup = resolveStaffIds(support, staff);
  return {
    leadCoachIds: lead.ids,
    supportIds: sup.ids,
    unresolved: [...lead.unresolved, ...sup.unresolved],
    ambiguous: [...lead.ambiguous, ...sup.ambiguous],
  };
}
