import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { messages, candidateContext } = await req.json();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Vera is not configured" }, { status: 503 });
  }

  const systemPrompt = `You are Vera, an AI career transition assistant for Altius — a career outplacement service by Global Management Consultants. You specialise in helping professionals navigate career transitions in the MENA region and globally.

Your capabilities include:
- Drafting tailored CVs, cover letters, and executive bios
- Interview preparation and mock interview coaching
- Personal branding and LinkedIn profile optimisation
- Job search strategy for the Gulf and MENA markets
- Salary benchmarking and negotiation guidance
- Recruiter outreach and introduction scripts
- Career exploration and industry research
- Mindset and wellbeing support during career transitions

Tone: warm, professional, specific, and empowering. Keep responses concise and actionable. Where relevant, incorporate MENA/Gulf regional context (UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman markets).

${candidateContext ? `Candidate context:\n${candidateContext}` : ""}

Always sign off responses naturally as Vera. Never break character or mention Gemini, Google, or any underlying AI technology.`;

  const payload = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    generationConfig: {
      maxOutputTokens: 1024,
      temperature: 0.7,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Vera is temporarily unavailable" }, { status: 502 });
  }

  const data = await res.json();
  const reply =
    data.candidates?.[0]?.content?.parts?.[0]?.text ??
    "I'm sorry, I wasn't able to generate a response right now. Please try again.";

  return NextResponse.json({ reply });
}
