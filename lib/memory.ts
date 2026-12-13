// Geeta Marg: per-user memory.
// Keeps a short note about each person (their situation and how they like to be guided),
// so every new chat starts where the last one left off. On by default; the user can switch it
// off, edit it or delete it in Settings. Stored in Supabase table user_memory.

import { encryptText, decryptText } from "@/lib/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateReply, parseJsonReply, type ChatMessage } from "@/lib/provider";
import type { PrismReading } from "@/lib/prism";

export type UserMemory = { enabled: boolean; summary: string; style: string };

const MEMORY_MODEL = process.env.PRISM_MODEL ?? "llama-3.1-8b-instant";

const MEMORY_PROMPT = `You keep short private notes for a guidance app about one person, so the app can help them better next time.
You receive the existing notes and the latest conversation. Return only a JSON object with two keys:
"summary": at most 80 words. Their ongoing situation, the people involved (by role, such as "wife", "manager", never full names), what they have tried, what helped and what did not, and any step they agreed to try.
"style": at most 30 words. How this person likes to be guided, for example "wants direct answers, dislikes many questions, prefers detailed step-by-step advice, writes in Hinglish".
Rules: merge with the existing notes; keep what is still true, update what changed, drop what is stale.
Never record phone numbers, addresses, ID numbers, bank or card details, or anything about self-harm.
Write plain facts only. No advice, no judgement.`;

export async function getMemory(admin: SupabaseClient, userId: string): Promise<UserMemory | null> {
  const { data } = await admin
    .from("user_memory")
    .select("enabled, summary, style")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return { ...data, summary: decryptText(data.summary), style: decryptText(data.style) };
}

// Update memory on the 2nd user message of a chat, then every 3rd, and whenever the
// person seems annoyed or bored (that is when we learn the most about their style).
export function shouldRefresh(userTurn: number, p: PrismReading): boolean {
  return userTurn === 2 || (userTurn > 2 && (userTurn - 2) % 3 === 0) || p.engagement === "disengaging";
}

export async function refreshMemory(
  admin: SupabaseClient,
  userId: string,
  existing: UserMemory | null,
  messages: ChatMessage[]
): Promise<void> {
  if (existing && !existing.enabled) return; // user switched memory off
  try {
    const transcript = messages
      .slice(-12)
      .map((m) => `${m.role === "user" ? "PERSON" : "APP"}: ${m.content.slice(0, 700)}`)
      .join("\n");
    const raw = await generateReply(
      MEMORY_PROMPT,
      [
        {
          role: "user",
          content: `Existing notes:\nsummary: ${existing?.summary || "(none)"}\nstyle: ${existing?.style || "(none)"}\n\nLatest conversation:\n${transcript}\n\nReturn the updated JSON.`,
        },
      ],
      { model: MEMORY_MODEL, maxTokens: 300, json: true }
    );
    const j = parseJsonReply<Record<string, any>>(raw);
    await admin.from("user_memory").upsert({
      user_id: userId,
      enabled: true,
      summary: encryptText(String(j.summary ?? "").slice(0, 700)),
      style: encryptText(String(j.style ?? "").slice(0, 250)),
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    // Memory is a bonus. A failure here must never affect the chat.
    console.error("Memory refresh failed:", String(err).slice(0, 200));
  }
}

// The block the guide sees at the top of each reply.
export function memoryBlock(m: UserMemory | null): string {
  if (!m || !m.enabled || (!m.summary && !m.style)) return "";
  return `BACKGROUND FROM EARLIER CHATS (background only: use it ONLY if the latest message is about the same topic; never steer the conversation back to it; do not say "I remember" or recite it back):
${m.summary ? `Situation: ${m.summary}` : ""}
${m.style ? `How they like to be guided: ${m.style}. Follow this style.` : ""}`.trim();
}
