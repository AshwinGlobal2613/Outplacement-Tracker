import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCandidateById, getUsers } from "@/lib/db";
import { assignedRole } from "@/lib/assignment";

export const dynamic = "force-dynamic";

// The signed-in candidate's own team: the lead coach(es) and support people on their record.
// Candidates are entitled to see these people's contact details, and nobody else's.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "candidate") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const candidateId = session.user.candidateId;
  if (!candidateId) return NextResponse.json({ error: "No candidate linked to this account" }, { status: 400 });

  const [candidate, users] = await Promise.all([getCandidateById(candidateId), getUsers()]);
  if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

  const team = users
    .filter((u) => (u.role === "admin" || u.role === "team_member") && !u.disabled)
    .map((u) => ({ u, role: assignedRole(candidate, u.name) }))
    .filter((x): x is { u: typeof x.u; role: "lead_coach" | "support" } => x.role !== null)
    .sort((a, b) => (a.role === b.role ? a.u.name.localeCompare(b.u.name) : a.role === "lead_coach" ? -1 : 1))
    .map(({ u, role }) => ({
      id: u.id,
      name: u.name,
      role,
      email: u.email,
      phone: u.phone ?? null,
      profile: {
        bio: u.profile?.bio ?? "",
        timezone: u.profile?.timezone ?? "",
        linkedinUrl: u.profile?.linkedinUrl ?? "",
        yearsExperience: u.profile?.yearsExperience ?? null,
        specialisations: u.profile?.specialisations ?? [],
        industries: u.profile?.industries ?? [],
        qualifications: u.profile?.qualifications ?? [],
        languages: u.profile?.languages ?? [],
      },
    }));

  return NextResponse.json({ team });
}
