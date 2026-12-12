"use client";
// Tools under each guide reply: Listen (built-in voices, free) and Share (a branded image card
// for WhatsApp/Instagram, plus a plain-text fallback).
import { useEffect, useState } from "react";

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

export default function ReplyTools({ text, guideName, chatId }: { text: string; guideName: string; chatId?: string | null }) {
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
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function listen() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(stripMarkdown(text));
    u.lang = isDevanagari(text) ? "hi-IN" : "en-IN";
    const voice = synth.getVoices().find((v) => v.lang === u.lang) ?? synth.getVoices().find((v) => v.lang.startsWith(u.lang.slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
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

  return (
    <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
      {canSpeak && (
        <button type="button" style={btn} onClick={listen}>
          {speaking ? "■ Stop" : "🔊 Listen"}
        </button>
      )}
      <button type="button" style={btn} onClick={share}>
        ↗ Share
      </button>
      <button type="button" style={{ ...btn, opacity: rated === 1 ? 1 : 0.7 }} onClick={() => rate(1)} aria-label="Good reply" disabled={rated !== 0}>👍</button>
      <button type="button" style={{ ...btn, opacity: rated === -1 ? 1 : 0.7 }} onClick={() => rate(-1)} aria-label="Bad reply" disabled={rated !== 0}>👎</button>
      <button type="button" style={{ ...btn, color: "#9B3D2A" }} onClick={report} disabled={reported} aria-label="Report this reply">{reported ? "Reported" : "⚑ Report"}</button>
    </div>
  );
}
