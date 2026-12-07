// Geeta Marg: app-wide learning.
// 1. Active learned rules (table learned_rules) are added to every conversation.
//    New rules come from the weekly review of prism readings, feedback and chats, and go live
//    only after Udit approves them (status 'active').
// 2. Each Mind Prism reading is logged (table prism_readings) for that review.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Mode, PrismReading } from "@/lib/prism";

let cache: { rules: string[]; at: number } | null = null;
const CACHE_MS = 5 * 60 * 1000; // re-read rules every 5 minutes at most

export async function getActiveRules(admin: SupabaseClient): Promise<string[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rules;
  try {
    const { data } = await admin
      .from("learned_rules")
      .select("rule")
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(25);
    const rules = (data ?? []).map((r: { rule: string }) => r.rule);
    cache = { rules, at: Date.now() };
    return rules;
  } catch {
    return cache?.rules ?? [];
  }
}

export function rulesBlock(rules: string[]): string {
  if (!rules.length) return "";
  return `LESSONS LEARNED FROM PAST CONVERSATIONS (follow these):\n${rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;
}

export async function logPrism(
  admin: SupabaseClient,
  row: { userId: string; chatId: string | null; turn: number; mode: Mode; questionsAsked: number; p: PrismReading }
): Promise<void> {
  try {
    await admin.from("prism_readings").insert({
      user_id: row.userId,
      chat_id: row.chatId,
      turn: row.turn,
      emotion: row.p.emotion,
      intensity: row.p.intensity,
      clarity: row.p.clarity,
      intent: row.p.intent,
      engagement: row.p.engagement,
      problem: row.p.problem,
      mode: row.mode,
      questions_asked: row.questionsAsked,
      source: row.p.source,
    });
  } catch (err) {
    console.error("Prism log failed:", String(err).slice(0, 200));
  }
}
