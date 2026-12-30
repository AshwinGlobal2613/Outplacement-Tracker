import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getPortalData, savePortalDataKey } from "@/lib/db";
import { isPortalKey, sanitizePortalValue } from "@/lib/portal-data";

export const dynamic = "force-dynamic";

async function currentCandidateId(): Promise<{ id: string } | NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "candidate") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = session.user.candidateId;
  if (!id) return NextResponse.json({ error: "No candidate linked to this account" }, { status: 400 });
  return { id };
}

export async function GET() {
  const who = await currentCandidateId();
  if (who instanceof NextResponse) return who;
  try {
    return NextResponse.json({ data: await getPortalData(who.id) });
  } catch (err) {
    console.error("[portal-data:get]", err);
    return NextResponse.json({ error: "Portal storage unavailable" }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  const who = await currentCandidateId();
  if (who instanceof NextResponse) return who;

  const body = await req.json().catch(() => null);
  if (!body || !isPortalKey(body.key)) return NextResponse.json({ error: "Unknown key" }, { status: 400 });

  const clean = sanitizePortalValue(body.key, body.value);
  if (clean === null) return NextResponse.json({ error: "Invalid value" }, { status: 400 });

  try {
    await savePortalDataKey(who.id, body.key, clean);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[portal-data:put]", err);
    return NextResponse.json({ error: "Portal storage unavailable" }, { status: 503 });
  }
}
