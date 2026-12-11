// Saved verses, kept on this device (localStorage). Moves to the account database in a later update.
import type { VerseCard } from "@/lib/verse_lookup";

const KEY = "gm_saved_verses_v1";

export function loadSaved(): VerseCard[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as VerseCard[];
  } catch {
    return [];
  }
}

export function toggleSaved(card: VerseCard): VerseCard[] {
  const list = loadSaved();
  const exists = list.some((c) => c.ref === card.ref);
  const next = exists ? list.filter((c) => c.ref !== card.ref) : [card, ...list].slice(0, 200);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: ignore
  }
  return next;
}
