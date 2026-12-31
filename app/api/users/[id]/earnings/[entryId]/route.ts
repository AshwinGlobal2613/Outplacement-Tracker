import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCandidateById, updateEarning, deleteEarning } from "@/lib/db";
import { parseEarningInput } from "@/lib/earnings";

type Ctx = { params: { id: string; entryId: string } };

export async function PUT(req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = parseEarningInput(await req.json().catch(() => null), true);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { candidateId, ...rest } = parsed.value;

  const updates: Parameters<typeof updateEarning>[2] = { ...rest };
  if (candidateId !== undefined) {
    const candidate = await getCandidateById(candidateId);
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 400 });
    updates.candidateId = candidate.id;
    updates.candidateName = candidate.candidateName;
  }

  try {
    const entry = await updateEarning(params.entryId, params.id, updates);
    if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(entry);
  } catch (err) {
    console.error("[PUT earnings]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not update entry" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const ok = await deleteEarning(params.entryId, params.id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE earnings]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not delete entry" }, { status: 500 });
  }
}
