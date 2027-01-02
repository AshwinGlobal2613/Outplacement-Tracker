import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/lib/auth";
import {
  getCandidates,
  createCandidate,
  createNotificationsForAllUsers,
  addActivityLog,
  getUsers,
} from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { Candidate } from "@/lib/types";
import { sendCandidateAssignedEmail } from "@/lib/email";
import { assignedStaff, deriveAssignmentIds } from "@/lib/assignment";

// Always read live data; never serve a copy cached at build/deploy time.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const candidates = await getCandidates();
    return NextResponse.json(candidates);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[GET /api/candidates]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // All authenticated users can create candidates

  const body = await req.json();
  const now = new Date().toISOString();

  const candidate: Candidate = {
    id: `cand_${uuidv4().slice(0, 8)}`,
    status: body.status || "referred",
    partner: body.partner || "",
    clientName: body.clientName || "",
    candidateName: body.candidateName || "",
    levelOfSupport: body.levelOfSupport || "Low",
    leadCoach: body.leadCoach || "",
    support: body.support || "",
    email: body.email || "",
    whatsapp: body.whatsapp || "",
    linkedin: body.linkedin || "",
    duration: body.duration || "3 Months",
    dateStarted: body.dateStarted || null,
    endDate: body.endDate || null,
    sessionsCompleted: body.sessionsCompleted || 0,
    notes: body.notes || "",
    discStyle: body.discStyle || "",
    jobStatus: body.jobStatus || null,
    newCompany: body.newCompany || null,
    newPlacement: body.newPlacement || null,
    position: body.position || null,
    sector: body.sector || null,
    oldPlacement: body.oldPlacement || null,
    progress: body.progress || {
      introductorySession: false,
      cvSessions: false,
      linkedinProfile: false,
      profiling: false,
      networkingPersonalBranding: false,
    },
    activities: [],
    discDone: body.discDone || "Not Done",
    invoiceStatus: body.invoiceStatus || "Not Raised",
    costingStatus: body.costingStatus || "Not Done",
    createdAt: now,
    updatedAt: now,
    updatedBy: session.user.id,
  };

  // Store who is assigned by staff id (the text columns stay for display)
  const allUsers = await getUsers();
  const staffAccounts = allUsers.filter((u) => u.role === "admin" || u.role === "team_member");
  const ids = deriveAssignmentIds(candidate.leadCoach, candidate.support, staffAccounts);
  candidate.leadCoachIds = ids.leadCoachIds;
  candidate.supportIds = ids.supportIds;

  await createCandidate(candidate);

  await addActivityLog({
    id: `log_${uuidv4().slice(0, 8)}`,
    userId: session.user.id,
    userName: session.user.name || "Unknown",
    action: "created",
    entityType: "candidate",
    entityId: candidate.id,
    entityName: candidate.candidateName,
    createdAt: now,
  });

  await createNotificationsForAllUsers(
    session.user.id,
    `${session.user.name} added new candidate: ${candidate.candidateName}`,
    `/outplacement/candidates/${candidate.id}`
  );

  // Fire-and-forget: notify assigned Lead Coach and Support (respects their preferences)
  try {
    const promises: Promise<void>[] = [];
    for (const { user, role } of assignedStaff(candidate, staffAccounts.filter((u) => !u.disabled))) {
      const label = role === "lead_coach" ? "Lead Coach" : "Support";
      promises.push(
        notifyUser(
          user.id,
          "newAssignment",
          { message: `New candidate assigned: ${candidate.candidateName}`, link: `/outplacement/candidates/${candidate.id}` },
          (to, name) =>
            sendCandidateAssignedEmail(
              to, name, label,
              candidate.candidateName, candidate.id,
              candidate.partner, candidate.levelOfSupport, candidate.duration
            )
        )
      );
    }
    Promise.all(promises).catch((err) => console.error("[notify] Failed to notify assigned users:", err));
  } catch (err) {
    console.error("[notify] Failed to notify assigned users:", err);
  }

  return NextResponse.json(candidate, { status: 201 });
}
