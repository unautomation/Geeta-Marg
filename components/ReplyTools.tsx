"use client";
// Tools under each guide reply: Listen (built-in voices, free) and Share (a branded image card
// for WhatsApp/Instagram, plus a plain-text fallback).
import { useEffect, useRef, useState } from "react";

const SITE = "geeta-marg.vercel.app";

function isDevanagari(s: string) {
  return /[ऀ-ॿ]/.test(s);
}

function stripMarkdown(s: string) {
  return s.replace(/\*\*|__|\*|#+\s/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

// Draws a 1080x1350 card: title, the reply text (trimmed to fit), and the site name.
function makeCard(text: string, guideName: string): Blob | null {
  const W = 1080, H = 1350, PAD = 90;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#FFF6E8");
  g.addColorStop(1, "#F3E2C7");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#C9A46A";
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  ctx.fillStyle = "#8A4B2A";
  ctx.font = "600 44px Georgia, serif";
  ctx.fillText("Geeta Marg", PAD, 160);
  ctx.fillStyle = "#7A5C45";
  ctx.font = "28px system-ui, sans-serif";
  ctx.fillText(`Guidance from ${guideName}`, PAD, 210);

  // Wrap text
  const body = stripMarkdown(text);
  ctx.fillStyle = "#3D2B1F";
  const size = body.length > 700 ? 34 : body.length > 400 ? 38 : 44;
  ctx.font = `${size}px Georgia, "Noto Serif Devanagari", serif`;
  const lineH = size * 1.45;
  const maxW = W - PAD * 2;
  const maxLines = Math.floor((H - 330 - 200) / lineH);
  const lines: string[] = [];
  for (const para of body.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    lines.push("");
  }
  let shown = lines.slice(0, maxLines);
  if (lines.filter(Boolean).length > shown.filter(Boolean).length) {
    shown = shown.slice(0, -1).concat("…");
  }
  shown.forEach((l, i) => ctx.fillText(l, PAD, 330 + i * lineH));

  ctx.fillStyle = "#8A4B2A";
  ctx.font = "600 32px system-ui, sans-serif";
  ctx.fillText("Ask your own question free on Geeta-Marg", PAD, H - 110);

  // Synchronous on purpose: the share menu only opens if share() follows the tap immediately.
  const data = atob(canvas.toDataURL("image/png").split(",")[1]);
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

export default function ReplyTools({ text, guideName, chatId, lang }: { text: string; guideName: string; chatId?: string | null; lang?: string }) {
  const [rated, setRated] = useState<0 | 1 | -1>(0);
  const [reported, setReported] = useState(false);
  async function rate(r: 1 | -1, comment?: string) {
    setRated(r);
    await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chatId, reply: text, rating: r, comment }) }).catch(() => {});
  }
  async function report() {
    const why = window.prompt("What is wrong with this reply? (offensive, harmful, wrong about the Gita, other)");
    if (why === null) return;
    setReported(true);
    await rate(-1, `REPORT: ${why}`);
  }
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);

  useEffect(() => {
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window);
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.getVoices(); // loads the voice list early
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const [preparing, setPreparing] = useState(false);
  const [script, setScript] = useState<{ script: string; lang: string } | null>(null);
  const stopRef = useRef(false);

  // Prefer the most natural voice the phone has for that language (Google / neural voices sound far less robotic).
  function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
    const all = window.speechSynthesis.getVoices();
    const same = all.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
    const near = same.length ? same : all.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    return near.find((v) => /natural|neural|online|google/i.test(v.name)) ?? near[0];
  }

  // Speak sentence by sentence: short natural pauses between sentences instead of one flat monotone block.
  function speakScript(s: { script: string; lang: string }) {
    const synth = window.speechSynthesis;
    const parts = s.script.match(/[^.!?।]+[.!?।]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [s.script];
    const voice = pickVoice(s.lang);
    stopRef.current = false;
    synth.cancel();
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = s.lang;
      if (voice) u.voice = voice;
      u.rate = s.lang === "hi-IN" ? 0.92 : 0.96;
      u.pitch = 1;
      if (i === parts.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      synth.speak(u);
    });
    setSpeaking(true);
  }

  async function listen() {
    const synth = window.speechSynthesis;
    if (speaking || preparing) {
      stopRef.current = true;
      synth.cancel();
      setSpeaking(false);
      setPreparing(false);
      return;
    }
    // Unlock speech inside the tap itself; mobile browsers block speech that starts later without a tap.
    synth.speak(new SpeechSynthesisUtterance(""));
    if (script) return speakScript(script);
    setPreparing(true);
    let s: { script: string; lang: string } | null = null;
    try {
      const res = await fetch("/api/voice-script", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      if (res.ok) s = await res.json();
    } catch {}
    setPreparing(false);
    if (stopRef.current) return;
    // Fallback: read the reply as it is.
    if (!s?.script) s = { script: stripMarkdown(text), lang: isDevanagari(text) ? "hi-IN" : "en-IN" };
    setScript(s);
    speakScript(s);
  }

  function share() {
    const blob = makeCard(text, guideName);
    const caption = `${stripMarkdown(text).slice(0, 280)}…\n\nAsk your own question free: https://${SITE}`;
    if (blob) {
      const file = new File([blob], "geeta-marg.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        navigator.share({ files: [file], text: caption }).catch(() => {});
        return;
      }
      // Desktop fallback: download the card and open WhatsApp with the text.
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "geeta-marg.png";
      a.click();
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, "_blank");
  }

  const btn = {
    border: "1px solid #E6D7C3", background: "#FFFDF8", color: "#8A4B2A", borderRadius: 999,
    padding: "4px 12px", fontSize: 13, cursor: "pointer",
  } as const;

  const hi = lang === "hi" || isDevanagari(text);
  const L = hi
    ? { ask: "क्या यह जवाब मददगार था?", yes: "हाँ", no: "नहीं", thanks: "धन्यवाद! आपकी राय से गाइड बेहतर होता है।", report: "रिपोर्ट", reported: "रिपोर्ट हो गया" }
    : { ask: "Was this reply helpful?", yes: "Yes", no: "No", thanks: "Thank you! Your feedback helps the guide improve.", report: "Report", reported: "Reported" };
  // Big, labelled, high-contrast buttons so people actually notice and tap them (min 40px tap target).
  const rateBtn = (on: boolean) => ({
    border: `1.5px solid ${on ? "#8A4B2A" : "#C9A46A"}`, background: on ? "#8A4B2A" : "#FFF6E8",
    color: on ? "#fff" : "#6B3A20", borderRadius: 999, padding: "8px 16px", minHeight: 40,
    fontSize: 15, fontWeight: 600, cursor: rated ? "default" : "pointer",
  }) as const;

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {canSpeak && (
          <button type="button" style={btn} onClick={listen}>
            {preparing ? "… " + (hi ? "तैयार हो रहा है" : "Preparing") : speaking ? "■ Stop" : "🔊 Listen"}
          </button>
        )}
        <button type="button" style={btn} onClick={share}>
          ↗ Share
        </button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 10, paddingTop: 10, borderTop: "1px dashed #E6D7C3" }}>
        {rated === 0 ? (
          <>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#6B3A20" }}>{L.ask}</span>
            <button type="button" style={rateBtn(false)} onClick={() => rate(1)} aria-label="Good reply">👍 {L.yes}</button>
            <button type="button" style={rateBtn(false)} onClick={() => rate(-1)} aria-label="Bad reply">👎 {L.no}</button>
          </>
        ) : (
          <>
            <button type="button" style={rateBtn(true)} disabled aria-label={rated === 1 ? "Rated good" : "Rated bad"}>{rated === 1 ? `👍 ${L.yes}` : `👎 ${L.no}`}</button>
            <span style={{ fontSize: 14, color: "#6B3A20" }}>{L.thanks}</span>
          </>
        )}
        <button type="button" style={{ ...btn, color: "#9B3D2A", marginLeft: "auto" }} onClick={report} disabled={reported} aria-label="Report this reply">{reported ? L.reported : `⚑ ${L.report}`}</button>
      </div>
    </div>
  );
}
