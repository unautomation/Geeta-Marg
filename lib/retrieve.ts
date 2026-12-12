import { VERSE_BANK, Verse } from "./verse_bank";


// Score each verse by how many of its tags appear in the user's message.
export function retrieveVerses(message: string, limit = 4): Verse[] {
  const text = message.toLowerCase();

  const scored = VERSE_BANK.map((v) => {
    const score = v.tags.reduce(
      (n, tag) => (text.includes(tag.toLowerCase()) ? n + 1 : n),
      0
    );
    return { verse: v, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  // No match means the person hasn't described a problem yet (e.g. "hi, can you hear me?"):
  // share no verses until there is something real to respond to.
  if (scored.length === 0) return [];
  return scored.slice(0, limit).map((s) => s.verse);
}

// Build the grounding block the model must follow.
export function groundingBlock(verses: Verse[]): string {
  if (verses.length === 0) return "";
  const lines = verses.map((v) => `- Bhagavad Gita ${v.ref}: ${v.meaning}`);
  return [
    "VERSES YOU MAY CITE (use only these, by their reference):",
    ...lines,
    "If none of these fits the question, say so honestly and give general,",
    "practical guidance in the Gita's spirit, without citing any verse.",
  ].join("\n");
}
