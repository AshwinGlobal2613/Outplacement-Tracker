import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/lib/auth";
import { getUserById, resolveCandidateRefs, getEarningsForUser, createEarning } from "@/lib/db";
import { parseEarningInput, formatMoney, joinNames, EARNING_ROLES } from "@/lib/earnings";
import { sendEarningAddedEmail } from "@/lib/email";

// Earnings are private: only admins and the member themselves can read them,
// and only admins can add or change entries.

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = session.user.role === "admin";
  const isSelf = session.user.id === params.id && session.user.role === "team_member";
  if (!isAdmin && !isSelf) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    return NextResponse.json(await getEarningsForUser(params.id));
  } catch (err) {
    console.error("[GET earnings]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not load earnings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const user = await getUserById(params.id);
  if (!user || (user.role !== "team_member" && user.role !== "admin")) {
    return NextResponse.json({ error: "Earnings can only be tracked for team members" }, { status: 400 });
  }

  const parsed = parseEarningInput(await req.json().catch(() => null), false);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const input = parsed.value;

  const candidates = await resolveCandidateRefs(input.candidateIds!);
  if (!candidates) return NextResponse.json({ error: "Candidate not found" }, { status: 400 });

  try {
    const entry = await createEarning({
      id: `earn_${uuidv4().slice(0, 8)}`,
      userId: params.id,
      candidates,
      role: input.role ?? "lead_coach",
      amount: input.amount!,
      currency: input.currency ?? "AED",
      status: input.status ?? "pending",
      entryDate: input.entryDate ?? new Date().toISOString().slice(0, 10),
      note: input.note ?? "",
      createdBy: session.user.id,
    });

    // Tell the member. A failed email must not undo the saved entry, but the admin is told.
    let emailSent = false;
    if (!user.disabled && user.email) {
      try {
        await sendEarningAddedEmail(user.email, user.name, user.id, {
          candidateName: joinNames(entry.candidates.map((c) => c.name)),
          multiple: entry.candidates.length > 1,
          roleLabel: EARNING_ROLES.find((r) => r.value === entry.role)?.label ?? entry.role,
          amount: formatMoney(entry.amount, entry.currency),
          status: entry.status,
          date: new Date(entry.entryDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
          note: entry.note,
        });
        emailSent = !!process.env.RESEND_API_KEY;
      } catch (err) {
        console.error("[POST earnings] email failed:", err instanceof Error ? err.message : err);
      }
    }
    return NextResponse.json({ ...entry, emailSent }, { status: 201 });
  } catch (err) {
    console.error("[POST earnings]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not save entry" }, { status: 500 });
  }
}
