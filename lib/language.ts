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

export function languageInstruction(lang: ReplyLanguage): string {
  switch (lang) {
    case "hindi":
      return "LANGUAGE: The person writes in Hindi (Devanagari). Write your ENTIRE reply in Hindi, in Devanagari script, from the first word to the last. Do not switch to English for any paragraph, step or teaching.";
    case "hinglish":
      return "LANGUAGE: The person writes in Hinglish (Hindi in English letters). Write your ENTIRE reply in Hinglish, in Roman script, like a WhatsApp message from a wise friend, for example: \"Aapki baat samajh aati hai. Pehle ek kaam kijiye...\". Every paragraph, step, quote and the Gita teaching must be in Hinglish. Do not switch to plain English and do not use Devanagari.";
    default:
      return "LANGUAGE: The person writes in English. Write your entire reply in English.";
  }
}
