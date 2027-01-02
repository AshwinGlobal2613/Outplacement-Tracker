import { NextRequest, NextResponse } from "next/server";
import { getCandidates, getUsers } from "@/lib/db";
import { sendInvoiceOverdueEmail, type OverdueInvoiceRow } from "@/lib/email";
import { daysOverdue, formatInvoiceDate, invoiceDueDate, isInvoiceOverdue } from "@/lib/invoice";

export const dynamic = "force-dynamic";

// Daily. Emails every admin when an invoice has newly passed its due date, and a full
// roll-up of everything still overdue every Monday.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const isMonday = now.getUTCDay() === 1;

  const [candidates, users] = await Promise.all([getCandidates(), getUsers()]);

  const rows: OverdueInvoiceRow[] = candidates
    .filter((c) => c.invoiceStatus === "Raised" && isInvoiceOverdue(c.invoiceDate, today))
    .map((c) => {
      const due = invoiceDueDate(c.invoiceDate)!;
      const days = daysOverdue(c.invoiceDate, today);
      return {
        candidateId: c.id,
        candidateName: c.candidateName,
        clientName: c.clientName,
        invoiceDate: formatInvoiceDate(c.invoiceDate!),
        dueDate: formatInvoiceDate(due),
        daysOverdue: days,
        amount: c.budget ? `${c.budgetCurrency || "AED"} ${c.budget.toLocaleString("en-US")}` : "",
        isNew: days === 1, // the first day after the due date
      };
    })
    .sort((a, b) => b.daysOverdue - a.daysOverdue);

  const hasNew = rows.some((r) => r.isNew);
  if (rows.length === 0 || (!hasNew && !isMonday)) {
    return NextResponse.json({ ok: true, overdue: rows.length, emailed: 0 });
  }

  const admins = users.filter((u) => u.role === "admin" && !u.disabled && u.email);
  let emailed = 0;
  for (const admin of admins) {
    try {
      await sendInvoiceOverdueEmail(admin.email, admin.name, rows);
      emailed++;
    } catch (err) {
      console.error(`[invoice-overdue] Email failed for ${admin.name}:`, err);
    }
  }
  return NextResponse.json({ ok: true, overdue: rows.length, emailed });
}
