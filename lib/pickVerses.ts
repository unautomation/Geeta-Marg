// When keyword matching finds nothing, let a small model pick the best-fitting verses from our bank
// (only verses we have meanings for, so it can never invent a verse).
import { VERSE_BANK, type Verse } from "./verse_bank";
import { generateReply, parseJsonReply } from "./provider";

const LIST = VERSE_BANK.map((v) => `${v.ref}: ${v.meaning}`).join("\n");
const SYSTEM = `You match a person's situation to Bhagavad Gita verses.
From the list below, choose up to N verses whose meaning best helps this person. Choose only from the list.
Return JSON only: {"refs": ["2.47", ...]}. If the person has not described any problem or feeling yet (greetings, small talk, testing the app), return {"refs": []}.

VERSES:
${LIST}`;

export async function pickVerses(text: string, n = 3): Promise<Verse[]> {
  const t = text.trim();
  if (t.length < 12) return [];
  try {
    const out = await generateReply(SYSTEM.replace("N verses", `${n} verses`), [{ role: "user", content: t.slice(-1500) }], {
      model: "llama-3.1-8b-instant", maxTokens: 150, json: true,
    });
    const refs: string[] = (parseJsonReply<{ refs?: unknown[] }>(out).refs ?? []).map(String);
    return refs.map((r) => VERSE_BANK.find((v) => v.ref === r)).filter((v): v is Verse => !!v).slice(0, n);
  } catch {
    return [];
  }
}
