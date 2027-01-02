import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

// Central gate for the API. Each route still does its own checks; this is the safety net
// that guarantees no staff-only endpoint can be reached without the right kind of login.

const SECRET = process.env.NEXTAUTH_SECRET || "outplacement-tracker-secret-key-2026";

// Endpoints only admins may call (diagnostics that expose config or send test messages).
const ADMIN_ONLY = [/^\/api\/debug(\/|$)/, /^\/api\/test-email(\/|$)/, /^\/api\/test-slack(\/|$)/];

// Candidate sub-routes that candidates themselves use; their handlers check ownership.
const CANDIDATE_SELF_SERVICE = /^\/api\/candidates\/[^/]+\/(cv|resources|goals|sessions)(\/|$)/;

// Everything else here is for staff (admin / team_member) only.
const STAFF_ONLY = [
  /^\/api\/candidates(\/|$)/,
  /^\/api\/companies(\/|$)/,
  /^\/api\/headhunters(\/|$)/,
  /^\/api\/transitions(\/|$)/,
  /^\/api\/lists(\/|$)/,
  /^\/api\/resources(\/|$)/,
  /^\/api\/activity(\/|$)/,
];

const deny = (status: 401 | 403) =>
  NextResponse.json({ error: status === 401 ? "Unauthorized" : "Forbidden" }, { status });

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const adminOnly = ADMIN_ONLY.some((r) => r.test(pathname));
  const staffOnly = !CANDIDATE_SELF_SERVICE.test(pathname) && STAFF_ONLY.some((r) => r.test(pathname));
  const signedInOnly = CANDIDATE_SELF_SERVICE.test(pathname);
  if (!adminOnly && !staffOnly && !signedInOnly) return NextResponse.next();

  const token = await getToken({ req, secret: SECRET });
  if (!token?.id) return deny(401);
  const role = token.role as string | undefined;
  if (adminOnly && role !== "admin") return deny(403);
  if (staffOnly && role !== "admin" && role !== "team_member") return deny(403);
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
