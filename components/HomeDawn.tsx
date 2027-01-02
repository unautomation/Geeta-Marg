"use client";
// Home: one place to ask, topics to tap, today's shloka, and the four guides.
import { useState } from "react";
import type { VerseCard } from "@/lib/verse_lookup";
import { GUIDES, type Guide, type GuideId } from "@/lib/guides";
import GuideFace from "@/components/GuideFace";
import VerseOfDay from "@/components/VerseOfDay";
import { hiName } from "@/components/GuidePicker";
import type { Lang } from "@/lib/i18n";

const TOPICS: { icon: string; en: string; hi: string; ask: string; askHi: string }[] = [
  { icon: "🔥", en: "Anger", hi: "क्रोध", ask: "I get angry quickly and regret it later. How do I control my anger?", askHi: "मुझे जल्दी गुस्सा आ जाता है और बाद में पछतावा होता है। गुस्से पर काबू कैसे पाऊँ?" },
  { icon: "🌊", en: "Worry", hi: "चिंता", ask: "I keep worrying about the future. How do I calm my mind?", askHi: "मैं भविष्य की चिंता करता रहता हूँ। मन को शांत कैसे करूँ?" },
  { icon: "🧭", en: "Purpose", hi: "उद्देश्य", ask: "I feel lost. How do I find my purpose?", askHi: "मैं भटका हुआ महसूस करता हूँ। अपना उद्देश्य कैसे खोजूँ?" },
  { icon: "💼", en: "Work", hi: "काम", ask: "I work hard but do not get the results I want. What should I do?", askHi: "मैं मेहनत करता हूँ पर मनचाहा फल नहीं मिलता। क्या करूँ?" },
  { icon: "🏠", en: "Family", hi: "परिवार", ask: "There is tension at home with my family. How do I handle it?", askHi: "घर में परिवार के साथ तनाव है। इसे कैसे सँभालूँ?" },
  { icon: "🎯", en: "Focus", hi: "एकाग्रता", ask: "I cannot focus and I keep putting things off. How do I stay disciplined?", askHi: "मेरा ध्यान नहीं लगता और मैं काम टालता रहता हूँ। अनुशासन कैसे लाऊँ?" },
  { icon: "🍂", en: "Letting go", hi: "मोह छोड़ना", ask: "I cannot let go of something that is over. How do I move on?", askHi: "जो बीत गया उसे छोड़ नहीं पा रहा हूँ। आगे कैसे बढ़ूँ?" },
  { icon: "⚖️", en: "Decisions", hi: "निर्णय", ask: "I have a hard decision to make and I am confused. How do I choose?", askHi: "मुझे एक कठिन निर्णय लेना है और उलझन में हूँ। कैसे चुनूँ?" },
];

export default function HomeDawn({ lang, name, last, guideId, onAsk, onGuide, onOpenVerse, onContinue }: {
  lang: Lang; name: string | null; last: { title: string } | null; guideId: GuideId;
  onAsk: (text: string) => void; onGuide: (g: Guide) => void; onOpenVerse: (v: VerseCard) => void; onContinue: () => void;
}) {
  const [q, setQ] = useState("");
  const hi = lang === "hi";
  const first = name?.trim().split(/\s+/)[0];
  return (
    <div className="gm-home">
      <section className="gm-dawn">
        <i className="gm-sun" aria-hidden />
        <svg viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden className="gm-hills">
          <path d="M0 110q60-34 120-12t120-10 160 14v48H0z" fill="#0F5357" /><path d="M0 128q80-26 170-6t230-8v36H0z" fill="#0A3B40" />
        </svg>
        <div className="gm-greet">
          <h1>{hi ? `नमस्ते${first ? `, ${first}` : ""}` : `Namaste${first ? `, ${first}` : ""}`}</h1>
          <p>{hi ? "आज मन में क्या है?" : "What is on your mind today?"}</p>
        </div>
      </section>
      <form className="gm-ask" onSubmit={(e) => { e.preventDefault(); if (q.trim()) onAsk(q.trim()); }}>
        <GuideFace id={guideId} size={38} />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={1000} aria-label={hi ? "अपना प्रश्न लिखें" : "Your question"} placeholder={hi ? "अपनी बात लिखिए…" : "Write it in your own words…"} />
        <button type="submit" disabled={!q.trim()}>{hi ? "पूछें" : "Ask"}</button>
      </form>
      {last && <button type="button" className="gm-continue" onClick={onContinue}><span>{hi ? "पिछली बातचीत जारी रखें" : "Continue your last chat"}</span><b>{last.title}</b></button>}

      <h2>{hi ? "विषय चुनें" : "Or start with a feeling"}</h2>
      <div className="gm-topics">{TOPICS.map((t) => <button key={t.en} type="button" onClick={() => onAsk(hi ? t.askHi : t.ask)}><span aria-hidden>{t.icon}</span>{hi ? t.hi : t.en}</button>)}</div>

      <h2>{hi ? "आज का श्लोक" : "Today's shloka"}</h2>
      <VerseOfDay lang={lang} onOpen={onOpenVerse} />

      <h2>{hi ? "अपना मार्गदर्शक चुनें" : "Choose who you talk to"}</h2>
      <div className="gm-guides">
        {Object.values(GUIDES).map((g) => (
          <button key={g.id} type="button" onClick={() => onGuide(g)}>
            <GuideFace id={g.id} size={58} />
            <span><b>{hi ? hiName(g.id) : g.displayName}</b><small>{hi ? g.lineHi : g.line}</small></span>
          </button>
        ))}
      </div>
      <p className="gm-note">{hi ? "ये AI मार्गदर्शक हैं, असली व्यक्ति नहीं।" : "These guides are AI, not real people."}</p>
    </div>
  );
}
