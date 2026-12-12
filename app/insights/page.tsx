"use client";
// "Make our talks more accurate": optional, opt-in. Birth details (encrypted) + a 20-question personality test.
import { useEffect, useState, type CSSProperties } from "react";
import SiteHeader from "@/components/SiteHeader";
import { getLangClient, type Lang } from "@/lib/i18n";
import { ITEMS } from "@/lib/big5";
import { RASHI_HI, SIGNS_EN, NAKSHATRAS, NAKSHATRAS_HI } from "@/lib/astro";

type Ins = { sun_sign: string | null; moon_sign: string | null; nakshatra: string | null; nakshatra_pada: number | null; birth_time_known: boolean | null; psychic_number: number | null; destiny_number: number | null; name_number: number | null; big5: Record<string, number> | null; big5_code: string | null } | null;

const TRAITS: [string, string, string][] = [["E", "Social energy", "सामाजिक ऊर्जा"], ["A", "Warmth", "स्नेह"], ["C", "Organisation", "व्यवस्था"], ["N", "Sensitivity to stress", "तनाव-संवेदनशीलता"], ["O", "Openness to ideas", "नए विचारों के प्रति खुलापन"]];
const SCALE_EN = ["Disagree strongly", "Disagree", "Neutral", "Agree", "Agree strongly"];
const SCALE_HI = ["बिल्कुल असहमत", "असहमत", "न सहमत न असहमत", "सहमत", "पूरी तरह सहमत"];

export default function Insights() {
  const [lang, setLang] = useState<Lang>("en");
  const [ins, setIns] = useState<Ins>(null);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<"intro" | "birth" | "quiz" | "done">("intro");
  const [f, setF] = useState({ name: "", dob: "", time: "", noTime: false, place: "", offset: "330", consent: false });
  const [ans, setAns] = useState<number[]>(Array(ITEMS.length).fill(0));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);

  async function load() {
    const r = await fetch("/api/insights", { cache: "no-store" });
    if (r.status === 401) { setLoaded(true); setErr("signin"); return; }
    const j = await r.json();
    setIns(j.insights); setLoaded(true);
    if (j.insights) setStep("done");
  }
  useEffect(() => { setLang(getLangClient()); load(); }, []);

  async function saveBirth() {
    setErr(null);
    if (!f.consent) return setErr(L("Please tick the consent box.", "कृपया सहमति वाला बॉक्स चुनें।"));
    if (!f.name.trim() || !f.dob || (!f.noTime && !f.time)) return setErr(L("Please fill name, date and time of birth (or tick 'I don't know').", "कृपया नाम, जन्म तिथि और समय भरें (या 'मुझे नहीं पता' चुनें)।"));
    setBusy(true);
    const r = await fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "birth", name: f.name, dob: f.dob, time: f.noTime ? null : f.time, place: f.place, utcOffsetMin: Number(f.offset), consent: true }) });
    setBusy(false);
    if (!r.ok) return setErr(L("Could not save. Please try again.", "सेव नहीं हो सका। फिर से कोशिश करें।"));
    setStep("quiz");
  }
  async function saveQuiz() {
    setErr(null);
    if (ans.some((a) => !a)) return setErr(L("Please answer all 20 questions.", "कृपया सभी 20 प्रश्नों के उत्तर दें।"));
    setBusy(true);
    const r = await fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "big5", answers: ans }) });
    setBusy(false);
    if (!r.ok) return setErr(L("Could not save. Please try again.", "सेव नहीं हो सका। फिर से कोशिश करें।"));
    await load(); setStep("done");
  }
  async function remove() {
    if (!window.confirm(L("Delete your birth details and test results?", "अपना जन्म विवरण और टेस्ट परिणाम हटाएँ?"))) return;
    await fetch("/api/insights", { method: "DELETE" });
    setIns(null); setStep("intro");
  }

  const answered = ans.filter(Boolean).length;
  return (
    <main style={s.page}>
      <SiteHeader lang={lang} compact />
      <section style={s.card}>
        <h1 style={s.h1}>✨ {L("Make our talks more accurate", "हमारी बातचीत को और सटीक बनाएँ")}</h1>
        {!loaded ? <p>…</p> : err === "signin" ? (
          <p>{L("Please sign in first.", "पहले साइन इन करें।")} <a href="/" style={s.link}>{L("Sign in", "साइन इन")}</a></p>
        ) : step === "intro" ? (
          <>
            <p style={s.p}>{L("Optional. Share a few details and take a 2-minute personality test, and your guide will adjust how it talks to you: gentler or more direct, more structured or more reflective.", "यह वैकल्पिक है। कुछ जानकारी दें और 2 मिनट का व्यक्तित्व टेस्ट लें; आपका मार्गदर्शक आपसे बात करने का ढंग बदल लेगा: अधिक कोमल या अधिक सीधा, अधिक व्यवस्थित या अधिक चिंतनशील।")}</p>
            <ul style={s.ul}>
              <li>{L("We work out your Sun sign, Moon sign (rashi), nakshatra and numerology numbers, plus a personality code.", "हम आपकी सूर्य राशि, चंद्र राशि, नक्षत्र, अंक ज्योतिष के अंक और एक व्यक्तित्व कोड निकालते हैं।")}</li>
              <li>{L("These only shape the tone of replies. Guides never make predictions.", "इनसे केवल जवाबों का लहजा तय होता है। मार्गदर्शक कभी भविष्यवाणी नहीं करते।")}</li>
              <li>{L("Your birth details are encrypted. You can delete everything here at any time.", "आपका जन्म विवरण एन्क्रिप्ट करके रखा जाता है। आप इसे कभी भी यहीं से हटा सकते हैं।")}</li>
            </ul>
            <button style={s.btn} onClick={() => setStep("birth")}>{L("Start", "शुरू करें")}</button>
          </>
        ) : step === "birth" ? (
          <>
            <h2 style={s.h2}>1/2 · {L("Birth details", "जन्म विवरण")}</h2>
            <label style={s.field}>{L("Full name", "पूरा नाम")}<input style={s.input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label style={s.field}>{L("Date of birth", "जन्म तिथि")}<input style={s.input} type="date" value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} /></label>
            <label style={s.field}>{L("Time of birth", "जन्म का समय")}<input style={s.input} type="time" disabled={f.noTime} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></label>
            <label style={s.check}><input type="checkbox" checked={f.noTime} onChange={(e) => setF({ ...f, noTime: e.target.checked })} /> {L("I don't know my birth time (results will be approximate)", "मुझे जन्म का समय नहीं पता (परिणाम अनुमानित होंगे)")}</label>
            <label style={s.field}>{L("Place of birth (city)", "जन्म स्थान (शहर)")}<input style={s.input} value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></label>
            <label style={s.field}>{L("Time zone of birth place", "जन्म स्थान का समय क्षेत्र")}
              <select style={s.input} value={f.offset} onChange={(e) => setF({ ...f, offset: e.target.value })}>
                <option value="330">India (IST, UTC+5:30)</option>
                <option value="345">Nepal (UTC+5:45)</option>
                <option value="240">UAE (UTC+4)</option>
                <option value="180">Saudi Arabia / Qatar (UTC+3)</option>
                <option value="0">UK (UTC+0)</option>
                <option value="-300">USA East (UTC−5)</option>
                <option value="-480">USA West (UTC−8)</option>
                <option value="480">Singapore (UTC+8)</option>
                <option value="600">Australia East (UTC+10)</option>
              </select>
            </label>
            <label style={s.check}><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> {L("I agree that Geeta Marg uses these details only to personalise how guides talk to me, and to improve the app. I can delete them any time.", "मैं सहमत हूँ कि गीता मार्ग इन विवरणों का उपयोग केवल मार्गदर्शकों के बात करने के ढंग को मेरे अनुसार बनाने और ऐप को बेहतर करने के लिए करेगा। मैं इन्हें कभी भी हटा सकता/सकती हूँ।")}</label>
            {err && <p style={s.err}>{err}</p>}
            <button style={s.btn} disabled={busy} onClick={saveBirth}>{busy ? "…" : L("Save and continue", "सेव करें और आगे बढ़ें")}</button>
          </>
        ) : step === "quiz" ? (
          <>
            <h2 style={s.h2}>2/2 · {L("Personality test", "व्यक्तित्व टेस्ट")} ({answered}/20)</h2>
            <p style={s.small}>{L("How well does each line describe you as you usually are?", "हर पंक्ति आपके सामान्य स्वभाव को कितना सही बताती है?")}</p>
            {ITEMS.map((it, i) => (
              <div key={i} style={s.q}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>{i + 1}. {hi ? it.hi : it.en}</div>
                <div style={s.scale}>
                  {(hi ? SCALE_HI : SCALE_EN).map((lab, k) => (
                    <button key={k} type="button" style={{ ...s.opt, ...(ans[i] === k + 1 ? s.optOn : {}) }} onClick={() => setAns(ans.map((a, j) => (j === i ? k + 1 : a)))}>{lab}</button>
                  ))}
                </div>
              </div>
            ))}
            {err && <p style={s.err}>{err}</p>}
            <button style={s.btn} disabled={busy} onClick={saveQuiz}>{busy ? "…" : L("See my profile", "मेरी प्रोफ़ाइल देखें")}</button>
          </>
        ) : (
          <>
            <p style={s.p}>{L("Your guides now adjust their tone to you.", "अब आपके मार्गदर्शक आपके अनुसार बात करेंगे।")}</p>
            {ins?.moon_sign && (
              <div style={s.grid}>
                <Box k={L("Sun sign", "सूर्य राशि")} v={ins.sun_sign ?? "-"} />
                <Box k={L("Moon sign (rashi)", "चंद्र राशि")} v={hi && ins.moon_sign ? RASHI_HI[SIGNS_EN.indexOf(ins.moon_sign)] : ins.moon_sign ?? "-"} />
                <Box k={L("Nakshatra", "नक्षत्र")} v={`${hi && ins.nakshatra ? NAKSHATRAS_HI[NAKSHATRAS.indexOf(ins.nakshatra)] : ins.nakshatra ?? "-"}${ins.nakshatra_pada ? ` · ${L("pada", "पद")} ${ins.nakshatra_pada}` : ""}`} />
                <Box k={L("Psychic number", "मूलांक")} v={String(ins.psychic_number ?? "-")} />
                <Box k={L("Destiny number", "भाग्यांक")} v={String(ins.destiny_number ?? "-")} />
                <Box k={L("Name number", "नामांक")} v={String(ins.name_number ?? "-")} />
              </div>
            )}
            {ins?.birth_time_known === false && <p style={s.small}>{L("Birth time unknown: Moon sign and nakshatra are approximate.", "जन्म समय अज्ञात: चंद्र राशि और नक्षत्र अनुमानित हैं।")}</p>}
            {ins?.big5 ? (
              <>
                <h2 style={s.h2}>{L("Personality code", "व्यक्तित्व कोड")}: {ins.big5_code}</h2>
                {TRAITS.map(([k, en, h]) => (
                  <div key={k} style={{ margin: "6px 0" }}>
                    <div style={{ fontSize: 13 }}>{hi ? h : en}</div>
                    <div style={s.track}><div style={{ ...s.fill, width: `${ins.big5?.[k] ?? 0}%` }} /></div>
                  </div>
                ))}
              </>
            ) : (
              <button style={s.btn} onClick={() => setStep("quiz")}>{L("Take the personality test", "व्यक्तित्व टेस्ट लें")}</button>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <button style={s.btn2} onClick={() => setStep("birth")}>{L("Edit birth details", "जन्म विवरण बदलें")}</button>
              <button style={s.btn2} onClick={() => { setAns(Array(ITEMS.length).fill(0)); setStep("quiz"); }}>{L("Retake test", "टेस्ट फिर से दें")}</button>
              <button style={{ ...s.btn2, color: "#9B3D2A", borderColor: "#9B3D2A" }} onClick={remove}>{L("Delete all", "सब हटाएँ")}</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function Box({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ background: "#FFF9EE", border: "1px solid #F0DCB8", borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontSize: 11.5, color: "#7A5C45" }}>{k}</div>
      <div style={{ fontWeight: 700, color: "#2F6F73" }}>{v}</div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  page: { maxWidth: 720, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100dvh", display: "flex", flexDirection: "column", gap: 12 },
  card: { background: "#FFFDF8", borderRadius: 14, padding: "16px 18px", boxShadow: "0 1px 3px rgba(120,80,40,0.10)", display: "flex", flexDirection: "column", gap: 10 },
  h1: { margin: 0, fontSize: 21, color: "#8A4B2A", fontFamily: "Georgia, serif" },
  h2: { margin: "6px 0 0", fontSize: 16, color: "#2F6F73" },
  p: { margin: 0, lineHeight: 1.6 },
  ul: { margin: 0, paddingLeft: 20, lineHeight: 1.7, fontSize: 14.5 },
  small: { margin: 0, fontSize: 12.5, color: "#7A5C45" },
  field: { display: "flex", flexDirection: "column", gap: 4, fontSize: 14 },
  input: { padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #E8D5B5", background: "#fff", color: "#3D2B1F" },
  check: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13.5, lineHeight: 1.5 },
  btn: { padding: "12px 16px", fontSize: 16, borderRadius: 12, border: "none", background: "#2F6F73", color: "#FFF8EE", fontWeight: 700, cursor: "pointer" },
  btn2: { padding: "8px 12px", fontSize: 13.5, borderRadius: 10, border: "1px solid #2F6F73", background: "#FFFDF8", color: "#2F6F73", fontWeight: 600, cursor: "pointer" },
  err: { margin: 0, color: "#9B3D2A", fontSize: 14 },
  link: { color: "#2F6F73", fontWeight: 600 },
  q: { borderTop: "1px solid #F0DCB8", paddingTop: 10 },
  scale: { display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 },
  opt: { fontSize: 11, padding: "8px 2px", borderRadius: 8, border: "1px solid #E6D7C3", background: "#FFF9EE", color: "#3D2B1F", cursor: "pointer", lineHeight: 1.2 },
  optOn: { background: "#2F6F73", color: "#FFF8EE", borderColor: "#2F6F73" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  track: { height: 8, background: "#F0DCB8", borderRadius: 99, overflow: "hidden" },
  fill: { height: "100%", background: "#2F6F73" },
};
