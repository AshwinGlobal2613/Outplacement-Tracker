import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { getUserById, updateUser, deleteUser, getCandidateById } from "@/lib/db";
import type { User } from "@/lib/types";

// A candidate's assigned team is the lead coach and support names on their record
// (free text, support may list several people, often just a first name such as
// "Ashwin"). Match the full name, or a leading whole-word part of it; staff accounts only.
async function isAssignedTeamMember(candidateId: string | undefined, target: User): Promise<boolean> {
  if (!candidateId) return false;
  if (target.role !== "admin" && target.role !== "team_member") return false;
  const candidate = await getCandidateById(candidateId);
  if (!candidate) return false;
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const assigned = [candidate.leadCoach, ...(candidate.support ?? "").split(/[,;&/]|\band\b/i)]
    .map(norm)
    .filter(Boolean);
  const full = norm(target.name);
  return assigned.some((a) => full === a || full.startsWith(a + " "));
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await getUserById(params.id);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { password: _pw, ...safe } = user;
  const isAdmin = session.user.role === "admin";
  const isSelf = session.user.id === params.id;

  // Candidates may only view the team members assigned to them (lead coach /
  // support), and for those they see the full profile including contact info.
  if (session.user.role === "candidate" && !isSelf) {
    if (!(await isAssignedTeamMember(session.user.candidateId, user))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const {
      notificationPreferences: _np, disabled: _d, mustChangePassword: _mcp, ...candidateView
    } = safe;
    return NextResponse.json(candidateView);
  }

  // Other non-admins viewing someone else's profile get no contact details
  if (!isAdmin && !isSelf) {
    const {
      notificationPreferences: _np, disabled: _d, mustChangePassword: _mcp,
      additionalEmails: _ae, email: _em, phone: _ph, profile, ...publicSafe
    } = safe;
    const { timezone: _tz, linkedinUrl: _li, ...publicProfile } = profile ?? {};
    return NextResponse.json({ ...publicSafe, profile: publicProfile });
  }
  return NextResponse.json(safe);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Allow admins to update anyone; allow users to update their own profile only
  const isSelf = session.user.id === params.id;
  if (session.user.role !== "admin" && !isSelf) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) updates.name = body.name;
  if (body.email !== undefined) updates.email = body.email;
  if (body.phone !== undefined) updates.phone = body.phone;
  if (body.additionalEmails !== undefined) updates.additionalEmails = body.additionalEmails;
  if (body.role !== undefined) updates.role = body.role;
  // Sync clientCompany: set it when role is client, clear it when switching away from client
  if (body.role === "client") {
    updates.clientCompany = body.clientCompany ?? "";
    updates.candidateId = undefined;
  } else if (body.role === "candidate") {
    updates.candidateId = body.candidateId ?? "";
    updates.clientCompany = undefined;
  } else if (body.role !== undefined) {
    // Switched to admin/team_member — clear both portal fields
    updates.clientCompany = undefined;
    updates.candidateId = undefined;
  } else {
    // Role unchanged — allow updating individual fields
    if (body.clientCompany !== undefined) updates.clientCompany = body.clientCompany;
    if (body.candidateId  !== undefined) updates.candidateId  = body.candidateId;
  }
  // Only admins can change sensitive access fields
  if (session.user.role === "admin") {
    if (body.disabled !== undefined) updates.disabled = body.disabled;
    if (body.mustChangePassword !== undefined) updates.mustChangePassword = body.mustChangePassword;
  }
  if (body.profile !== undefined) updates.profile = body.profile;
  if (body.notificationPreferences !== undefined) updates.notificationPreferences = body.notificationPreferences;

  if (body.password && body.password.length >= 8) {
    updates.password = await bcrypt.hash(body.password, 10);
    // When admin resets a password, clear the force-change flag
    updates.mustChangePassword = false;
  }

  let updated;
  try {
    updated = await updateUser(params.id, updates);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[updateUser]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { password: _p2, ...safe } = updated;
  return NextResponse.json(safe);
}

export async function DELETE(_req2: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (params.id === session.user.id) {
    return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 });
  }
  const success = await deleteUser(params.id);
  if (!success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
