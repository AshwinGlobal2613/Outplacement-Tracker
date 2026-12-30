import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUsers } from "@/lib/db";

export const dynamic = "force-dynamic";

// Team directory for staff. Public profile fields only: no email, phone,
// timezone or LinkedIn. Contact details are served by /api/users/[id] and only
// to admins and the profile owner.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin" && session.user.role !== "team_member") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await getUsers();
  const members = users
    .filter((u) => !u.disabled && (u.role === "admin" || u.role === "team_member"))
    .map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      bio: u.profile?.bio ?? "",
      yearsExperience: u.profile?.yearsExperience ?? null,
      specialisations: u.profile?.specialisations ?? [],
      industries: u.profile?.industries ?? [],
      languages: u.profile?.languages ?? [],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return NextResponse.json(members);
}
