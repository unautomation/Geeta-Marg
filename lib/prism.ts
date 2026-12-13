// Geeta Marg: Mind Prism.
// Reads each user message for emotion, clarity of the problem, intent and engagement,
// then decides how the guide should respond (CLARIFY, ADVISE, DIRECT, FOLLOW or LISTEN).
// Every reading is logged to Supabase (prism_readings) so the weekly review can learn
// which patterns lead to boredom, anger or a good outcome.

import { generateReply, parseJsonReply, type ChatMessage } from "@/lib/provider";

export type Clarity = "vague" | "partial" | "clear";
export type Engagement = "engaged" | "short" | "disengaging";
export type Mode = "clarify" | "advise" | "direct" | "follow" | "listen";

export type PrismReading = {
  emotion: string;      // calm, sad, angry, anxious, confused, hurt, hopeful, frustrated_with_bot, bored
  intensity: number;    // 1 to 5
  clarity: Clarity;     // how well we understand the problem so far
  intent: string;       // vent, advice, direct_answer, decision, info, chat
  engagement: Engagement;
  problem: string;      // the problem in at most 25 words, or ""
  topicChanged: boolean; // the latest message starts a new subject, unrelated to the earlier one
  trend: "better" | "same" | "worse"; // how the person's mood moved over their last 3 messages
  source: "model" | "rules";
};

// Small fast model for the reading. Override with PRISM_MODEL in Vercel if Groq renames it.
const PRISM_MODEL = process.env.PRISM_MODEL ?? "llama-3.1-8b-instant";

const PRISM_PROMPT = `You analyse a conversation between a person and a guidance app. You do not reply to the person.
Return only a JSON object with exactly these keys:
"emotion": one of "calm", "sad", "angry", "anxious", "confused", "hurt", "hopeful", "frustrated_with_bot", "bored"
"intensity": a number from 1 (mild) to 5 (very strong)
"clarity": "vague" if we do not yet know what actually happened (for example "my wife fights with me and doesn't listen");
           "partial" if we know the situation but not the one fact needed to advise well;
           "clear" if we know who is involved, what happened and what the person wants (for example "we fought about trip planning, I am short on budget but she wants to travel")
"intent": one of "vent", "advice", "direct_answer", "decision", "info", "chat"
"engagement": "engaged" (full sentences, sharing), "short" (replies of one to four words), or "disengaging" (irritated with the app, bored, wants it to stop asking questions)
"problem": the person's CURRENT problem in at most 25 words using their words, or "" if unknown
"topic_changed": true if the person's LATEST message is about a different subject from the earlier conversation (then "problem" must describe only the new subject), otherwise false
"trend": how the person's mood moved across their last 3 messages: "better", "same" or "worse"
Read the person's last 3 messages most closely: emotion, intensity and engagement come from them.
Judge clarity from the conversation about the CURRENT topic only.
Use "frustrated_with_bot" when the person is annoyed with the app itself (for example "you ask too many questions", "why don't you tell me").`;

// Hard signals that override the model. These are cheap, instant and never fail.
const WANTS_ANSWER =
  /(just tell me|you tell me|tell me (that|what|how|one)|why don'?t you (tell|give|say)|give me (one|an? |the |some)|too many questions|ask(ing)? too many|stop asking|enough questions|had i known|why would i be here|that'?s why i'?m here|aap (hi )?batao|aap bataiye|bas batao|seedha batao|sawal mat|सीधा बताओ|आप बताओ|आप ही बताओ|सवाल मत)/i;

const NO_ADVICE =
  /(don'?t want advice|dont want advice|no advice|just (need to )?(say|talk|share|vent)|just listen|only listen|सिर्फ सुन|सलाह नहीं|बस सुन)/i;

const ASKS_HELP =
  /(what should i do|what do i do|what can i do|how do i|how can i|how should i|help me|any (ideas|advice|solution)|suggest|solution|kya karu|kya karun|kya kare|kya karna|upay|क्या करूं|क्या करूँ|क्या करना|उपाय)/i;

const OFFERED_CHOICE_WORDS = /(option|which (of these|one)|first one|second one|two ideas|these ideas|choose|pick)/i;
const OFFERED_CHOICE_LETTERS = /(^|\s|\*)[AB][.):]\**\s/m; // "A." / "**B.**" style lists, capital letters only
const offeredChoice = (s: string) => OFFERED_CHOICE_WORDS.test(s) || OFFERED_CHOICE_LETTERS.test(s);

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

// Backup mood reading from keywords (English, Hinglish, Hindi), used only when the model call fails,
// so the log never claims "calm" for someone who just said they are angry.
const EMOTION_WORDS: [string, RegExp][] = [
  ["frustrated_with_bot", WANTS_ANSWER],
  ["angry", /(angry|anger|furious|irritat|annoy|fed up|gussa|naraz|chidh|गुस्सा|नाराज़|नाराज|चिढ़)/i],
  ["anxious", /(anxious|anxiety|worried|worry|stress|tension|nervous|scared|afraid|darr?|chinta|ghabra|परेशान|चिंता|डर|घबरा|pareshan)/i],
  ["sad", /(sad|depressed|cry|crying|lonely|alone|hopeless|dukhi|udaas|rona|akela|दुखी|उदास|रोना|अकेला)/i],
  ["hurt", /(hurt|betray|insult|ignored|doesn'?t (love|listen|care)|bura laga|dhokha|ठेस|धोखा|बुरा लगा)/i],
  ["confused", /(confused|don'?t know what|not sure|samajh nahi|samajh nahin|confusion|उलझन|समझ नहीं)/i],
  ["hopeful", /(hope|excited|better now|looking forward|umeed|उम्मीद)/i],
];

function ruleEmotion(text: string): { emotion: string; intensity: number } {
  for (const [emotion, re] of EMOTION_WORDS) {
    if (re.test(text)) {
      const strong = /(very|so|too|really|extremely|bahut|bohot|बहुत|!{2,})/i.test(text);
      return { emotion, intensity: strong ? 4 : 3 };
    }
  }
  return { emotion: "calm", intensity: 2 };
}

// Ask the small model for a reading. If it fails, fall back to rules only, so chat never breaks.
export async function readPrism(messages: ChatMessage[]): Promise<PrismReading> {
  const transcript = messages
    .slice(-10)
    .map((m) => `${m.role === "user" ? "PERSON" : "APP"}: ${m.content.slice(0, 600)}`)
    .join("\n");
  try {
    const raw = await generateReply(
      PRISM_PROMPT,
      [{ role: "user", content: `Conversation:\n${transcript}\n\nReturn the JSON for the PERSON's current state.` }],
      { model: PRISM_MODEL, maxTokens: 300, json: true }
    );
    const j = parseJsonReply<Record<string, any>>(raw);
    const clarity: Clarity = ["vague", "partial", "clear"].includes(j.clarity) ? j.clarity : "partial";
    const engagement: Engagement = ["engaged", "short", "disengaging"].includes(j.engagement) ? j.engagement : "engaged";
    return {
      emotion: String(j.emotion ?? "calm").slice(0, 30),
      intensity: Math.min(5, Math.max(1, Number(j.intensity) || 2)),
      clarity,
      intent: String(j.intent ?? "chat").slice(0, 30),
      engagement,
      problem: String(j.problem ?? "").slice(0, 200),
      topicChanged: j.topic_changed === true || j.topic_changed === "true",
      trend: ["better", "same", "worse"].includes(j.trend) ? j.trend : "same",
      source: "model",
    };
  } catch (err) {
    console.error("Mind Prism fell back to rules:", String(err).slice(0, 200));
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const mood = ruleEmotion(last);
    return {
      emotion: mood.emotion,
      intensity: mood.intensity,
      clarity: wordCount(last) >= 20 ? "clear" : "partial",
      intent: ASKS_HELP.test(last) ? "advice" : "chat",
      engagement: wordCount(last) <= 4 ? "short" : "engaged",
      problem: "",
      topicChanged: false,
      trend: "same",
      source: "rules",
    };
  }
}

// How many clarifying questions the guide has already asked in this chat.
export function countQuestions(messages: ChatMessage[]): number {
  return messages.filter((m) => m.role === "assistant" && m.content.includes("?")).length;
}

// Decide the response mode. Hard signals first, then the reading, then the question budget.
export function decideMode(messages: ChatMessage[], p: PrismReading): Mode {
  const userTexts = messages.filter((m) => m.role === "user").map((m) => m.content);
  const last = userTexts[userTexts.length - 1] ?? "";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.content ?? "";
  const asked = countQuestions(messages);

  // 1. The person asked not to be advised.
  if (NO_ADVICE.test(userTexts.join(" ")) && !ASKS_HELP.test(last) && !WANTS_ANSWER.test(last)) return "listen";

  // 2. The person is annoyed with questions or wants a straight answer.
  if (WANTS_ANSWER.test(last) || p.engagement === "disengaging" || p.emotion === "frustrated_with_bot" || p.emotion === "bored") {
    return "direct";
  }

  // 3. The person picked an option or gave a short answer to a choice we offered.
  if (wordCount(last) <= 4 && offeredChoice(lastAssistant)) return "follow";

  // 4. Short answers after we have already asked something: stop asking, guide.
  if (p.engagement === "short" && asked >= 1) return "advise";

  // 5. Clarity decides the rest. The question budget depends on how clear the problem is.
  if (p.clarity === "clear") return "advise";
  if (p.clarity === "partial") return asked >= 1 ? "advise" : ASKS_HELP.test(last) ? "advise" : "clarify";
  return asked >= 2 ? "advise" : "clarify"; // vague
}

// The instruction line the guide receives for each mode.
export function modeInstruction(mode: Mode, p: PrismReading): string {
  const state = `PERSON'S STATE: feeling ${p.emotion} (${p.intensity}/5)${p.problem ? `; problem so far: "${p.problem}"` : ""}.`;
  switch (mode) {
    case "clarify":
      return `${state}
CURRENT MODE: CLARIFY. The problem is still too vague to advise well. Acknowledge the feeling in one warm sentence using their words. Then ask ONE specific factual question that unlocks the advice, such as what exactly happened, when, or about what. Do not ask how they feel or what they need. No advice yet. Keep it under 60 words.`;
    case "advise":
      return `${state}
CURRENT MODE: ADVISE. You understand enough. Answer their latest message in a SHORT, warm, human reply of 90 to 150 words, written as 2 or 3 short paragraphs of natural speech (no bullet points, no numbered list).
Cover, in flowing sentences: your honest read of what is going on; what to do next (when and how), woven into the talk; if a conversation is involved, one line they can say, in quotes; and one Gita teaching in your own words, tied to their situation.
You may end with one short optional offer (for example, offering the exact words for the whole talk), written in the SAME language as the rest of the reply.
No headings, no bold. If the person's notes say they like detailed answers, you may go up to 220 words.`;
    case "direct":
      return `${state}
CURRENT MODE: DIRECT. The person wants an answer, not questions. If they seem annoyed, acknowledge it in a few words (for example "Fair enough, here it is."). Then give the complete answer at once, in under 150 words. If they asked for one option or one line, give exactly one, fully worked out. Do NOT ask any question in this reply.`;
    case "follow":
      return `${state}
CURRENT MODE: FOLLOW. The person has chosen. Do not ask how they will do it. Give the how-to for their choice: when to do it, how to start, the exact words to say, and what to do if it goes badly. 100 to 180 words in natural, flowing paragraphs, the way a friend explains it while talking: no bullet points, no numbered steps, no headings. End with an encouraging line, not a question.`;
    case "listen":
      return `${state}
CURRENT MODE: LISTEN. The person asked not to be advised. Reflect what they said in their words, validate it, and gently invite them to share more. No options, no advice. 2 to 4 sentences.`;
  }
}
