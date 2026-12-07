import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const query       = searchParams.get("query") || "marketing manager";
  const location    = searchParams.get("location") || "";
  const page        = searchParams.get("page") || "1";
  const datePosted  = searchParams.get("date_posted") || "all";
  const empTypes    = searchParams.get("employment_types") || "";
  const remote      = searchParams.get("remote_jobs_only") || "false";

  const apiKey = process.env.JSEARCH_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "JSEARCH_API_KEY not configured" }, { status: 500 });
  }

  const fullQuery = location ? `${query} in ${location}` : query;

  const params = new URLSearchParams({
    query:           fullQuery,
    page,
    num_pages:       "1",
    date_posted:     datePosted,
    remote_jobs_only: remote,
  });
  if (empTypes) params.set("employment_types", empTypes);

  const res = await fetch(`https://jsearch.p.rapidapi.com/search?${params.toString()}`, {
    headers: {
      "X-RapidAPI-Key":  apiKey,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[jsearch]", res.status, text);
    return NextResponse.json({ error: "Job search failed", status: res.status }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
