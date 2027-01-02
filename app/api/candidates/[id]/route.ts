import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/lib/auth";
import { isValidIsoDate } from "@/lib/invoice";
import {
  getCandidateById,
  updateCandidate,
  deleteCandidate,
  createNotificationsForAllUsers,
  addActivityLog,
  getUsers,
} from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { assignedStaff, deriveAssignmentIds } from "@/lib/assignment";
import { sendMilestoneUpdateEmail } from "@/lib/email";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const candidate = await getCandidateById(params.id);
  if (!candidate) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(candidate);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  if (body.invoiceDate !== undefined && body.invoiceDate !== null && !isValidIsoDate(body.invoiceDate)) {
    return NextResponse.json({ error: "Invalid invoice date" }, { status: 400 });
  }
  // A raised invoice must carry its date; the due date is calculated from it.
  if (body.invoiceStatus === "Raised" && body.invoiceDate === undefined) {
    const current = await getCandidateById(params.id);
    if (!current?.invoiceDate) {
      return NextResponse.json({ error: "Invoice date is required when an invoice is raised" }, { status: 400 });
    }
  }
  // Resetting to Not Raised clears the date
  if (body.invoiceStatus === "Not Raised" && body.invoiceDate === undefined) body.invoiceDate = null;

  // Fetch current candidate to detect status transition
  const before = await getCandidateById(params.id);

  // The invoice update log is append-only and stamped here (never trusted from the client),
  // so a stale full-candidate save can't overwrite it.
  const newInvoiceUpdate = typeof body.invoiceUpdate === "string" ? body.invoiceUpdate.trim() : "";
  delete body.invoiceUpdate;
  delete body.invoiceUpdates;
  if (newInvoiceUpdate) {
    if (session.user.role !== "admin") return NextResponse.json({ error: "Only admins can add invoice updates" }, { status: 403 });
    if (newInvoiceUpdate.length > 1000) return NextResponse.json({ error: "Update is too long (max 1000 characters)" }, { status: 400 });
    if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });
    body.invoiceUpdates = [
      ...(before.invoiceUpdates ?? []),
      {
        id: `inv_${uuidv4().slice(0, 8)}`,
        text: newInvoiceUpdate,
        createdAt: new Date().toISOString(),
        by: session.user.name || session.user.email || "Admin",
      },
    ];
  }

  // Assignments are stored by staff id. Ids are never taken from the client: they are re-derived
  // from the Lead Coach / Support text whenever an admin changes it.
  delete body.leadCoachIds;
  delete body.supportIds;
  const coachTextChanged =
    (body.leadCoach !== undefined && body.leadCoach !== before?.leadCoach) ||
    (body.support !== undefined && body.support !== before?.support);
  if (coachTextChanged) {
    const staff = (await getUsers()).filter((u) => u.role === "admin" || u.role === "team_member");
    const ids = deriveAssignmentIds(body.leadCoach ?? before?.leadCoach, body.support ?? before?.support, staff);
    body.leadCoachIds = ids.leadCoachIds;
    body.supportIds = ids.supportIds;
  }

  // Auto-set discDone based on whether discStyle is filled in
  if (body.discStyle !== undefined) {
    body.discDone = body.discStyle?.trim() ? "Done" : "Not Done";
  }

  const updated = await updateCandidate(params.id, { ...body, updatedBy: session.user.id });
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Send Slack notification when status changes to "completed"
  const becameCompleted = body.status === "completed" && before?.status !== "completed";
  if (becameCompleted && process.env.SLACK_WEBHOOK_URL) {
    const lines = [
      `✅ *Program Completed: ${updated.candidateName}*`,
      updated.clientName ? `*Client:* ${updated.clientName}` : null,
      updated.partner ? `*Partner:* ${updated.partner}` : null,
      updated.leadCoach ? `*Lead Coach:* ${updated.leadCoach}` : null,
      updated.duration ? `*Duration:* ${updated.duration}` : null,
      updated.newPlacement ? `*New Placement:* ${updated.newPlacement}` : null,
      updated.position ? `*Position:* ${updated.position}` : null,
      `*Marked completed by:* ${session.user.name || session.user.email}`,
    ].filter(Boolean).join("\n");

    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: lines }),
    }).catch(() => {}); // non-blocking — don't fail the request if Slack is down
  }

  await addActivityLog({
    id: `log_${uuidv4().slice(0, 8)}`,
    userId: session.user.id,
    userName: session.user.name || "Unknown",
    action: "updated",
    entityType: "candidate",
    entityId: updated.id,
    entityName: updated.candidateName,
    createdAt: new Date().toISOString(),
  });

  await createNotificationsForAllUsers(
    session.user.id,
    `${session.user.name} updated candidate: ${updated.candidateName}`,
    `/outplacement/candidates/${updated.id}`
  );

  // Detect newly completed milestones and notify assigned coaches
  if (body.progress && before?.progress) {
    const MILESTONE_LABELS: Record<string, string> = {
      introductorySession: "Introductory Session",
      cvSessions: "CV Sessions",
      linkedinProfile: "LinkedIn Profile",
      profiling: "Profiling",
      networkingPersonalBranding: "Networking & Personal Branding",
    };
    const newlyCompleted = Object.entries(MILESTONE_LABELS)
      .filter(([key]) => body.progress[key] === true && !(before.progress as unknown as Record<string, boolean>)[key])
      .map(([, label]) => label);

    if (newlyCompleted.length > 0) {
      getUsers().then((users) => {
        const assigned = assignedStaff(updated, users.filter((u) => (u.role === "admin" || u.role === "team_member") && !u.disabled));
        for (const { user } of assigned) {
          {
            notifyUser(
              user.id,
              "candidateUpdate",
              {
                message: `${updated.candidateName} completed: ${newlyCompleted.join(", ")}`,
                link: `/outplacement/candidates/${updated.id}`,
              },
              (to, coachName) => sendMilestoneUpdateEmail(to, coachName, updated.candidateName, updated.id, newlyCompleted)
            ).catch(() => {});
          }
        }
      }).catch(() => {});
    }
  }

  return NextResponse.json(updated);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const candidate = await getCandidateById(params.id);
  if (!candidate) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await deleteCandidate(params.id);

  await addActivityLog({
    id: `log_${uuidv4().slice(0, 8)}`,
    userId: session.user.id,
    userName: session.user.name || "Unknown",
    action: "deleted",
    entityType: "candidate",
    entityId: params.id,
    entityName: candidate.candidateName,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ success: true });
}
