// Detects which language the person is writing in, so the whole reply stays in that one language.
export type ReplyLanguage = "hindi" | "hinglish" | "english";

const HINGLISH_WORDS = new Set([
  "hai", "hain", "ho", "hoon", "hu", "tha", "thi", "mera", "meri", "mere", "mujhe", "mujh", "main", "mein",
  "kya", "kyu", "kyun", "kaise", "kaisa", "kab", "kaha", "kahan", "nahi", "nahin", "bhi", "aur", "ko",
  "se", "ka", "ki", "ke", "tum", "aap", "apna", "apni", "wo", "woh", "vo", "yeh", "ye", "kar", "karu", "karun",
  "karna", "raha", "rahi", "rahe", "gaya", "gayi", "lagta", "lagti", "sab", "kuch", "bahut", "bohot", "pyaar",
  "dil", "ghar", "biwi", "pati", "patni", "beta", "beti", "dost", "naukri", "paisa", "paise", "samajh", "pata",
  "chahiye", "chahta", "chahti", "sakta", "sakti", "hota", "hoti", "baat", "log", "jab", "tab", "phir", "abhi",
]);

export function detectLanguage(text: string): ReplyLanguage {
  if (/[ऀ-ॿ]/.test(text)) return "hindi";
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (!words.length) return "english";
  const hits = words.filter((w) => HINGLISH_WORDS.has(w)).length;
  // Two or more Hindi words, or a fifth of the message, means Hinglish.
  return hits >= 2 || hits / words.length >= 0.2 ? "hinglish" : "english";
}

// How a real Indian speaks, not a translated English bot. Shared by Hindi and Hinglish.
const NATURAL_HINDI = `SPEAK LIKE A REAL PERSON FROM INDIA, NOT A TRANSLATED ENGLISH BOT:
- Think directly in Hindi. Never write an English sentence and translate it word by word.
- Use everyday bolchaal Hindi, the way a caring elder talks at home or on a phone call. Avoid bookish or Sanskrit-heavy words: say "asar", "pareshani", "dimaag", "mann", "himmat", "kaam" instead of "prabhavit", "suvidha", "sthiti", "manodasha", "samasya ka samadhan".
- Mix in the English words Indians normally use (boss, office, tension, plan, meeting, phone, message, sorry), exactly as people say them.
- Use natural spoken particles where they fit: "dekhiye", "achha", "toh", "na", "bas", "zara", "thoda". Short sentences. Warm, direct, a little informal, always respectful ("aap").
- Never copy English idioms or English sentence order, and never start with a literal translation of "I hear you" or "It sounds like".
- BAD (robotic, translated): "Aapke boss ki lagatar pareshani se aapki kaam ki suvidha aur man ki shanti dono hi prabhavit ho rahi hain."
- GOOD (natural): "Achha, matlab boss har chhoti baat mein dakhal dete hain, aur isse aapka mann kaam mein lag hi nahi pa raha. Ye sach mein thaka dene wali cheez hai."`;

export function languageInstruction(lang: ReplyLanguage): string {
  switch (lang) {
    case "hindi":
      return `LANGUAGE: The person writes in Hindi (Devanagari). Write your ENTIRE reply in Hindi, in Devanagari script, from the first word to the last, including any closing offer or quoted line. Common English words Indians use (बॉस, ऑफिस, टेंशन, प्लान) may stay, written in Devanagari.\n${NATURAL_HINDI}\n(The examples above are in Roman letters only for illustration; you write in Devanagari.)`;
    case "hinglish":
      return `LANGUAGE: The person writes in Hinglish (Hindi in English letters). Write your ENTIRE reply in Hinglish, in Roman script, like a WhatsApp message from a wise elder friend. Every sentence, including the closing offer, any quoted line and the Gita teaching, must be in Hinglish. Never end with a plain-English line, and do not use Devanagari.\n${NATURAL_HINDI}`;
    default:
      return "LANGUAGE: The person writes in English. Write your entire reply in English.";
  }
}
