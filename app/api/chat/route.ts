import { NextResponse } from "next/server";
import { SYSTEM_PROMPT, isDistress, CRISIS_MESSAGE } from "@/lib/guide";
import { retrieveVerses, groundingBlock } from "@/lib/retrieve";
import { getGuide, DISCLOSURE } from "@/lib/guides";
import { generateReply, ProviderError } from "@/lib/provider";
import { verseCard } from "@/lib/verse_lookup";
import { createUserClient } from "@/lib/supabase/server";
import { checkLimit, recordMessage, MAX_MESSAGE_CHARS } from "@/lib/limits";

export const runtime = "nodejs";

type Message = { role: "user" | "assistant"; content: string };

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

function isAdult(dob: string): boolean {
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 18;
}

export async function POST(req: Request) {
  // 1. Must be signed in.
  const supabase = createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to continue.", code: "auth" }, { status: 401 });
  }

  const body = (await req.json()) as { messages?: Message[]; guideId?: string; chatId?: string | null };
  const guide = getGuide(body.guideId);
  const raw = body.messages ?? [];
  const lastUser = [...raw].reverse().find((m) => m.role === "user");
  if (!lastUser) {
    return NextResponse.json({ error: "No user message" }, { status: 400 });
  }
  const lastText = String(lastUser.content);

  // 2. Message size.
  if (lastText.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json(
      { error: `Please shorten your message to ${MAX_MESSAGE_CHARS} characters.`, code: "too_long" },
      { status: 400 }
    );
  }

  // 3. Age check (18+ only).
  const { data: profile } = await supabase
    .from("profiles")
    .select("date_of_birth, plan")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.date_of_birth || !isAdult(profile.date_of_birth)) {
    return NextResponse.json(
      { error: "Your profile must confirm you are 18 or older.", code: "age" },
      { status: 403 }
    );
  }

  // 4. Distress check first, so crisis messages never use up the limit.
  if (isDistress(lastText)) {
    return NextResponse.json({ reply: CRISIS_MESSAGE, crisis: true, panel: [], chatId: body.chatId ?? null });
  }

  // 5. Plan limit (rolling 24 hours).
  const limit = await checkLimit(user.id, profile.plan ?? "free");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "You have reached today's free message limit.",
        code: "limit",
        limit: limit.limit,
        resetsAt: limit.resetsAt,
      },
      { status: 429 }
    );
  }

  // 6. Build the reply, grounded in verses, as before.
  const messages = raw.slice(-12).map((m) => ({
    role: m.role,
    content: String(m.content).slice(0, MAX_MESSAGE_CHARS),
  }));

  const replyVerses = retrieveVerses(lastText, 3);
  const allUserText = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
  const panelRefs = retrieveVerses(allUserText, 5).map((v) => v.ref);
  const panel = panelRefs.map((r) => verseCard(r)).filter(Boolean);

  const mode = detectMode(messages.filter((m) => m.role === "user").map((m) => m.content));
  const modeLine =
    mode === "listen" ? "CURRENT MODE: LISTEN. The person asked not to be advised. Reflect, validate and invite more. Do not offer options or ask whether they want ideas." :
    mode === "advice" ? "CURRENT MODE: ADVICE. The person asked for help. Give your honest read and concrete options." :
    "CURRENT MODE: UNKNOWN. Respond to what they said: reflect it in their own words, then ask one open question about what matters most to them right now. Do not ask whether they want to be heard or want ideas.";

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

  // 7. Call the model.
  let reply: string;
  try {
    reply = await generateReply(system, messages);
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 500;
    const detail = err instanceof ProviderError ? err.detail : String(err);
    console.error("Model provider error:", status, detail);
    const hint =
      status === 401 ? "The API key is wrong or not loaded." :
      status === 402 || status === 400 ? "The AI service rejected the request." :
      status === 404 ? "The model name is not available." :
      status === 429 ? "Too many requests. Wait a minute." :
      status === 503 ? "The AI service is temporarily unavailable. Try again shortly." :
      status === 500 ? "The app is not configured correctly." :
      "The AI service returned an error.";
    return NextResponse.json(
      { error: `${hint} (code ${status})`, ...(process.env.NODE_ENV !== "production" ? { detail } : {}) },
      { status: 502 }
    );
  }

  // 8. Count the message only now that a reply exists.
  await recordMessage(user.id);

  // 9. Save the chat and both messages to the user's account.
  let chatId = body.chatId ?? null;
  if (!chatId) {
    const { data: chat } = await supabase
      .from("chats")
      .insert({ user_id: user.id, guide_id: guide.id, title: lastText.slice(0, 40) })
      .select("id")
      .single();
    chatId = chat?.id ?? null;
  } else {
    await supabase.from("chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
  }
  if (chatId) {
    await supabase.from("messages").insert([
      { chat_id: chatId, user_id: user.id, role: "user", content: lastText },
      { chat_id: chatId, user_id: user.id, role: "assistant", content: reply },
    ]);
  }

  return NextResponse.json({
    reply,
    crisis: false,
    guide: guide.id,
    panel,
    chatId,
    remaining: limit.remaining,
    limit: limit.limit,
  });
}
