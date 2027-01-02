// 20-question Big Five test (Mini-IPIP, public-domain items from the International Personality Item Pool).
export type Trait = "E" | "A" | "C" | "N" | "O";
export const ITEMS: { t: Trait; rev: boolean; en: string; hi: string }[] = [
  { t: "E", rev: false, en: "I am the life of the party.", hi: "मैं महफ़िल की जान होता/होती हूँ।" },
  { t: "A", rev: false, en: "I sympathize with others' feelings.", hi: "मैं दूसरों की भावनाओं को समझता/समझती हूँ।" },
  { t: "C", rev: false, en: "I get chores done right away.", hi: "मैं काम तुरंत निपटा देता/देती हूँ।" },
  { t: "N", rev: false, en: "I have frequent mood swings.", hi: "मेरा मूड अक्सर बदलता रहता है।" },
  { t: "O", rev: false, en: "I have a vivid imagination.", hi: "मेरी कल्पना-शक्ति बहुत तेज़ है।" },
  { t: "E", rev: true, en: "I don't talk a lot.", hi: "मैं ज़्यादा बात नहीं करता/करती।" },
  { t: "A", rev: true, en: "I am not interested in other people's problems.", hi: "मुझे दूसरों की समस्याओं में रुचि नहीं होती।" },
  { t: "C", rev: true, en: "I often forget to put things back in their proper place.", hi: "मैं अक्सर चीज़ें सही जगह वापस रखना भूल जाता/जाती हूँ।" },
  { t: "N", rev: true, en: "I am relaxed most of the time.", hi: "मैं ज़्यादातर समय शांत रहता/रहती हूँ।" },
  { t: "O", rev: true, en: "I am not interested in abstract ideas.", hi: "मुझे गहरे, अमूर्त विचारों में रुचि नहीं है।" },
  { t: "E", rev: false, en: "I talk to a lot of different people at parties.", hi: "मैं समारोहों में बहुत-से अलग-अलग लोगों से बात करता/करती हूँ।" },
  { t: "A", rev: false, en: "I feel others' emotions.", hi: "मैं दूसरों की भावनाएँ महसूस कर लेता/लेती हूँ।" },
  { t: "C", rev: false, en: "I like order.", hi: "मुझे व्यवस्था पसंद है।" },
  { t: "N", rev: false, en: "I get upset easily.", hi: "मैं जल्दी परेशान हो जाता/जाती हूँ।" },
  { t: "O", rev: true, en: "I have difficulty understanding abstract ideas.", hi: "मुझे अमूर्त विचार समझने में कठिनाई होती है।" },
  { t: "E", rev: true, en: "I keep in the background.", hi: "मैं पीछे रहना पसंद करता/करती हूँ।" },
  { t: "A", rev: true, en: "I am not really interested in others.", hi: "मुझे दूसरों में ख़ास रुचि नहीं होती।" },
  { t: "C", rev: true, en: "I make a mess of things.", hi: "मुझसे चीज़ें अक्सर बिखर जाती हैं।" },
  { t: "N", rev: true, en: "I seldom feel blue.", hi: "मैं कम ही उदास होता/होती हूँ।" },
  { t: "O", rev: true, en: "I do not have a good imagination.", hi: "मेरी कल्पना-शक्ति अच्छी नहीं है।" },
];

export type Big5 = Record<Trait, number>; // 0–100

export function scoreBig5(answers: number[]): { scores: Big5; code: string } {
  if (answers.length !== ITEMS.length || answers.some((a) => !(a >= 1 && a <= 5))) throw new Error("bad answers");
  const sum: Record<Trait, number> = { E: 0, A: 0, C: 0, N: 0, O: 0 };
  ITEMS.forEach((it, i) => { sum[it.t] += it.rev ? 6 - answers[i] : answers[i]; });
  const scores = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(((v - 4) / 16) * 100)])) as Big5;
  // SLOAN-style 5-letter code: Social/Reserved, Limbic/Calm, Organized/Unstructured, Accommodating/Egocentric, Inquisitive/Non-curious
  const code = [scores.E >= 50 ? "S" : "R", scores.N >= 50 ? "L" : "C", scores.C >= 50 ? "O" : "U", scores.A >= 50 ? "A" : "E", scores.O >= 50 ? "I" : "N"].join("");
  return { scores, code };
}

export function big5Tone(s: Big5): string[] {
  const out: string[] = [];
  if (s.N >= 60) out.push("worries easily: open with calm reassurance, keep steps small and doable");
  if (s.N <= 35) out.push("emotionally steady: can take frank, direct feedback");
  if (s.C >= 60) out.push("organised: give the plan in a clear order with times (first this, then this), in flowing sentences");
  if (s.C <= 35) out.push("less structured: give one simple next step rather than a long plan");
  if (s.A >= 60) out.push("warm and cooperative: acknowledge feelings and relationships");
  if (s.A <= 35) out.push("prefers blunt logic over emotional language");
  if (s.E >= 60) out.push("outgoing: energetic tone, suggest actions involving people");
  if (s.E <= 35) out.push("reserved: quiet tone, suggest private, reflective actions");
  if (s.O >= 60) out.push("open to ideas: metaphors and deeper meaning land well");
  if (s.O <= 35) out.push("practical: avoid abstract philosophy, keep it concrete");
  return out;
}
