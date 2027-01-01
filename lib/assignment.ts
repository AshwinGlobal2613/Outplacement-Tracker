// Who is assigned to a candidate. The Lead Coach and Support columns are free text
// and can each hold several people ("Ashwin Noronha,Saima Asghar", "Mehvish,Ashwin"),
// sometimes just a first name. A name matches the staff member when it equals their
// full name or is the leading whole-word part of it ("Ashwin" matches "Ashwin Noronha").

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function splitNames(field: string | null | undefined): string[] {
  return (field ?? "")
    .split(/[,;&/\n]|\band\b/i)
    .map(norm)
    .filter(Boolean);
}

function matches(names: string[], fullName: string): boolean {
  const full = norm(fullName);
  return names.some((a) => full === a || full.startsWith(a + " "));
}

export type AssignedRole = "lead_coach" | "support";

// Returns the role the staff member holds on the candidate, or null if unassigned.
// Lead coach wins when they appear in both columns.
export function assignedRole(
  candidate: { leadCoach?: string | null; support?: string | null },
  staffName: string
): AssignedRole | null {
  if (matches(splitNames(candidate.leadCoach), staffName)) return "lead_coach";
  if (matches(splitNames(candidate.support), staffName)) return "support";
  return null;
}
