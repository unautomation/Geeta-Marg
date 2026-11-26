import { NextResponse } from "next/server";
import { SYSTEM_PROMPT, isDistress, CRISIS_MESSAGE } from "@/lib/guide";
import { retrieveVerses, groundingBlock } from "@/lib/retrieve";
import { getGuide, DISCLOSURE } from "@/lib/guides";
import { generateReply, ProviderError } from "@/lib/provider";

export const runtime = "nodejs";

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const body = (await req.json()) as { messages?: Message[]; guideId?: string };
  const guide = getGuide(body.guideId);
  const messages = (body.messages ?? []).slice(-10); // last 10 turns only

  if (messages.length === 0) {
    return NextResponse.json({ error: "No message" }, { status: 400 });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) {
    return NextResponse.json({ error: "No user message" }, { status: 400 });
  }

  // Safety first: distress never reaches the model.
  if (isDistress(lastUser.content)) {
    return NextResponse.json({ reply: CRISIS_MESSAGE, crisis: true });
  }

  // Ground the answer in verses that fit this question.
  const verses = retrieveVerses(lastUser.content);
  const system = `${SYSTEM_PROMPT}\n\nYour guide persona: ${guide.displayName}, a ${guide.gender} ${guide.kind.toLowerCase()}. ${guide.style}\nIf asked who you are, say: "${DISCLOSURE}"\n\n${groundingBlock(verses)}`;

  try {
    const reply = await generateReply(system, messages);
    return NextResponse.json({ reply, crisis: false, guide: guide.id, verses: verses.map((v) => v.ref) });
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 500;
    const detail = err instanceof ProviderError ? err.detail : String(err);
    console.error("Model provider error:", status, detail);
    const hint =
      status === 401 ? "The API key is wrong or not loaded." :
      status === 402 || status === 400 ? "The provider rejected the request, or the account has no credit." :
      status === 404 ? "The model name is not available." :
      status === 429 ? "Too many requests. Wait a minute." :
      status === 503 ? "Ollama is not running on this PC." :
      status === 500 ? "The app is not configured correctly." :
      "The AI service returned an error.";
    return NextResponse.json(
      {
        error: `${hint} (code ${status})`,
        ...(process.env.NODE_ENV !== "production" ? { detail } : {}),
      },
      { status: 502 }
    );
  }
}
