// Geeta Marg: verse cards for the side panel and the pop-up.
// Uses only our own plain-language wording (no copied translations).

import { VERSE_BANK } from "./verse_bank";
import { VERSE_EXPLANATIONS } from "./verse_explanations";
import { VERSE_EXPLANATIONS_BATCH2 } from "./verse_explanations_batch2";

export type VerseCard = {
  ref: string;
  layman: string;        // what the verse teaches, in plain words
  managerLens: string;   // the far-sighted reading, used as the summary
  practicalStep: string; // one step the person can take
};

const ALL = { ...VERSE_EXPLANATIONS, ...VERSE_EXPLANATIONS_BATCH2 };

export function verseCard(ref: string): VerseCard | null {
  const e = ALL[ref];
  if (e) {
    return {
      ref,
      layman: e.layman,
      managerLens: e.managerLens,
      practicalStep: e.practicalStep,
    };
  }
  const bank = VERSE_BANK.find((v) => v.ref === ref);
  if (!bank) return null;
  return { ref, layman: bank.meaning, managerLens: "", practicalStep: "" };
}
