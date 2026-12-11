// Verse of the day: the same verse for every user on a given date (India time).
import { VERSE_BANK } from "./verse_bank";
import { verseCard, type VerseCard } from "./verse_lookup";

export function istDateKey(d = new Date()): string {
  return new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function verseOfDay(d = new Date()): VerseCard & { date: string } {
  const date = istDateKey(d);
  const days = Math.floor(Date.parse(date + "T00:00:00Z") / 86_400_000);
  const refs = VERSE_BANK.map((v) => v.ref);
  // Fixed shuffle step so consecutive days don't follow chapter order.
  const ref = refs[(days * 7) % refs.length];
  const card = verseCard(ref) ?? { ref, layman: "", managerLens: "", practicalStep: "" };
  return { ...card, date };
}
