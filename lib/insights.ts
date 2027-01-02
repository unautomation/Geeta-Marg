// Server helpers for the personalisation profile and reaction predictions.
import type { SupabaseClient } from "@supabase/supabase-js";
import { SIGN_TONE, SIGNS_EN } from "@/lib/astro";
import { NUMBER_TONE } from "@/lib/numerology";
import { big5Tone, type Big5 } from "@/lib/big5";
import { generateReply, parseJsonReply, type ChatMessage } from "@/lib/provider";
import type { PrismReading } from "@/lib/prism";

export type InsightRow = {
  sun_sign: string | null; moon_sign: string | null; nakshatra: string | null;
  psychic_number: number | null; destiny_number: number | null; big5: Big5 | null; big5_code: string | null;
};

export async function getInsights(admin: SupabaseClient, userId: string): Promise<InsightRow | null> {
  const { data } = await admin
    .from("user_insights")
    .select("sun_sign, moon_sign, nakshatra, psychic_number, destiny_number, big5, big5_code")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as InsightRow | null) ?? null;
}

// Tone hints only. Personality test first (strongest signal), astrology and numerology as soft hints.
export function insightsBlock(i: InsightRow | null): string {
  if (!i) return "";
  const hints: string[] = [];
  if (i.big5) hints.push(...big5Tone(i.big5));
  const moonIdx = i.moon_sign ? SIGNS_EN.indexOf(i.moon_sign) : -1;
  if (moonIdx >= 0) hints.push(`(soft hint) emotional nature: ${SIGN_TONE[moonIdx]}`);
  const sunIdx = i.sun_sign ? SIGNS_EN.indexOf(i.sun_sign) : -1;
  if (sunIdx >= 0) hints.push(`(soft hint) outward style: ${SIGN_TONE[sunIdx]}`);
  if (i.psychic_number && NUMBER_TONE[i.psychic_number]) hints.push(`(soft hint) ${NUMBER_TONE[i.psychic_number]}`);
  if (!hints.length) return "";
  return [
    "PERSONALISATION (the person opted in). Let these visibly shape this reply: how you open, how long it is, which example you pick, and the kind of step you give:",
    ...hints.map((h) => `- ${h}`),
    "Never mention astrology, numerology, signs, numbers, doshas or personality types unless the person brings them up. Never predict the future or say anything is fated. If a hint conflicts with how the person is actually writing, follow the person.",
  ].join("\n");
}

const PREDICT = `You predict how a person will react to the reply they are about to read.
Return JSON only: {"intent": one of "vent","advice","direct_answer","decision","info","chat", "engagement": one of "engaged","short","disengaging"}.`;

export async function predictReaction(messages: ChatMessage[], reply: string): Promise<{ intent: string; engagement: string } | null> {
  try {
    const convo = [...messages.slice(-6), { role: "assistant" as const, content: reply }]
      .map((m) => `${m.role === "user" ? "PERSON" : "APP"}: ${m.content.slice(0, 600)}`).join("\n");
    const out = await generateReply(PREDICT, [{ role: "user", content: convo }], { model: "openai/gpt-oss-20b", maxTokens: 150, json: true });
    const j = parseJsonReply<Record<string, any>>(out);
    return { intent: String(j.intent ?? ""), engagement: String(j.engagement ?? "") };
  } catch {
    return null;
  }
}

// Called on each new user message: closes the previous turn's prediction with what actually happened.
export async function resolvePrediction(admin: SupabaseClient, userId: string, chatId: string | null, turn: number, p: PrismReading) {
  if (!chatId || turn < 2) return;
  try {
    const { data } = await admin.from("reaction_predictions").select("id, predicted")
      .eq("user_id", userId).eq("chat_id", chatId).eq("turn", turn - 1).is("resolved_at", null).maybeSingle();
    if (!data) return;
    const pred = data.predicted as { intent?: string; engagement?: string };
    await admin.from("reaction_predictions").update({
      actual: { intent: p.intent, engagement: p.engagement, emotion: p.emotion },
      intent_match: pred.intent === p.intent,
      engagement_match: pred.engagement === p.engagement,
      resolved_at: new Date().toISOString(),
    }).eq("id", data.id);
  } catch { /* never break the chat */ }
}

export async function logPrediction(admin: SupabaseClient, userId: string, chatId: string | null, turn: number,
  predicted: { intent: string; engagement: string } | null, i: InsightRow | null) {
  if (!predicted || !chatId) return;
  try {
    await admin.from("reaction_predictions").insert({
      user_id: userId, chat_id: chatId, turn, predicted,
      profile_snapshot: i ? { big5_code: i.big5_code, moon_sign: i.moon_sign, sun_sign: i.sun_sign, psychic: i.psychic_number } : null,
    });
  } catch { /* ignore */ }
}
