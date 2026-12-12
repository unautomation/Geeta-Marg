"use client";
// Learn the Gita: swipe through verse cards (reference, meaning, lesson, one practice).
import { useEffect, useRef, useState, type CSSProperties } from "react";
import SiteHeader from "@/components/SiteHeader";
import { VERSE_BANK } from "@/lib/verse_bank";
import { verseCard } from "@/lib/verse_lookup";
import { VERSE_HI } from "@/lib/verse_hi";
import { DICT, getLangClient, type Lang } from "@/lib/i18n";
import { useShlokas } from "@/lib/useShlokas";
import ShlokaBlock from "@/components/ShlokaBlock";

const order = (r: string) => r.split(".").map(Number).reduce((a, n, i) => a + n * (i === 0 ? 1000 : 1), 0);
const CARDS = [...VERSE_BANK].sort((a, b) => order(a.ref) - order(b.ref)).map((v) => verseCard(v.ref)!).filter(Boolean);
const KEY = "gm_learn_pos";

export default function Learn() {
  const [lang, setLang] = useState<Lang>("en");
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);
  const shlokas = useShlokas();
  const t = DICT[lang];

  useEffect(() => {
    setLang(getLangClient());
    try { const n = Number(localStorage.getItem(KEY)); if (n >= 0 && n < CARDS.length) setI(n); } catch { /* ignore */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, String(i)); } catch { /* ignore */ } }, [i]);

  const go = (d: number) => setI((x) => Math.min(CARDS.length - 1, Math.max(0, x + d)));
  const c = CARDS[i];
  const bank = VERSE_BANK.find((v) => v.ref === c.ref);

  return (
    <main style={s.page}>
      <SiteHeader active="learn" lang={lang} compact />
      <h1 style={s.h1}>{t.learnTitle}</h1>
      <a href="/learn/full" style={{ display: "block", textAlign: "center", padding: "14px", borderRadius: 14, background: "linear-gradient(135deg,#8A4B2A,#C9A46A)", color: "#FFF8EE", fontWeight: 700, fontSize: 16, textDecoration: "none" }}>
        📖 {lang === "hi" ? "पूरी गीता सीखें: 18 अध्याय, 700 श्लोक" : "Learn the full Gita: 18 chapters, 700 verses"}
      </a>
      <div style={s.progress}><div style={{ ...s.bar, width: `${((i + 1) / CARDS.length) * 100}%` }} /></div>
      <div style={s.count}>{i + 1} / {CARDS.length}</div>

      <article
        style={s.card}
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (startX.current === null) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          startX.current = null;
        }}
      >
        <div style={s.ref}>{t.gita} {c.ref}</div>
        <ShlokaBlock s={shlokas?.[c.ref]} />
        <h2 style={s.h2}>{t.meaning}</h2>
        <p style={s.big}>{lang === "hi" ? VERSE_HI[c.ref] ?? bank?.meaning : bank?.meaning}</p>
        {lang === "en" && c.layman && c.layman !== bank?.meaning && (
          <>
            <h2 style={s.h2}>{t.lesson}</h2>
            <p style={s.p}>{c.layman}</p>
          </>
        )}
        {lang === "en" && c.practicalStep && (
          <>
            <h2 style={s.h2}>{t.tryToday}</h2>
            <p style={s.p}>{c.practicalStep}</p>
          </>
        )}
      </article>

      <div style={s.nav}>
        <button style={{ ...s.btn, opacity: i === 0 ? 0.4 : 1 }} disabled={i === 0} onClick={() => go(-1)}>{t.prev}</button>
        <button style={{ ...s.btn, opacity: i === CARDS.length - 1 ? 0.4 : 1 }} disabled={i === CARDS.length - 1} onClick={() => go(1)}>{t.next}</button>
      </div>
      <p style={s.hint}>{t.swipeHint}</p>
    </main>
  );
}

const s: Record<string, CSSProperties> = {
  page: { maxWidth: 640, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 12 },
  h1: { margin: "6px 0 0", fontSize: 20, color: "#8A4B2A", fontFamily: "Georgia, serif", textAlign: "center" },
  progress: { height: 6, background: "#F0DCB8", borderRadius: 99, overflow: "hidden" },
  bar: { height: "100%", background: "#2F6F73", transition: "width 0.25s" },
  count: { textAlign: "center", fontSize: 12, color: "#7A5C45" },
  card: { background: "linear-gradient(160deg,#0F4C4A,#06302F)", color: "#fff", borderRadius: 20, padding: "28px 22px", minHeight: 340, boxShadow: "0 6px 20px rgba(0,0,0,0.15)", touchAction: "pan-y", userSelect: "none" },
  ref: { color: "#E8C98A", fontWeight: 700, fontSize: 20, fontFamily: "Georgia, serif", textAlign: "center", marginBottom: 18 },
  h2: { margin: "16px 0 4px", fontSize: 12, letterSpacing: 1, color: "#E8C98A", textTransform: "uppercase" },
  big: { margin: 0, fontSize: 21, lineHeight: 1.55, fontFamily: "Georgia, serif" },
  p: { margin: 0, fontSize: 15.5, lineHeight: 1.6, color: "#E6F1EF" },
  nav: { display: "flex", justifyContent: "space-between", gap: 10 },
  btn: { flex: 1, padding: "12px 16px", fontSize: 16, borderRadius: 12, border: "none", background: "#2F6F73", color: "#FFF8EE", fontWeight: 600, cursor: "pointer" },
  hint: { textAlign: "center", fontSize: 12, color: "#7A5C45", margin: 0 },
};
