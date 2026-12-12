// App language (English / Hindi). Stored in a cookie so both pages and the server can read it.
export type Lang = "en" | "hi";
export const LANG_COOKIE = "gm_lang";

export function getLangClient(): Lang {
  if (typeof document === "undefined") return "en";
  return /(?:^|;\s*)gm_lang=hi/.test(document.cookie) ? "hi" : "en";
}

export function setLangClient(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

const en = {
  // tabs
  home: "Home", about: "About", support: "Support", contact: "Contact", legal: "Privacy & Terms", settings: "Settings", learn: "Learn Gita", plan: "Your Plan",
  tagline: "Share what's on your mind, and find a calm path.",
  // sign in
  signUpTitle: "Sign up or sign in, free",
  aiNotice: "You are talking with an AI guide. It is not a real person, a priest, a licensed counsellor, a doctor or a lawyer. For emergencies, call 112. For mental health support, call Tele-MANAS on 14416.",
  iUnderstand: "I understand that this is an AI guide.",
  iAgree: "I agree to the", privacyTerms: "Privacy Policy and Terms",
  google: "Continue with Google",
  orEmail: "or sign up / sign in with your email (we send a 6-digit code)",
  codeSent: "We sent a 6-digit code to", codeSent2: "Enter it below. Check spam if it doesn't arrive in a minute.",
  codePh: "6-digit code", verify: "Verify", sendCode: "Send code", useOther: "Use a different email or resend",
  // profile
  aboutYou: "Tell us a little about you", aboutYouSub: "This keeps your chats safe and confirms you are 18 or older.",
  name: "Name", dob: "Date of birth", country: "Country", appLang: "App language",
  confirm18: "I confirm that I am 18 years of age or older.", saveContinue: "Save and continue", signOut: "Sign out",
  // chat
  newChat: "+ New chat", chatsEmpty: "Your conversations will appear here.", savedVerses: "★ Saved verses",
  contactUs: "Contact us", legalLong: "Privacy, Terms, Refund",
  chooseGuide: "Choose your guide", orOpen: "Or open ☰ to continue an earlier conversation.",
  ancient: "Ancient thinking", modern: "Modern thinking",
  makeDefault: "Set as default", isDefault: "Default",
  talkingWith: "Talking with", changeGuide: "Change guide",
  placeholder: "Share as much as you like. Press Enter for a new line.", send: "Send",
  versesTitle: "Verses for this conversation",
  versesEmpty: "Once you share what's on your mind, verses that fit will appear here.",
  limitTitle: "You have reached today's free limit", limitNext: "Your next message will be available in",
  paidSoon: "Paid plans are available in the Android app soon.", ok: "OK",
  // verse of day / learn
  vod: "VERSE OF THE DAY", shareStory: "↗ Share to Status / Story", preparing: "Preparing…",
  storyVod: "Verse of the day", storyTry: "Today, try this", storyAsk: "Ask your own question free", gita: "Bhagavad Gita",
  learnTitle: "Learn the Gita, one card at a time", prev: "← Previous", next: "Next →", meaning: "Meaning", lesson: "What it teaches", tryToday: "Try today",
  swipeHint: "Swipe left or right, or use the buttons.",
};
type Dict = typeof en;

const hi: Dict = {
  home: "होम", about: "परिचय", support: "सहायता", contact: "संपर्क", legal: "गोपनीयता और शर्तें", settings: "सेटिंग्स", learn: "गीता सीखें", plan: "आपका प्लान",
  tagline: "जो मन में है, कहिए, और शांत राह पाइए।",
  signUpTitle: "मुफ़्त साइन अप या साइन इन करें",
  aiNotice: "आप एक AI मार्गदर्शक से बात कर रहे हैं। यह कोई असली व्यक्ति, पुजारी, लाइसेंसधारी काउंसलर, डॉक्टर या वकील नहीं है। आपातकाल में 112 पर कॉल करें। मानसिक स्वास्थ्य सहायता के लिए टेली-मानस 14416 पर कॉल करें।",
  iUnderstand: "मैं समझता/समझती हूँ कि यह एक AI मार्गदर्शक है।",
  iAgree: "मैं सहमत हूँ:", privacyTerms: "गोपनीयता नीति और शर्तें",
  google: "Google से जारी रखें",
  orEmail: "या अपने ईमेल से साइन अप / साइन इन करें (हम 6 अंकों का कोड भेजेंगे)",
  codeSent: "हमने 6 अंकों का कोड भेजा है:", codeSent2: "नीचे डालें। एक मिनट में न आए तो स्पैम फ़ोल्डर देखें।",
  codePh: "6 अंकों का कोड", verify: "पुष्टि करें", sendCode: "कोड भेजें", useOther: "दूसरा ईमेल डालें या दोबारा भेजें",
  aboutYou: "अपने बारे में थोड़ा बताइए", aboutYouSub: "इससे आपकी बातचीत सुरक्षित रहती है और पुष्टि होती है कि आप 18 वर्ष या उससे अधिक के हैं।",
  name: "नाम", dob: "जन्म तिथि", country: "देश", appLang: "ऐप की भाषा",
  confirm18: "मैं पुष्टि करता/करती हूँ कि मेरी उम्र 18 वर्ष या उससे अधिक है।", saveContinue: "सेव करें और आगे बढ़ें", signOut: "साइन आउट",
  newChat: "+ नई बातचीत", chatsEmpty: "आपकी बातचीत यहाँ दिखेगी।", savedVerses: "★ सहेजे गए श्लोक",
  contactUs: "संपर्क करें", legalLong: "गोपनीयता, शर्तें, रिफ़ंड",
  chooseGuide: "अपना मार्गदर्शक चुनें", orOpen: "या पुरानी बातचीत जारी रखने के लिए ☰ खोलें।",
  ancient: "प्राचीन दृष्टि", modern: "आधुनिक दृष्टि",
  makeDefault: "डिफ़ॉल्ट बनाएँ", isDefault: "डिफ़ॉल्ट",
  talkingWith: "बात हो रही है:", changeGuide: "मार्गदर्शक बदलें",
  placeholder: "जितना चाहें लिखें। नई पंक्ति के लिए Enter दबाएँ।", send: "भेजें",
  versesTitle: "इस बातचीत के श्लोक",
  versesEmpty: "जब आप अपनी बात बताएँगे, तब उससे जुड़े श्लोक यहाँ दिखेंगे।",
  limitTitle: "आज की मुफ़्त सीमा पूरी हो गई", limitNext: "आपका अगला संदेश इतने समय बाद भेजा जा सकेगा:",
  paidSoon: "पेड प्लान जल्द ही Android ऐप में उपलब्ध होंगे।", ok: "ठीक है",
  vod: "आज का श्लोक", shareStory: "↗ स्टेटस / स्टोरी पर शेयर करें", preparing: "तैयार हो रहा है…",
  storyVod: "आज का श्लोक", storyTry: "आज यह करके देखें", storyAsk: "अपना सवाल मुफ़्त में पूछें", gita: "श्रीमद्भगवद्गीता",
  learnTitle: "गीता सीखें, एक कार्ड एक बार में", prev: "← पिछला", next: "अगला →", meaning: "अर्थ", lesson: "यह क्या सिखाता है", tryToday: "आज करके देखें",
  swipeHint: "दाएँ या बाएँ स्वाइप करें, या बटन दबाएँ।",
};

export const DICT: Record<Lang, Dict> = { en, hi };
export type Key = keyof Dict;
