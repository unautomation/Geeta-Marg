import { NextResponse } from "next/server";
import { SYSTEM_PROMPT, isDistress, CRISIS_MESSAGE } from "@/lib/guide";
import { retrieveVerses, groundingBlock } from "@/lib/retrieve";
import { getGuide, DISCLOSURE } from "@/lib/guides";
import { generateReply, ProviderError } from "@/lib/provider";
import { verseCard } from "@/lib/verse_lookup";

export const runtime = "nodejs";

type Message = { role: "user" | "assistant"; content: string };

const MAX_CHARS = 4000;

// Detects how the person wants to be helped, from their own words.
// "advice" if the latest message asks for ideas, "listen" if they asked not to be advised, else "unknown".
function detectMode(userTexts: string[]): "listen" | "advice" | "unknown" {
  const last = (userTexts[userTexts.length - 1] ?? "").toLowerCase();
  const all = userTexts.join(" ").toLowerCase();
  if (/(what should i do|what do i do|how do i|kya karu|kya karun|क्या करूं|क्या करूँ|क्या करना|any ideas|suggest)/.test(last)) {
    return "advice";
  }
  if (/(don'?t want advice|dont want advice|no advice|just (need to )?(say|talk|share|listen)|just listen|only listen|सिर्फ सुन|सलाह नहीं|बस सुन)/.test(all)) {
    return "listen";
  }
  return "unknown";
}


export async function POST(req: Request) {
  const body = (await req.json()) as { messages?: Message[]; guideId?: string };
  const guide = getGuide(body.guideId);
  const messages = (body.messages ?? [])
    .slice(-12)
    .map((m) => ({ ...m, content: String(m.content).slice(0, MAX_CHARS) }));

  if (messages.length === 0) {
    return NextResponse.json({ error: "No message" }, { status: 400 });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) {
    return NextResponse.json({ error: "No user message" }, { status: 400 });
  }

  if (isDistress(lastUser.content)) {
    return NextResponse.json({ reply: CRISIS_MESSAGE, crisis: true, panel: [] });
  }

  // Verses for the reply: based on the latest message.
  const replyVerses = retrieveVerses(lastUser.content, 3);

  // Verses for the side panel: based on the whole conversation so far.
  const allUserText = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
  const panelRefs = retrieveVerses(allUserText, 5).map((v) => v.ref);
  const panel = panelRefs.map((r) => verseCard(r)).filter(Boolean);

  const mode = detectMode(messages.filter((m) => m.role === "user").map((m) => m.content));
  const modeLine =
    mode === "listen" ? "CURRENT MODE: LISTEN. The person asked not to be advised. Reflect, validate and invite more. Do not offer options or ask whether they want ideas." :
    mode === "advice" ? "CURRENT MODE: ADVICE. The person asked for help. Give your honest read and concrete options." :
    "CURRENT MODE: UNKNOWN. Ask once, gently, whether they want to be heard or want ideas, unless it is already clear.";

  const card = guide.card;
  const persona = [
    `YOUR NAME: ${guide.displayName}. You are a ${guide.gender} ${guide.kind.toLowerCase()}.`,
    `VOICE: ${card.voice}`,
    `APPROACH: ${card.approach}`,
    `WHEN THEY ONLY WANT TO BE HEARD: ${card.listening}`,
    `WHAT YOU VALUE: ${card.values.join("; ")}.`,
    `YOU NEVER: ${card.avoid.join(" ")}`,
    modeLine,
    `If asked who you are, say: "${DISCLOSURE}"`,
  ].join("\n");

  const system = `${SYSTEM_PROMPT}\n\n${persona}\n\n${groundingBlock(replyVerses)}`;

  try {
    const reply = await generateReply(system, messages);
    return NextResponse.json({ reply, crisis: false, guide: guide.id, panel });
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
