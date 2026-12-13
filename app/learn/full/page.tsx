"use client";
// Learn the full Gita: one card per verse (700). Swipe left/right = next/previous verse,
// up/down = next/previous chapter. Map shows every verse; unread verses carry a green dot.
// Free users see an ad card after every 10th swipe.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import SiteHeader from "@/components/SiteHeader";
import { CHAPTERS, ALL_REFS, GITA_CONTENT } from "@/lib/gita";
import { VERSE_BANK } from "@/lib/verse_bank";
import { verseCard } from "@/lib/verse_lookup";
import { VERSE_HI } from "@/lib/verse_hi";
import { getLangClient, type Lang } from "@/lib/i18n";
import { usePlan } from "@/lib/usePlan";
import { showsAds } from "@/components/AdSlot";
import { useShlokas } from "@/lib/useShlokas";
import ShlokaBlock from "@/components/ShlokaBlock";

const POS = "gm_full_pos";
const AD_SECONDS = 15; // ad must play this long before the reader can continue
const READ = "gm_full_read";

function content(ref: string, lang: Lang) {
  const c = GITA_CONTENT[ref];
  const bank = VERSE_BANK.find((v) => v.ref === ref);
  const card = verseCard(ref);
  const meaning = lang === "hi" ? c?.meaningHi ?? VERSE_HI[ref] ?? c?.meaning ?? bank?.meaning : c?.meaning ?? bank?.meaning;
  const learn = lang === "hi" ? c?.learnHi : c?.learn ?? (card?.layman && card.layman !== bank?.meaning ? card.layman : undefined);
  const task = lang === "hi" ? c?.taskHi : c?.task ?? card?.practicalStep;
  return { meaning, learn, task: task || undefined };
}

export default function FullGita() {
  const [lang, setLang] = useState<Lang>("en");
  const [i, setI] = useState(0);
  const [read, setRead] = useState<Set<string>>(new Set());
  const [showMap, setShowMap] = useState(false);
  const [swipes, setSwipes] = useState(0);
  const [adOpen, setAdOpen] = useState(false);
  const [adLeft, setAdLeft] = useState(0);
  const [q, setQ] = useState("");
  const [qErr, setQErr] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const { plan } = usePlan();
  const shlokas = useShlokas();
  const hi = lang === "hi";

  useEffect(() => {
    setLang(getLangClient());
    try {
      const n = Number(localStorage.getItem(POS));
      if (n >= 0 && n < ALL_REFS.length) setI(n);
      setRead(new Set(JSON.parse(localStorage.getItem(READ) ?? "[]") as string[]));
    } catch { /* ignore */ }
  }, []);

  const ref = ALL_REFS[i];
  // While the ad is counting down, the phone's Back button and the menu are frozen too.
  useEffect(() => {
    if (!adOpen || adLeft <= 0) return;
    history.pushState({ adLock: true }, "");
    const stay = () => history.pushState({ adLock: true }, "");
    window.addEventListener("popstate", stay);
    return () => window.removeEventListener("popstate", stay);
  }, [adOpen, adLeft > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!adOpen || adLeft <= 0) return;
    const t = setTimeout(() => setAdLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [adOpen, adLeft]);
  useEffect(() => {
    try { localStorage.setItem(POS, String(i)); } catch { /* ignore */ }
    setRead((r) => {
      if (r.has(ref)) return r;
      const next = new Set(r); next.add(ref);
      try { localStorage.setItem(READ, JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  }, [i, ref]);

  function move(to: number) {
    if (adOpen) return; // no swiping or skipping while an ad is on screen
    const target = Math.min(ALL_REFS.length - 1, Math.max(0, to));
    if (target === i) return;
    const n = swipes + 1;
    setSwipes(n);
    if (showsAds(plan) && n % 8 === 0) { setAdOpen(true); setAdLeft(AD_SECONDS); }
    setI(target);
  }
  const [ch, vs] = ref.split(".").map(Number);
  const chap = CHAPTERS[ch - 1];
  const chapterStart = (c: number) => ALL_REFS.indexOf(`${c}.1`);
  const nextVerse = () => move(i + 1);
  const prevVerse = () => move(i - 1);
  const nextChapter = () => ch < 18 && move(chapterStart(ch + 1));
  const prevChapter = () => move(chapterStart(ch > 1 && vs === 1 ? ch - 1 : ch));

  function jump(r: string) {
    const idx = ALL_REFS.indexOf(r);
    if (adOpen && adLeft > 0) return false; // the ad cannot be skipped by jumping either
    if (idx >= 0) { setI(idx); setAdOpen(false); setQErr(false); return true; }
    setQErr(true); return false;
  }
  function search() {
    const m = q.trim().match(/^(\d{1,2})\D+(\d{1,2})$/) ?? q.trim().match(/^(\d{1,2})$/);
    if (!m) { setQErr(true); return; }
    if (jump(`${Number(m[1])}.${m[2] ? Number(m[2]) : 1}`)) setQ("");
  }

  const c = content(ref, lang);

  return (
    <main style={s.page}>
      <SiteHeader active="learn" lang={lang} compact />
      <div style={s.row}>
        <a href="/learn" style={s.small}>← {hi ? "27 मुख्य श्लोक" : "27 key verses"}</a>
        <button style={s.mapBtn} onClick={() => setShowMap((m) => !m)}>🗓 {hi ? "श्लोक मानचित्र" : "Verse map"}</button>
      </div>
      <div style={s.finder}>
        <select aria-label={hi ? "अध्याय" : "Chapter"} style={s.sel} value={ch} onChange={(e) => jump(`${e.target.value}.1`)}>
          {CHAPTERS.map((cp) => <option key={cp.n} value={cp.n}>{hi ? `अध्याय ${cp.n}` : `Chapter ${cp.n}`}</option>)}
        </select>
        <select aria-label={hi ? "श्लोक" : "Verse"} style={s.sel} value={vs} onChange={(e) => jump(`${ch}.${e.target.value}`)}>
          {Array.from({ length: chap.verses }, (_, k) => <option key={k} value={k + 1}>{hi ? `श्लोक ${k + 1}` : `Verse ${k + 1}`}</option>)}
        </select>
        <form style={{ display: "flex", flex: 1, gap: 4, minWidth: 140 }} onSubmit={(e) => { e.preventDefault(); search(); }}>
          <input style={{ ...s.sel, flex: 1, minWidth: 0, borderColor: qErr ? "#9B3D2A" : "#E6D7C3" }} inputMode="decimal" placeholder={hi ? "जैसे 2.47" : "e.g. 2.47"} value={q} onChange={(e) => { setQ(e.target.value); setQErr(false); }} />
          <button type="submit" style={s.go}>{hi ? "जाएँ" : "Go"}</button>
        </form>
      </div>
      {qErr && <div style={{ ...s.hint, color: "#9B3D2A" }}>{hi ? "ऐसा श्लोक नहीं मिला। अध्याय 1–18 और सही श्लोक संख्या लिखें, जैसे 2.47" : "No such verse. Use chapter 1–18 and a valid verse number, e.g. 2.47"}</div>}
      <div style={s.chapter}>{hi ? `अध्याय ${ch} · ${chap.hi}` : `Chapter ${ch} · ${chap.en}`}</div>
      <div style={s.progress}><div style={{ ...s.bar, width: `${(read.size / ALL_REFS.length) * 100}%` }} /></div>
      <div style={s.count}>{read.size} / {ALL_REFS.length} {hi ? "पढ़े गए" : "read"}</div>

      {adOpen ? (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "#1E1E1E", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <article style={{ ...s.card, width: "100%", maxWidth: 520, background: "#1E1E1E", alignItems: "center", justifyContent: "center", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 12, letterSpacing: 1, color: "#BBB" }}>{hi ? "विज्ञापन" : "ADVERTISEMENT"}</div>
          <div style={{ width: "100%", aspectRatio: "16/9", background: "#333", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#999", fontSize: 13 }}>{hi ? "वीडियो विज्ञापन" : "Video ad"}</div>
          {adLeft <= 0 && <a href="/plan" style={{ color: "#E8C98A", fontSize: 13 }}>{hi ? "प्रीमियम लें, विज्ञापन हटाएँ (₹100/माह)" : "Go Premium to remove ads (₹100/month)"}</a>}
          <button style={{ ...s.btn, opacity: adLeft > 0 ? 0.5 : 1 }} disabled={adLeft > 0} onClick={() => setAdOpen(false)}>
            {adLeft > 0 ? (hi ? `${adLeft} सेकंड में जारी रखें` : `Continue in ${adLeft}s`) : hi ? "जारी रखें →" : "Continue →"}
          </button>
        </article>
        </div>
      ) : (
        <article
          style={s.card}
          onTouchStart={(e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const dx = e.changedTouches[0].clientX - start.current.x;
            const dy = e.changedTouches[0].clientY - start.current.y;
            start.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
            if (Math.abs(dx) > Math.abs(dy)) { if (dx < 0) nextVerse(); else prevVerse(); }
            else { if (dy < 0) nextChapter(); else prevChapter(); }
          }}
        >
          <div style={s.ref}>{hi ? "श्रीमद्भगवद्गीता" : "Bhagavad Gita"} {ref}</div>
          <ShlokaBlock s={shlokas?.[ref]} />
          {c.meaning ? (
            <>
              <h2 style={s.h2}>{hi ? "अर्थ" : "Meaning"}</h2>
              <p style={s.big}>{c.meaning}</p>
              {c.learn && (<><h2 style={s.h2}>{hi ? "सीख" : "Learning"}</h2><p style={s.p}>{c.learn}</p></>)}
              {c.task && (<><h2 style={s.h2}>{hi ? "आज करके देखें" : "Try today"}</h2><p style={s.p}>{c.task}</p></>)}
            </>
          ) : (
            <p style={{ ...s.p, textAlign: "center", marginTop: 14, fontSize: 13, opacity: 0.8 }}>{hi ? "इस श्लोक का सरल अर्थ जल्द यहाँ आएगा।" : "A plain-language meaning for this verse is coming soon."}</p>
          )}
        </article>
      )}

      <div style={s.nav}>
        <button style={s.btn} onClick={prevVerse} disabled={i === 0}>←</button>
        <button style={s.btnAlt} onClick={prevChapter}>↑ {hi ? "अध्याय" : "Chapter"}</button>
        <button style={s.btnAlt} onClick={nextChapter} disabled={ch === 18}>↓ {hi ? "अध्याय" : "Chapter"}</button>
        <button style={s.btn} onClick={nextVerse} disabled={i === ALL_REFS.length - 1}>→</button>
      </div>
      <p style={s.hint}>{hi ? "बाएँ/दाएँ स्वाइप: अगला/पिछला श्लोक · ऊपर/नीचे स्वाइप: अगला/पिछला अध्याय" : "Swipe left/right: next/previous verse · Swipe up/down: next/previous chapter"}</p>

      {showMap && (
        <div style={s.overlay} onClick={() => setShowMap(false)}>
          <div style={s.mapBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ color: "#8A4B2A" }}>{hi ? "श्लोक मानचित्र" : "Verse map"}</strong>
              <button style={s.close} onClick={() => setShowMap(false)}>×</button>
            </div>
            <p style={{ ...s.hint, textAlign: "left" }}>🟢 {hi ? "= अभी पढ़ना बाकी" : "= not read yet"}</p>
            {CHAPTERS.map((cp) => (
              <div key={cp.n} style={{ marginBottom: 10 }}>
                <div style={s.mapCh}>{hi ? `अध्याय ${cp.n} · ${cp.hi}` : `Chapter ${cp.n} · ${cp.en}`}</div>
                <div style={s.grid}>
                  {Array.from({ length: cp.verses }, (_, k) => {
                    const r = `${cp.n}.${k + 1}`;
                    const isCur = r === ref;
                    return (
                      <button key={r} style={{ ...s.cell, ...(isCur ? s.cellCur : {}) }} onClick={() => { setI(ALL_REFS.indexOf(r)); setShowMap(false); }}>
                        {k + 1}
                        {!read.has(r) && <span style={s.dot} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}

const s: Record<string, CSSProperties> = {
  page: { maxWidth: 640, margin: "0 auto", padding: 12, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100dvh", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 10 },
  finder: { display: "flex", gap: 6, flexWrap: "wrap" },
  sel: { padding: "8px 10px", fontSize: 15, borderRadius: 10, border: "1px solid #E6D7C3", background: "#FFFDF8", color: "#3D2B1F" },
  go: { padding: "8px 12px", fontSize: 14, borderRadius: 10, border: "none", background: "#2F6F73", color: "#FFF8EE", fontWeight: 700 },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  small: { color: "#2F6F73", fontWeight: 600, fontSize: 13, textDecoration: "none" },
  mapBtn: { border: "1px solid #2F6F73", background: "#FFFDF8", color: "#2F6F73", borderRadius: 999, padding: "6px 12px", fontWeight: 600, fontSize: 13, cursor: "pointer" },
  chapter: { textAlign: "center", fontWeight: 700, color: "#8A4B2A", fontFamily: "Georgia, serif" },
  progress: { height: 6, background: "#F0DCB8", borderRadius: 99, overflow: "hidden" },
  bar: { height: "100%", background: "#2F6F73" },
  count: { textAlign: "center", fontSize: 12, color: "#7A5C45" },
  card: { background: "linear-gradient(160deg,#0F4C4A,#06302F)", color: "#fff", borderRadius: 20, padding: "26px 22px", minHeight: 340, boxShadow: "0 6px 20px rgba(0,0,0,0.15)", touchAction: "none", userSelect: "none" },
  ref: { color: "#E8C98A", fontWeight: 700, fontSize: 20, fontFamily: "Georgia, serif", textAlign: "center", marginBottom: 16 },
  h2: { margin: "16px 0 4px", fontSize: 12, letterSpacing: 1, color: "#E8C98A", textTransform: "uppercase" },
  big: { margin: 0, fontSize: 20, lineHeight: 1.55, fontFamily: "Georgia, serif" },
  p: { margin: 0, fontSize: 15.5, lineHeight: 1.6, color: "#E6F1EF" },
  nav: { display: "flex", gap: 8 },
  btn: { flex: 1, padding: "12px 10px", fontSize: 18, borderRadius: 12, border: "none", background: "#2F6F73", color: "#FFF8EE", fontWeight: 700, cursor: "pointer" },
  btnAlt: { flex: 1, padding: "12px 6px", fontSize: 13, borderRadius: 12, border: "1px solid #2F6F73", background: "#FFFDF8", color: "#2F6F73", fontWeight: 700, cursor: "pointer" },
  hint: { textAlign: "center", fontSize: 12, color: "#7A5C45", margin: 0 },
  overlay: { position: "fixed", inset: 0, background: "rgba(61,43,31,0.45)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 },
  mapBox: { background: "#FFFDF8", borderRadius: 16, padding: 16, width: "100%", maxWidth: 560, maxHeight: "85vh", overflowY: "auto" },
  close: { background: "none", border: "none", fontSize: 26, cursor: "pointer", color: "#7A5C45" },
  mapCh: { fontSize: 12, fontWeight: 700, color: "#2F6F73", margin: "6px 0" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(34px, 1fr))", gap: 4 },
  cell: { position: "relative", height: 32, border: "1px solid #F0DCB8", borderRadius: 8, background: "#FFF9EE", fontSize: 12, color: "#3D2B1F", cursor: "pointer" },
  cellCur: { background: "#2F6F73", color: "#FFF8EE", borderColor: "#2F6F73" },
  dot: { position: "absolute", top: 3, right: 3, width: 6, height: 6, borderRadius: 99, background: "#22A559" },
};
