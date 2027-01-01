import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { v4 as uuidv4 } from "uuid";
import { authOptions } from "@/lib/auth";
import { bulkUpdateAdminStatuses, addActivityLog } from "@/lib/db";
import { isValidIsoDate } from "@/lib/invoice";

export const dynamic = "force-dynamic";

const INVOICE = ["Not Raised", "Raised", "Cleared"];
const COSTING = ["Not Done", "To be reviewed", "Done"];

// Admin-only: change the invoice and/or costing status of many candidates at once.
// Writes one audit-log entry per candidate but sends no per-candidate notifications.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.ids)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const ids: string[] = Array.from(new Set(body.ids.filter((x: unknown): x is string => typeof x === "string" && !!x)));
  if (ids.length === 0) return NextResponse.json({ error: "No candidates selected" }, { status: 400 });
  if (ids.length > 200) return NextResponse.json({ error: "Too many candidates (max 200)" }, { status: 400 });

  const updates: Parameters<typeof bulkUpdateAdminStatuses>[1] = {};
  if (body.invoiceStatus !== undefined) {
    if (!INVOICE.includes(body.invoiceStatus)) return NextResponse.json({ error: "Invalid invoice status" }, { status: 400 });
    updates.invoiceStatus = body.invoiceStatus;
    if (body.invoiceStatus === "Raised") {
      if (!isValidIsoDate(body.invoiceDate)) return NextResponse.json({ error: "Invoice date is required when an invoice is raised" }, { status: 400 });
      updates.invoiceDate = body.invoiceDate;
    } else if (body.invoiceStatus === "Not Raised") {
      updates.invoiceDate = null;
    } // Cleared keeps whatever date each candidate already has
  }
  if (body.costingStatus !== undefined) {
    if (!COSTING.includes(body.costingStatus)) return NextResponse.json({ error: "Invalid costing status" }, { status: 400 });
    updates.costingStatus = body.costingStatus;
  }
  if (updates.invoiceStatus === undefined && updates.costingStatus === undefined) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const updated = await bulkUpdateAdminStatuses(ids, updates, session.user.id);
    const what = [
      updates.invoiceStatus ? `invoice → ${updates.invoiceStatus}` : null,
      updates.costingStatus ? `costing → ${updates.costingStatus}` : null,
    ].filter(Boolean).join(", ");
    await Promise.allSettled(
      updated.map((c) =>
        addActivityLog({
          id: `log_${uuidv4().slice(0, 8)}`,
          userId: session.user.id,
          userName: session.user.name || "Unknown",
          action: `bulk updated (${what})`,
          entityType: "candidate",
          entityId: c.id,
          entityName: c.candidateName,
          createdAt: new Date().toISOString(),
        })
      )
    );
    return NextResponse.json({ updated: updated.length, ids: updated.map((c) => c.id) });
  } catch (err) {
    console.error("[POST candidates/bulk]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not update candidates" }, { status: 500 });
  }
}
