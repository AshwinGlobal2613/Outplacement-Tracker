import type { Session } from "./types";
import { ESTIMATE_PAYOUT_NOTE } from "./earnings";

const FROM     = `"Global Management Consultants" <${process.env.SMTP_FROM || "team@global-dubai.com"}>`;
const BASE_URL = (process.env.NEXTAUTH_URL || "https://outplacement-tracker-drab.vercel.app").replace(/\/login$/, "");
const YEAR     = new Date().getFullYear();

// ─── Core sender ─────────────────────────────────────────────────────────────

async function sendEmail(to: string, subject: string, html: string): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) { console.warn("[email] RESEND_API_KEY not set — skipping"); return null; }
  const res  = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${JSON.stringify(body)}`);
  return (body as { id?: string }).id ?? null;
}

// ─── Brand colours (from logo.svg) ───────────────────────────────────────────
const C = {
  crimson:  "#BE3758",   // primary brand
  coral:    "#FE5656",   // secondary / hover
  gold:     "#FEDB99",   // warm accent
  mauve:    "#9C889B",   // muted text / labels
  dark:     "#332A3F",   // deepest dark
  bg:       "#1a1428",   // email body bg
  card:     "#231836",   // card/row bg
  cardAlt:  "#1c1230",   // alternate row
  border:   "#2e2040",   // divider
  text:     "#f0eaf5",   // primary text
  muted:    "#9C889B",   // secondary text
};

// ─── Global branded layout wrapper ───────────────────────────────────────────

function layout(content: string): string {
  const logoUrl = `${BASE_URL}/roger.png`;
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f3f0f6;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f0f6;padding:32px 0;">
  <tr><td align="center">
    <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">

      <!-- Header -->
      <tr>
        <td style="background:${C.dark};border-radius:12px 12px 0 0;padding:0;overflow:hidden;">
          <!-- Top accent bar -->
          <div style="height:4px;background:linear-gradient(90deg,${C.crimson},${C.coral},${C.gold});"></div>
          <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 36px 20px;">
            <tr>
              <td valign="middle">
                <img src="${logoUrl}" width="120" height="120" alt="Global Management Consultants"
                     style="display:block;border:0;border-radius:8px;max-width:120px;" />
              </td>
              <td align="right" valign="middle">
                <p style="color:${C.mauve};font-size:10px;margin:0;letter-spacing:0.8px;text-align:right;line-height:1.6;">
                  Outplacement<br>Management System
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="background:${C.bg};padding:32px 36px;">
          ${content}
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:${C.dark};border-radius:0 0 12px 12px;padding:20px 36px;border-top:1px solid ${C.border};">
          <!-- Bottom accent bar -->
          <div style="height:2px;background:linear-gradient(90deg,${C.crimson},${C.coral},${C.gold});margin-bottom:16px;border-radius:1px;"></div>
          <p style="color:${C.mauve};font-size:11px;margin:0 0 4px;text-align:center;">
            <strong style="color:${C.text};">Global Management Consultants</strong> · Dubai, UAE
          </p>
          <p style="color:#5a4e62;font-size:11px;margin:0;text-align:center;">
            © ${YEAR} Global Management Consultants ·
            <a href="https://global-dubai.com" style="color:${C.mauve};text-decoration:none;">global-dubai.com</a>
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function detailsTable(rows: [string, string][]): string {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:8px;padding:0;margin:0 0 24px;overflow:hidden;border:1px solid ${C.border};">
    ${rows.map(([label, value], i) => `
    <tr style="background:${i % 2 === 0 ? C.card : C.cardAlt};">
      <td style="color:${C.mauve};font-size:13px;padding:9px 16px;width:38%;white-space:nowrap;">${label}</td>
      <td style="color:${C.text};font-size:13px;padding:9px 16px;font-weight:500;">${value}</td>
    </tr>`).join("")}
  </table>`;
}

function ctaButton(text: string, href: string): string {
  return `<table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr><td style="border-radius:8px;background:linear-gradient(135deg,${C.crimson},${C.coral});">
      <a href="${href}" style="display:inline-block;padding:13px 30px;color:#fff;font-size:14px;font-weight:700;text-decoration:none;border-radius:8px;letter-spacing:0.3px;">${text}</a>
    </td></tr>
  </table>`;
}

function divider(): string {
  return `<div style="height:1px;background:linear-gradient(90deg,${C.crimson}40,${C.border},transparent);margin:24px 0;"></div>`;
}

function footerLink(text: string, href: string): string {
  return `<a href="${href}" style="color:${C.crimson};font-size:12px;text-decoration:none;font-weight:500;">${text} →</a>`;
}

// ─── Password Reset ───────────────────────────────────────────────────────────

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string): Promise<void> {
  await sendEmail(to, "Reset Your Password — Global Management Consultants", layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">Password Reset Request 🔐</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:#f0eaf5;">${name}</strong>, we received a request to reset your password.
      This link expires in <strong style="color:#f0eaf5;">1 hour</strong>.
    </p>
    ${ctaButton("Reset Password", resetUrl)}
    <p style="color:#475569;font-size:12px;margin:0 0 4px;">Or copy this link:</p>
    <p style="color:#6366f1;font-size:12px;word-break:break-all;margin:0 0 24px;">${resetUrl}</p>
    ${divider()}
    <p style="color:#475569;font-size:12px;margin:0;">If you didn't request a password reset, you can safely ignore this email.</p>
  `));
}

// ─── Invite ───────────────────────────────────────────────────────────────────

export async function sendInviteEmail(to: string, name: string, tempPassword: string): Promise<void> {
  await sendEmail(to, "You've been invited to Global Management Consultants OMS", layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">You're Invited 🎉</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:#f0eaf5;">${name}</strong>, your account on the
      <strong style="color:#f0eaf5;">Global Management Consultants OMS</strong> has been created.
      Use the temporary password below to sign in — you'll be asked to set a new password immediately.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#231836;border-radius:8px;margin:0 0 20px;text-align:center;">
      <tr><td style="padding:20px;">
        <p style="color:#64748b;font-size:11px;margin:0 0 8px;text-transform:uppercase;letter-spacing:1.5px;">Temporary Password</p>
        <p style="color:#BE3758;font-size:26px;font-weight:700;font-family:monospace;margin:0;letter-spacing:3px;">${tempPassword}</p>
      </td></tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#231836;border-radius:8px;margin:0 0 24px;">
      <tr><td style="padding:14px 16px;">
        <p style="color:#64748b;font-size:12px;margin:0 0 4px;">Signing in with</p>
        <p style="color:#f0eaf5;font-weight:600;margin:0;font-size:14px;">${to}</p>
      </td></tr>
    </table>
    ${ctaButton("Sign In Now", `${BASE_URL}/login`)}
    ${divider()}
    <p style="color:#475569;font-size:12px;margin:0;">This password is temporary. If you weren't expecting this, contact your administrator.</p>
  `));
}

// ─── Candidate Assigned ───────────────────────────────────────────────────────

export async function sendCandidateAssignedEmail(
  to: string, recipientName: string, role: "Lead Coach" | "Support",
  candidateName: string, candidateId: string, partner: string,
  levelOfSupport: string, duration: string
): Promise<void> {
  const candidateUrl = `${BASE_URL}/outplacement/candidates/${candidateId}`;
  await sendEmail(to, `New Candidate Assigned — ${candidateName}`, layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">New Candidate Assigned 👤</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:#f0eaf5;">${recipientName}</strong>, a new candidate has been assigned to you as
      <strong style="color:#BE3758;">${role}</strong>.
    </p>
    ${detailsTable([
      ["Candidate", `<strong>${candidateName}</strong>`],
      ["Partner / Client", partner],
      ["Level of Support", levelOfSupport],
      ["Programme Duration", duration],
      ["Your Role", `<span style="color:#BE3758;font-weight:600;">${role}</span>`],
    ])}
    ${ctaButton("View Candidate Profile", candidateUrl)}
    ${divider()}
    <p style="color:#475569;font-size:12px;margin:0;">Log in to the OMS to view full details and manage the programme.</p>
  `));
}

// ─── Earnings ─────────────────────────────────────────────────────────────────

function escapeHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function sendEarningAddedEmail(
  to: string, name: string, memberId: string,
  e: { candidateName: string; multiple?: boolean; roleLabel: string; amount: string; status: "pending" | "paid"; date: string; note: string }
): Promise<void> {
  const profileUrl = `${BASE_URL}/outplacement/admin/users/${memberId}`;
  const statusHtml = e.status === "paid"
    ? `<span style="color:#34d399;font-weight:600;">Paid</span>`
    : `<span style="color:#fbbf24;font-weight:600;">Pending</span>`;
  const rows: [string, string][] = [
    [e.multiple ? "Candidate programmes" : "Candidate programme", `<strong>${escapeHtml(e.candidateName)}</strong>`],
    ["Your role", escapeHtml(e.roleLabel)],
    ["Amount", `<strong style="color:#BE3758;">${escapeHtml(e.amount)}</strong>`],
    ["Status", statusHtml],
  ];
  if (e.status === "paid") rows.push(["Date paid", escapeHtml(e.date)]);
  const noteLines = [e.note ? escapeHtml(e.note) : "", e.status === "pending" ? `<em>${escapeHtml(ESTIMATE_PAYOUT_NOTE)}</em>` : ""].filter(Boolean);
  if (noteLines.length) rows.push(["Note", noteLines.join("<br>")]);
  await sendEmail(to, `New earning recorded — ${e.candidateName}`, layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">New Earning Recorded</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:#f0eaf5;">${escapeHtml(name)}</strong>, an earning has been added to your tracker.
    </p>
    ${detailsTable(rows)}
    ${ctaButton("View My Earnings", profileUrl)}
    ${divider()}
    <p style="color:#475569;font-size:12px;margin:0;">Open the Earnings tab on your profile to see your full tracker. If something looks wrong, please contact your administrator.</p>
  `));
}

// ─── Welcome ──────────────────────────────────────────────────────────────────

export async function sendWelcomeEmail(to: string, name: string): Promise<void> {
  await sendEmail(to, "Welcome to Global Management Consultants — Your account is ready", layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">Welcome Aboard, ${name}! 👋</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Your account on the <strong style="color:#f0eaf5;">Global Management Consultants</strong> platform
      has been created and is ready to use.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#231836;border-radius:8px;margin:0 0 24px;">
      <tr><td style="padding:14px 16px;">
        <p style="color:#64748b;font-size:12px;margin:0 0 4px;">Signing in with</p>
        <p style="color:#f0eaf5;font-weight:600;margin:0;font-size:14px;">${to}</p>
      </td></tr>
    </table>
    ${ctaButton("Sign In Now", `${BASE_URL}/login`)}
    ${divider()}
    <p style="color:#475569;font-size:12px;margin:0;">If you weren't expecting this email, please contact your administrator.</p>
  `));
}

// ─── Calendar helpers ─────────────────────────────────────────────────────────

function buildGoogleCalendarLink(session: Session, candidateName: string, attendeeEmails: string[]): string {
  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes]   = session.time.split(":").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const startStr = `${year}${pad(month)}${pad(day)}T${pad(hours)}${pad(minutes)}00`;
  const endDate  = new Date(year, month - 1, day, hours, minutes + session.duration);
  const endStr   = `${endDate.getFullYear()}${pad(endDate.getMonth()+1)}${pad(endDate.getDate())}T${pad(endDate.getHours())}${pad(endDate.getMinutes())}00`;
  const description = [
    session.meetingLink ? `Meeting Link: ${session.meetingLink}` : "",
    session.notes ? `Notes: ${session.notes}` : "",
  ].filter(Boolean).join("\n\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${session.title} — ${candidateName}`,
    dates: `${startStr}/${endStr}`,
    details: description,
    location: session.meetingLink || session.location,
  });
  if (attendeeEmails.length) params.append("add", attendeeEmails.join(","));
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const ICS_TIMEZONE = process.env.GOOGLE_CALENDAR_TIMEZONE || "Asia/Dubai";
// Dubai is UTC+4 year-round (no DST). These values are used in the VTIMEZONE block.
const ICS_UTC_OFFSET = "+0400";

function buildICS(session: Session, candidateName: string, attendeeEmails: string[]): string {
  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes]   = session.time.split(":").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const startStr = `${year}${pad(month)}${pad(day)}T${pad(hours)}${pad(minutes)}00`;
  const endDate  = new Date(year, month - 1, day, hours, minutes + session.duration);
  const endStr   = `${endDate.getFullYear()}${pad(endDate.getMonth()+1)}${pad(endDate.getDate())}T${pad(endDate.getHours())}${pad(endDate.getMinutes())}00`;
  const desc = [
    session.meetingLink ? `Meeting Link: ${session.meetingLink}` : "",
    session.notes ? `Notes: ${session.notes}` : "",
  ].filter(Boolean).join("\\n\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Global Management Consultants//OMS//EN",
    "METHOD:REQUEST",
    `X-WR-TIMEZONE:${ICS_TIMEZONE}`,
    // VTIMEZONE is required by RFC 5545 when using TZID — without it Outlook falls back to UTC
    "BEGIN:VTIMEZONE",
    `TZID:${ICS_TIMEZONE}`,
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    `TZOFFSETFROM:${ICS_UTC_OFFSET}`,
    `TZOFFSETTO:${ICS_UTC_OFFSET}`,
    "TZNAME:GST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `DTSTART;TZID=${ICS_TIMEZONE}:${startStr}`,
    `DTEND;TZID=${ICS_TIMEZONE}:${endStr}`,
    `SUMMARY:${session.title} — ${candidateName}`,
    `DESCRIPTION:${desc}`,
    `LOCATION:${session.meetingLink || session.location}`,
    // ORGANIZER is required for Gmail/Outlook to show Accept/Decline and auto-add to calendar
    `ORGANIZER;CN="Global Management Consultants":mailto:${process.env.SMTP_FROM || "team@global-dubai.com"}`,
    ...attendeeEmails.map((e) => `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:${e}`),
    `UID:${session.id}@gmc-oms`,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}

// ─── Session Invite ───────────────────────────────────────────────────────────

export async function sendSessionInviteEmail(
  to: string, recipientName: string, recipientRole: string,
  session: Session, candidateName: string, candidateId: string,
  allAttendeeEmails: string[],
  gcalInviteSent = false  // true = GCal already sent the calendar invite; send plain confirmation only
): Promise<void> {
  const googleLink  = buildGoogleCalendarLink(session, candidateName, allAttendeeEmails);
  const icsContent  = gcalInviteSent ? null : buildICS(session, candidateName, allAttendeeEmails);
  const icsBase64   = icsContent ? Buffer.from(icsContent).toString("base64") : null;
  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes]   = session.time.split(":").map(Number);
  const formattedDate = new Date(year, month - 1, day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const formattedTime = `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}`;
  const durationLabel = session.duration < 60 ? `${session.duration} minutes`
    : session.duration === 60 ? "1 hour"
    : `${Math.floor(session.duration/60)}h ${session.duration%60 ? session.duration%60+"m" : ""}`.trim();
  const candidateUrl = `${BASE_URL}/outplacement/candidates/${candidateId}`;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) { console.warn("[email] RESEND_API_KEY not set"); return; }

  const rows: [string, string][] = [
    ["Session",   `<strong>${session.title}</strong>`],
    ["Candidate", candidateName],
    ["Date",      formattedDate],
    ["Time",      `<strong>${formattedTime}</strong>`],
    ["Duration",  durationLabel],
    ["Location",  session.location],
    ...(session.meetingLink ? [["Meeting Link", `<a href="${session.meetingLink}" style="color:#BE3758;">${session.meetingLink}</a>`] as [string,string]] : []),
    ...(session.notes ? [["Notes", `<span style="color:#9C889B;">${session.notes}</span>`] as [string,string]] : []),
  ];

  const html = layout(`
    <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">Session Scheduled 📅</h2>
    <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:#f0eaf5;">${recipientName}</strong>, a coaching session has been scheduled
      ${recipientRole ? `— you are the <strong style="color:#f0eaf5;">${recipientRole}</strong>.` : "."}
    </p>
    ${detailsTable(rows)}
    ${gcalInviteSent
      ? `<p style="color:#475569;font-size:13px;margin:0 0 24px;">A Google Calendar invite has been sent to your inbox — accept it to add this session to your calendar.</p>`
      : `${ctaButton("Add to Google Calendar", googleLink)}<p style="color:#475569;font-size:12px;margin:-16px 0 24px;">A calendar (.ics) file is also attached — open it to add to Outlook, Apple Calendar, or any other calendar app.</p>`
    }
    ${divider()}
    ${footerLink("View candidate profile in OMS", candidateUrl)}
  `);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM, to,
      subject: `Session Scheduled: ${session.title} — ${candidateName} · ${formattedDate}`,
      html,
      ...(icsBase64 ? { attachments: [{
        filename: `${session.title.replace(/\s+/g,"_")}.ics`,
        content: icsBase64,
        content_type: "text/calendar; method=REQUEST; charset=utf-8",
      }] } : {}),
    }),
  });
  if (!res.ok) { const b = await res.text(); throw new Error(`Resend error ${res.status}: ${b}`); }
}

// ─── Session Cancellation ─────────────────────────────────────────────────────

export async function sendSessionCancellationEmail(
  to: string, recipientName: string, session: Session,
  candidateName: string, candidateId: string
): Promise<void> {
  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes]   = session.time.split(":").map(Number);
  const formattedDate = new Date(year, month - 1, day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const formattedTime = `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}`;
  const candidateUrl  = `${BASE_URL}/outplacement/candidates/${candidateId}`;

  await sendEmail(
    to,
    `Session Cancelled: ${session.title} — ${candidateName} · ${formattedDate}`,
    layout(`
      <h2 style="color:#f87171;margin:0 0 6px;font-size:22px;">Session Cancelled ❌</h2>
      <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
        Hi <strong style="color:#f0eaf5;">${recipientName}</strong>, the following session has been
        <strong style="color:#f87171;">cancelled</strong>.
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#231836;border-radius:8px;margin:0 0 24px;border-left:3px solid #f87171;overflow:hidden;">
        ${[
          ["Session",   `<span style="text-decoration:line-through;">${session.title}</span>`],
          ["Candidate", candidateName],
          ["Date",      `<span style="text-decoration:line-through;color:#9C889B;">${formattedDate}</span>`],
          ["Time",      `<span style="text-decoration:line-through;color:#9C889B;">${formattedTime}</span>`],
          ...(session.location ? [["Location", session.location]] : []),
        ].map(([l,v]) => `<tr><td style="color:#64748b;font-size:13px;padding:8px 16px;width:38%;">${l}</td><td style="color:#f0eaf5;font-size:13px;padding:8px 16px;">${v}</td></tr>`).join("")}
      </table>
      <p style="color:#9C889B;font-size:14px;margin:0 0 24px;line-height:1.6;">
        Please remove this event from your calendar. A new session will be scheduled if required.
      </p>
      ${divider()}
      ${footerLink("View candidate profile in OMS", candidateUrl)}
    `)
  );
}

// ─── Coach Session Reminder (24hr) ───────────────────────────────────────────

export async function sendCoachSessionReminderEmail(
  to: string,
  coachName: string,
  sessions: { candidateName: string; sessionTitle: string; time: string; duration: number; location: string; meetingLink?: string }[],
  date: string
): Promise<void> {
  const formatted = new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const rows = sessions.map((s) =>
    `<tr style="background:${C.card};">
      <td style="padding:10px 16px;vertical-align:top;width:28%;color:${C.mauve};font-size:13px;white-space:nowrap;">${s.time}</td>
      <td style="padding:10px 16px;vertical-align:top;">
        <p style="margin:0;color:${C.text};font-size:13px;font-weight:600;">${s.candidateName}</p>
        <p style="margin:2px 0 0;color:${C.muted};font-size:12px;">${s.sessionTitle} · ${s.duration} min</p>
        ${s.meetingLink ? `<a href="${s.meetingLink}" style="color:#818cf8;font-size:12px;">Join meeting →</a>` : (s.location ? `<p style="margin:2px 0 0;color:${C.muted};font-size:12px;">${s.location}</p>` : "")}
      </td>
    </tr>`
  ).join("");

  await sendEmail(to, `Your sessions tomorrow — ${formatted}`, layout(`
    <h2 style="color:${C.crimson};margin:0 0 6px;font-size:22px;">Sessions Tomorrow ⏰</h2>
    <p style="color:${C.muted};margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:${C.text};">${coachName}</strong>, you have
      <strong style="color:${C.text};">${sessions.length} session${sessions.length > 1 ? "s" : ""}</strong> scheduled for tomorrow, ${formatted}.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:8px;overflow:hidden;border:1px solid ${C.border};margin:0 0 24px;">
      <thead>
        <tr style="background:${C.dark};">
          <th style="padding:10px 16px;text-align:left;color:${C.mauve};font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">Time</th>
          <th style="padding:10px 16px;text-align:left;color:${C.mauve};font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">Candidate & Session</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${ctaButton("Open OMS", `${BASE_URL}/outplacement`)}
    ${divider()}
    <p style="color:${C.muted};font-size:12px;margin:0;">This reminder was sent because you have sessions scheduled tomorrow. Update your notification preferences in your profile.</p>
  `));
}

// ─── Weekly Report (team member) ─────────────────────────────────────────────

export async function sendWeeklyReportEmail(
  to: string,
  name: string,
  stats: {
    mySessions: { candidateName: string; date: string; time: string; title: string }[];
    upcomingSessions: { candidateName: string; date: string; time: string; title: string }[];
    activeCandidates: number;
    newCandidates: number;
    weekLabel: string;
  }
): Promise<void> {
  const sessionRows = (items: typeof stats.mySessions) =>
    items.length === 0
      ? `<tr><td colspan="3" style="padding:12px 16px;color:${C.muted};font-size:13px;font-style:italic;">None</td></tr>`
      : items.map((s) => `
          <tr>
            <td style="padding:9px 16px;color:${C.text};font-size:13px;">${s.date}</td>
            <td style="padding:9px 16px;color:${C.text};font-size:13px;font-weight:600;">${s.candidateName}</td>
            <td style="padding:9px 16px;color:${C.muted};font-size:13px;">${s.title} · ${s.time}</td>
          </tr>`).join("");

  await sendEmail(to, `Your weekly summary — w/c ${stats.weekLabel}`, layout(`
    <h2 style="color:${C.crimson};margin:0 0 6px;font-size:22px;">Weekly Summary 📊</h2>
    <p style="color:${C.muted};margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:${C.text};">${name}</strong>, here's your summary for the week of ${stats.weekLabel}.
    </p>

    ${detailsTable([
      ["Active Candidates", String(stats.activeCandidates)],
      ["New This Week", String(stats.newCandidates)],
      ["Your Sessions (past 7 days)", String(stats.mySessions.length)],
      ["Your Sessions (next 7 days)", String(stats.upcomingSessions.length)],
    ])}

    <p style="color:${C.text};font-size:13px;font-weight:600;margin:0 0 8px;text-transform:uppercase;letter-spacing:0.5px;">Sessions Last Week</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:8px;overflow:hidden;border:1px solid ${C.border};margin:0 0 24px;">
      <tbody>${sessionRows(stats.mySessions)}</tbody>
    </table>

    <p style="color:${C.text};font-size:13px;font-weight:600;margin:0 0 8px;text-transform:uppercase;letter-spacing:0.5px;">Upcoming Sessions</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:8px;overflow:hidden;border:1px solid ${C.border};margin:0 0 24px;">
      <tbody>${sessionRows(stats.upcomingSessions)}</tbody>
    </table>

    ${ctaButton("Open OMS", `${BASE_URL}/outplacement`)}
    ${divider()}
    <p style="color:${C.muted};font-size:12px;margin:0;">Update your notification preferences in your OMS profile to manage these emails.</p>
  `));
}

// ─── Candidate Milestone Update ───────────────────────────────────────────────

export async function sendMilestoneUpdateEmail(
  to: string,
  coachName: string,
  candidateName: string,
  candidateId: string,
  completedMilestones: string[]
): Promise<void> {
  const milestoneList = completedMilestones
    .map((m) => `<li style="margin:4px 0;color:${C.text};font-size:13px;">✅ ${m}</li>`)
    .join("");

  await sendEmail(to, `Milestone update — ${candidateName}`, layout(`
    <h2 style="color:${C.crimson};margin:0 0 6px;font-size:22px;">Candidate Progress Update 🎯</h2>
    <p style="color:${C.muted};margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:${C.text};">${coachName}</strong>, your candidate
      <strong style="color:${C.text};">${candidateName}</strong> has completed new milestones:
    </p>
    <ul style="margin:0 0 24px;padding:0 0 0 20px;">${milestoneList}</ul>
    ${ctaButton("View Candidate Profile", `${BASE_URL}/outplacement/candidates/${candidateId}`)}
  `));
}

// ─── Session Reminder (candidate 24hr) ───────────────────────────────────────

export async function sendSessionReminderEmail(
  to: string, candidateName: string, session: Session,
  coachName: string, portalUrl: string
): Promise<void> {
  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes]   = session.time.split(":").map(Number);
  const formattedDate = new Date(year, month - 1, day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const formattedTime = `${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}`;

  const rows: [string, string][] = [
    ["Session",   `<strong>${session.title}</strong>`],
    ["Date",      formattedDate],
    ["Time",      `<strong style="color:#BE3758;">${formattedTime}</strong>`],
    ["Duration",  `${session.duration} minutes`],
    ...(session.location  ? [["Location",     session.location] as [string,string]] : []),
    ...(session.meetingLink ? [["Meeting Link", `<a href="${session.meetingLink}" style="color:#818cf8;">${session.meetingLink}</a>`] as [string,string]] : []),
    ["Coach", coachName],
  ];

  await sendEmail(
    to,
    `Reminder: Your session tomorrow — ${session.title} at ${formattedTime}`,
    layout(`
      <h2 style="color:#BE3758;margin:0 0 6px;font-size:22px;">Session Reminder ⏰</h2>
      <p style="color:#9C889B;margin:0 0 24px;font-size:14px;line-height:1.6;">
        Hi <strong style="color:#f0eaf5;">${candidateName}</strong>, this is your reminder about your
        session <strong style="color:#f0eaf5;">tomorrow</strong>.
      </p>
      ${detailsTable(rows)}
      ${session.meetingLink ? ctaButton("Join Session →", session.meetingLink) : ""}
      <p style="color:#64748b;font-size:13px;margin:0 0 24px;line-height:1.6;">
        If you need to reschedule or have questions, please contact your coach directly.
      </p>
      ${divider()}
      ${footerLink("View your programme in the candidate portal", portalUrl)}
    `)
  );
}

// ─── Overdue invoices (admins) ────────────────────────────────────────────────

export interface OverdueInvoiceRow {
  candidateId: string;
  candidateName: string;
  clientName: string;
  invoiceDate: string;
  dueDate: string;
  daysOverdue: number;
  amount: string; // "" when no budget is recorded
  isNew: boolean; // became overdue since the last run
}

export async function sendInvoiceOverdueEmail(to: string, name: string, rows: OverdueInvoiceRow[]): Promise<void> {
  const newCount = rows.filter((r) => r.isNew).length;
  const subject = newCount > 0
    ? `${newCount} invoice${newCount === 1 ? "" : "s"} newly overdue — ${rows.length} overdue in total`
    : `${rows.length} overdue invoice${rows.length === 1 ? "" : "s"}`;
  const body = rows.map((r) => `
    <tr>
      <td style="padding:9px 12px;color:${C.text};font-size:13px;font-weight:600;">
        <a href="${BASE_URL}/outplacement/candidates/${r.candidateId}" style="color:${C.text};text-decoration:none;">${escapeHtml(r.candidateName)}</a>
        ${r.isNew ? `<span style="color:#f87171;font-size:10px;font-weight:700;margin-left:6px;">NEW</span>` : ""}
        <div style="color:${C.muted};font-size:12px;font-weight:400;">${escapeHtml(r.clientName || "—")}</div>
      </td>
      <td style="padding:9px 12px;color:${C.muted};font-size:12px;">Invoiced ${r.invoiceDate}<br/>Due ${r.dueDate}</td>
      <td style="padding:9px 12px;color:#f87171;font-size:13px;font-weight:600;white-space:nowrap;">${r.daysOverdue} day${r.daysOverdue === 1 ? "" : "s"}${r.amount ? `<div style="color:${C.muted};font-size:12px;font-weight:400;">${escapeHtml(r.amount)}</div>` : ""}</td>
    </tr>`).join("");

  await sendEmail(to, subject, layout(`
    <h2 style="color:${C.crimson};margin:0 0 6px;font-size:22px;">Overdue invoices</h2>
    <p style="color:${C.muted};margin:0 0 24px;font-size:14px;line-height:1.6;">
      Hi <strong style="color:${C.text};">${escapeHtml(name)}</strong>, these invoices are past their payment due date (3 months after the invoice date) and have not been cleared.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:8px;overflow:hidden;border:1px solid ${C.border};margin:0 0 24px;">
      <tbody>${body}</tbody>
    </table>
    ${ctaButton("Open Candidate Management", `${BASE_URL}/outplacement/admin/candidate-management`)}
    ${divider()}
    <p style="color:${C.muted};font-size:12px;margin:0;">You receive this as an admin. It is sent when an invoice becomes overdue, and as a roll-up every Monday while any remain overdue.</p>
  `));
}
