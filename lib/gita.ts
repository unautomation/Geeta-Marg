// Structure of the Bhagavad Gita: 18 chapters, 700 verses (standard count).
export const CHAPTERS: { n: number; verses: number; en: string; hi: string }[] = [
  { n: 1, verses: 47, en: "Arjuna's Despair", hi: "अर्जुनविषादयोग" },
  { n: 2, verses: 72, en: "The Yoga of Knowledge", hi: "सांख्ययोग" },
  { n: 3, verses: 43, en: "The Yoga of Action", hi: "कर्मयोग" },
  { n: 4, verses: 42, en: "Knowledge and Renunciation of Action", hi: "ज्ञानकर्मसंन्यासयोग" },
  { n: 5, verses: 29, en: "The Yoga of Renunciation", hi: "कर्मसंन्यासयोग" },
  { n: 6, verses: 47, en: "The Yoga of Meditation", hi: "आत्मसंयमयोग" },
  { n: 7, verses: 30, en: "Knowledge and Wisdom", hi: "ज्ञानविज्ञानयोग" },
  { n: 8, verses: 28, en: "The Imperishable Absolute", hi: "अक्षरब्रह्मयोग" },
  { n: 9, verses: 34, en: "The Royal Secret", hi: "राजविद्याराजगुह्ययोग" },
  { n: 10, verses: 42, en: "Divine Glories", hi: "विभूतियोग" },
  { n: 11, verses: 55, en: "The Cosmic Form", hi: "विश्वरूपदर्शनयोग" },
  { n: 12, verses: 20, en: "The Yoga of Devotion", hi: "भक्तियोग" },
  { n: 13, verses: 34, en: "The Field and its Knower", hi: "क्षेत्रक्षेत्रज्ञविभागयोग" },
  { n: 14, verses: 27, en: "The Three Qualities", hi: "गुणत्रयविभागयोग" },
  { n: 15, verses: 20, en: "The Supreme Person", hi: "पुरुषोत्तमयोग" },
  { n: 16, verses: 24, en: "Divine and Demonic Natures", hi: "दैवासुरसम्पद्विभागयोग" },
  { n: 17, verses: 28, en: "The Three Kinds of Faith", hi: "श्रद्धात्रयविभागयोग" },
  { n: 18, verses: 78, en: "Liberation through Renunciation", hi: "मोक्षसंन्यासयोग" },
];

export const ALL_REFS: string[] = CHAPTERS.flatMap((c) => Array.from({ length: c.verses }, (_, i) => `${c.n}.${i + 1}`));

// Card content per verse, our own wording. Filled chapter by chapter after Udit's sign-off.
// learn = 2-line learning; task = only where a practical action genuinely fits.
export type VerseContent = { meaning: string; meaningHi?: string; learn?: string; learnHi?: string; task?: string; taskHi?: string };
export const GITA_CONTENT: Record<string, VerseContent> = {};
