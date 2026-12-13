// Turns a guide reply into a script for the "Listen" button, so the voice sounds like a person talking:
// natural spoken phrasing, a rare filler ("umm", "achha"), and Hindi/Hinglish written in Devanagari so the
// phone's Hindi voice pronounces it properly (an English voice reading Hinglish sounds like a foreign bot).
import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { generateReply, parseJsonReply } from "@/lib/provider";
import { detectLanguage } from "@/lib/language";

export const runtime = "nodejs";

const PROMPT = `You prepare a guide's written reply to be READ ALOUD by a phone's text-to-speech voice.
Return JSON only: {"script": "..."}.
Rules:
- Keep the meaning exactly. Do not add advice, facts, names or promises, and do not drop any advice.
- Make it sound like a warm person speaking, not reading: short spoken sentences, natural pauses written as commas or "...".
- Add natural fillers VERY sparingly: at most two in the whole script, never two in one sentence, never at the very start of every sentence.
  English fillers: "umm,", "okay so,", "you know,", "hmm,". Hindi fillers: "हम्म,", "अच्छा,", "देखिए,", "तो,".
- Remove markdown, emojis, bullet symbols and headings. Read verse references aloud ("Gita 2.47" -> "Gita, chapter 2, verse 47" / "गीता, अध्याय 2, श्लोक 47").
- LANGUAGE: if TARGET is "hindi", write the whole script in Devanagari Hindi (transliterate Hinglish words; common English words like boss or office may stay, written in Devanagari: बॉस, ऑफिस). Use everyday spoken Hindi, not bookish Hindi.
  If TARGET is "english", write natural spoken Indian English.`;

export async function POST(req: Request) {
  const supabase = createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const b = (await req.json().catch(() => ({}))) as { text?: string };
  const text = String(b.text ?? "").slice(0, 4000).trim();
  if (!text) return NextResponse.json({ error: "Missing text." }, { status: 400 });

  const target = detectLanguage(text) === "english" ? "english" : "hindi";
  const lang = target === "hindi" ? "hi-IN" : "en-IN";
  try {
    const out = await generateReply(PROMPT, [{ role: "user", content: `TARGET: ${target}\n\nREPLY:\n${text}` }], {
      maxTokens: 1500, json: true, temperature: 0.5,
    });
    const script = String(parseJsonReply<{ script?: string }>(out).script ?? "").trim();
    if (!script) throw new Error("empty script");
    return NextResponse.json({ script, lang });
  } catch (err) {
    console.error("Voice script failed:", String(err).slice(0, 200));
    return NextResponse.json({ error: "Could not prepare audio." }, { status: 502 });
  }
}
