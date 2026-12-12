"use client";
// Renders public/legal.md as a formatted page. Edit that file to change the wording.
import { useEffect, useState, type ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import { info } from "@/lib/infoStyles";
import { getLangClient, type Lang } from "@/lib/i18n";

function render(md: string): ReactNode[] {
  const lines = md.split(/\r?\n/);
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`u${out.length}`} style={info.ul}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>);
    list = [];
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const next = (lines[i + 1] ?? "").trim();
    if (i === 0 || /^=+$/.test(line)) { flush(); return; }
    if (!line) { flush(); return; }
    if (line.startsWith("- ")) { list.push(line.slice(2)); return; }
    flush();
    if (/^\d+\.\s+[A-Z][A-Z &,'()-]+$/.test(line)) { out.push(<h2 key={i} style={info.h2}>{line.replace(/^\d+\.\s+/, "").toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())}</h2>); return; }
    if (/^(Last updated|Draft for review)/i.test(line)) { out.push(<p key={i} style={info.note}>{line}</p>); return; }
    const looksLikeHeading = line.length < 60 && !/[.:;,]$/.test(line) && next !== "" && !next.startsWith("=");
    if (looksLikeHeading) { out.push(<h3 key={i} style={info.h3}>{line}</h3>); return; }
    out.push(<p key={i} style={info.p}>{line}</p>);
  });
  flush();
  return out;
}

export default function Legal() {
  const [md, setMd] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    setLang(getLangClient());
    fetch("/legal.md").then((r) => r.text()).then(setMd).catch(() => setMd(""));
  }, []);
  return (
    <main style={info.page}>
      <SiteHeader active="legal" lang={lang} />
      <section style={info.card}>
        <h1 style={info.h1}>Privacy Policy, Terms &amp; Refund Policy</h1>
        {lang === "hi" && <p style={info.note}>हिंदी अनुवाद जल्द आएगा। तब तक अंग्रेज़ी संस्करण मान्य है।</p>}
        {md === null ? <p>Loading…</p> : md ? render(md) : <p>Could not load. Please email unautomation.ops@gmail.com.</p>}
      </section>
    </main>
  );
}
