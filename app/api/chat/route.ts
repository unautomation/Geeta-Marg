import { NextResponse } from "next/server";
import { SYSTEM_PROMPT, isDistress, CRISIS_MESSAGE } from "@/lib/guide";
import { retrieveVerses, groundingBlock } from "@/lib/retrieve";
import { getGuide, DISCLOSURE } from "@/lib/guides";
import { generateReply, ProviderError } from "@/lib/provider";
import { verseCard } from "@/lib/verse_lookup";
import { pickVerses } from "@/lib/pickVerses";
import { createUserClient, createAdminClient } from "@/lib/supabase/server";
import { checkLimit, recordMessage, MAX_MESSAGE_CHARS } from "@/lib/limits";
import { readPrism, decideMode, modeInstruction, countQuestions } from "@/lib/prism";
import { getMemory, refreshMemory, shouldRefresh, memoryBlock } from "@/lib/memory";
import { getActiveRules, rulesBlock, logPrism } from "@/lib/learning";
import { detectLanguage, languageInstruction } from "@/lib/language";
import { endNaturally } from "@/lib/tidy";
import { encryptText } from "@/lib/crypto";
import { getInsights, insightsBlock, predictReaction, resolvePrediction, logPrediction } from "@/lib/insights";

export const runtime = "nodejs";

type Message = { role: "user" | "assistant"; content: string };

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

  // 6. Conversation, verses and side panel, as before.
  const messages = raw.slice(-12).map((m) => ({
    role: m.role,
    content: String(m.content).slice(0, MAX_MESSAGE_CHARS),
  }));
  const userTurn = raw.filter((m) => m.role === "user").length;

  let replyVerses = retrieveVerses(lastText, 3);
  const allUserText = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
  let panelVerses = retrieveVerses(allUserText, 5);
  const panelText = () => (prism.topicChanged ? lastText : allUserText);

  // 7. Mind Prism + memory + learned rules, in parallel (none of them can break the chat).
  const admin = createAdminClient();
  const [prism, memory, rules, insights] = await Promise.all([
    readPrism(messages),
    getMemory(admin, user.id).catch(() => null),
    getActiveRules(admin),
    getInsights(admin, user.id).catch(() => null),
  ]);
  // Close last turn's prediction with what the person actually did.
  const resolveJob = resolvePrediction(admin, user.id, body.chatId ?? null, userTurn, prism);
  const mode = decideMode(messages, prism);

  // Keyword matching misses most real problems; once the person has shared something real,
  // let the model choose fitting verses from our bank. Small talk still gets none.
  const sharedProblem = prism.intent !== "chat" && (prism.clarity !== "vague" || !!prism.problem?.trim());
  if (!panelVerses.length && (sharedProblem || userTurn >= 3)) {
    const picked = await pickVerses(panelText(), 5);
    panelVerses = picked;
    if (!replyVerses.length) replyVerses = picked.slice(0, 3);
  } else if (!replyVerses.length && panelVerses.length && sharedProblem) {
    replyVerses = panelVerses.slice(0, 3);
  }
  const panel = panelVerses.map((v) => verseCard(v.ref)).filter(Boolean);
  const questionsAsked = countQuestions(messages);

  const card = guide.card;
  const persona = [
    `YOUR NAME: ${guide.displayName}. You are a ${guide.gender} ${guide.kind.toLowerCase()}.`,
    `VOICE: ${card.voice}`,
    `APPROACH: ${card.approach}`,
    `WHEN THEY ONLY WANT TO BE HEARD: ${card.listening}`,
    `WHAT YOU VALUE: ${card.values.join("; ")}.`,
    `YOU NEVER: ${card.avoid.join(" ")}`,
    `If asked who you are, say: "${DISCLOSURE}"`,
  ].join("\n");

  const system = [
    SYSTEM_PROMPT,
    persona,
    rulesBlock(rules),
    memoryBlock(memory),
    insightsBlock(insights),
    modeInstruction(mode, prism),
    // Short replies ("ok", "haan", "first one") carry no language signal: use the whole conversation then.
    languageInstruction(detectLanguage(lastText.trim().split(/\s+/).length < 5 ? allUserText : lastText)),
    // Gita moment: an explicit "as per the Gita" framing every third guiding reply, or whenever the person asks about the Gita.
    mode !== "clarify" && mode !== "listen" && replyVerses.length && (userTurn % 3 === 2 || /gita|geeta|गीता|krishna|कृष्ण|shlok|श्लोक/i.test(lastText))
      ? "GITA MOMENT: in this reply, state explicitly what the Gita says about this situation and how it says to act, citing the chapter and verse from the list below."
      : "",
    mode === "clarify" ? "" : replyVerses.length ? groundingBlock(replyVerses) : "The person has not described a specific problem yet. Do not quote or cite any Gita verse in this reply; respond warmly and invite them to share what is on their mind.",
  ]
    .filter(Boolean)
    .join("\n\n");

  // 8. Call the model. Update the user's memory at the same time (it uses the conversation so far).
  let reply: string;
  const memoryJob = shouldRefresh(userTurn, prism)
    ? refreshMemory(admin, user.id, memory, messages)
    : Promise.resolve();
  try {
    // Latest message is restated at the end so the model answers it, not an older topic.
    // Topic changed: only the new topic goes to the model, so it cannot drag the old one back in.
    const sendMessages = prism.topicChanged ? messages.slice(-1) : messages;
    // Handover note, used only if we must switch to a backup model mid-chat.
    const lastGuide = [...messages].reverse().find((m) => m.role === "assistant")?.content ?? "";
    const handover = `HANDOVER NOTE (you are continuing an ongoing conversation started by another model; carry on seamlessly, do not mention any switch): ` +
      `Person's current problem: ${prism.problem || "not yet clear"}. Mood: ${prism.emotion} (${prism.intensity}/5, ${prism.trend}). ` +
      `Your last reply to them began: "${lastGuide.slice(0, 300)}".`;
    reply = await generateReply(
      system + (prism.topicChanged ? "\n\nTOPIC CHANGE: the person has moved to a new subject. Treat this as a fresh question; do not refer to the earlier topic unless they do." : "") +
        `\n\nTHE PERSON'S LATEST MESSAGE (answer this): "${lastText.slice(0, 600)}"`,
      sendMessages,
      { maxTokens: mode === "clarify" ? 600 : 1400, handover },
    );
    reply = endNaturally(reply, mode);
  } catch (err) {
    await memoryJob;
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

  // 9. Count the message only now that a reply exists.
  await recordMessage(user.id);

  // 10. Save the chat and both messages to the user's account.
  let chatId = body.chatId ?? null;
  if (!chatId) {
    const { data: chat } = await supabase
      .from("chats")
      .insert({ user_id: user.id, guide_id: guide.id, title: encryptText(lastText.slice(0, 40)) })
      .select("id")
      .single();
    chatId = chat?.id ?? null;
  } else {
    await supabase.from("chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
  }
  if (chatId) {
    await supabase.from("messages").insert([
      { chat_id: chatId, user_id: user.id, role: "user", content: encryptText(lastText) },
      { chat_id: chatId, user_id: user.id, role: "assistant", content: encryptText(reply) },
    ]);
  }

  // 11. Log the Mind Prism reading for the weekly review, and let the memory update finish.
  await Promise.all([
    logPrism(admin, { userId: user.id, chatId, turn: userTurn, mode, questionsAsked, p: prism }),
    memoryJob,
    resolveJob,
    predictReaction(messages, reply).then((pr) => logPrediction(admin, user.id, chatId, userTurn, pr, insights)),
  ]);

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
