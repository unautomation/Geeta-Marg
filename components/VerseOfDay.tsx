"use client";
// Verse of the day: one verse for everyone, shared as a branded story image (1080x1920)
// straight to WhatsApp Status, Instagram or Facebook Stories through the phone's share sheet.
import { useEffect, useState } from "react";
import type { VerseCard } from "@/lib/verse_lookup";
import { VERSE_HI } from "@/lib/verse_hi";
import { DICT, type Lang } from "@/lib/i18n";
import { useShlokas } from "@/lib/useShlokas";

const SITE = "geetamarg.com";
type Vod = VerseCard & { date: string };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

async function makeStory(v: Vod, lang: Lang, dev?: [string, string]): Promise<Blob | null> {
  const t = DICT[lang];
  const main = lang === "hi" ? VERSE_HI[v.ref] ?? v.layman : v.layman;
  const hiFont = lang === "hi" ? '"Noto Sans Devanagari", "Mangal", ' : "";
  const W = 1080, H = 1920, PAD = 100;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0F4C4A"); g.addColorStop(1, "#06302F");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#C9A46A"; ctx.lineWidth = 5; ctx.strokeRect(50, 50, W - 100, H - 100);

  const logo = await loadImg("/icon-512.png");
  if (logo) {
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 250, 85, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(logo, W / 2 - 85, 165, 170, 170); ctx.restore();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#E8C98A"; ctx.font = "600 56px Georgia, serif";
  ctx.fillText(lang === "hi" ? "गीता मार्ग" : "Geeta Marg", W / 2, 410);
  ctx.fillStyle = "#CFE3DF"; ctx.font = "34px system-ui, sans-serif";
  const d = new Date(v.date + "T00:00:00");
  ctx.fillText(`${t.storyVod} · ${d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long" })}`, W / 2, 465);

  ctx.fillStyle = "#E8C98A"; ctx.font = "600 64px Georgia, serif";
  if (dev) {
    ctx.fillStyle = "#F6E7C8"; ctx.font = '38px "Noto Serif Devanagari", "Noto Sans Devanagari", serif';
    let dy = 560;
    for (const half of dev) for (const l of wrap(ctx, half, W - PAD * 2)) { ctx.fillText(l, W / 2, dy); dy += 52; }
  }
  ctx.fillStyle = "#E8C98A"; ctx.font = "600 64px Georgia, serif";
  ctx.fillText(`${t.gita} ${v.ref}`, W / 2, 790);
  ctx.strokeStyle = "rgba(232,201,138,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 120, 840); ctx.lineTo(W / 2 + 120, 840); ctx.stroke();

  ctx.fillStyle = "#FFFFFF"; ctx.font = `52px ${hiFont}Georgia, serif`;
  let y = 950;
  for (const l of wrap(ctx, main, W - PAD * 2 - 40).slice(0, 7)) { ctx.fillText(l, W / 2, y); y += 82; }
  y += 30;
  ctx.beginPath(); ctx.moveTo(W / 2 - 120, y); ctx.lineTo(W / 2 + 120, y); ctx.stroke();

  if (v.practicalStep && lang === "en") {
    y += 90;
    ctx.fillStyle = "#E8C98A"; ctx.font = "600 38px system-ui, sans-serif";
    ctx.fillText(t.storyTry, W / 2, y); y += 64;
    ctx.fillStyle = "#CFE3DF"; ctx.font = "40px system-ui, sans-serif";
    for (const l of wrap(ctx, v.practicalStep, W - PAD * 2).slice(0, 5)) { ctx.fillText(l, W / 2, y); y += 58; }
  }

  ctx.fillStyle = "#E8C98A"; ctx.font = "600 38px system-ui, sans-serif";
  ctx.fillText(t.storyAsk, W / 2, H - 200);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "36px system-ui, sans-serif";
  ctx.fillText(lang === "hi" ? "गीता मार्ग · Geeta-Marg" : "Geeta-Marg", W / 2, H - 145);
  return new Promise((r) => c.toBlob((b) => r(b), "image/png"));
}

export default function VerseOfDay({ onOpen, lang = "en" }: { onOpen?: (v: VerseCard) => void; lang?: Lang }) {
  const t = DICT[lang];
  const shlokas = useShlokas();
  const [v, setV] = useState<Vod | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    fetch("/api/verse-of-day").then((r) => (r.ok ? r.json() : null)).then(setV).catch(() => {});
  }, []);

  // Build the story image in advance: phones only open the share menu if share()
  // runs straight from the tap, with no waiting in between.
  useEffect(() => {
    if (!v?.layman) return;
    setFile(null);
    if (!shlokas) return;
    makeStory(v, lang, shlokas[v.ref]?.dev).then((b) => b && setFile(new File([b], `geeta-marg-verse-${v.date}.png`, { type: "image/png" })));
  }, [v, lang, shlokas]);

  function share() {
    if (!v) return;
    setNote(null);
    if (!file) { setBusy(true); setNote("Preparing the image, tap again in a second."); setTimeout(() => setBusy(false), 800); return; }
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      nav.share({ files: [file], title: "Verse of the day", text: `Gita ${v.ref} · https://${SITE}` }).catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError") setNote("Your phone blocked sharing here. Open Geeta Marg in Chrome or Safari (not inside WhatsApp/Instagram) and try again.");
      });
      return;
    }
    setNote(/Android|iPhone|iPad/i.test(navigator.userAgent)
      ? "Sharing images isn't supported inside this browser. Open Geeta Marg in Chrome (Android) or Safari (iPhone), or install the app."
      : "Story sharing works on phones. Open Geeta Marg on your phone to post to WhatsApp Status, Instagram or Facebook.");
  }

  if (!v || !v.layman) return null;
  return (
    <div style={{ background: "linear-gradient(135deg,#0F4C4A,#06302F)", color: "#fff", borderRadius: 16, padding: "16px 18px", margin: 0 }}>
      <div style={{ fontSize: 12, letterSpacing: 1, color: "#E8C98A", fontWeight: 700 }}>{t.vod} · {lang === "hi" ? "गीता" : "GITA"} {v.ref}</div>
      {shlokas?.[v.ref] && (
        <div style={{ color: "#F6E7C8", fontSize: 17.5, lineHeight: 1.65, marginTop: 10, fontFamily: '"Tiro Devanagari Hindi", "Noto Serif Devanagari", serif' }}>
          {shlokas[v.ref].dev.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      )}
      <button type="button" onClick={() => onOpen?.(v)} style={{ background: "none", border: "none", color: "#fff", textAlign: "left", padding: 0, margin: "12px 0 14px", fontSize: 17, lineHeight: 1.5, fontFamily: '"Marcellus", "Tiro Devanagari Hindi", Georgia, serif', cursor: "pointer" }}>
        {lang === "hi" ? VERSE_HI[v.ref] ?? v.layman : v.layman}
      </button>
      <button type="button" onClick={share} disabled={busy} style={{ background: "#E8C98A", color: "#06302F", border: "none", borderRadius: 999, padding: "7px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
        {busy || !file ? t.preparing : t.shareStory}
      </button>
      {note && <div style={{ fontSize: 12, marginTop: 8, color: "#CFE3DF" }}>{note}</div>}
    </div>
  );
}
