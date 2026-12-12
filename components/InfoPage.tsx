"use client";
// Shared layout for About / Support / Contact. Static pages + client language = instant tab switching.
import { useEffect, useState, type ReactNode } from "react";
import SiteHeader, { type Tab } from "@/components/SiteHeader";
import { getLangClient, type Lang } from "@/lib/i18n";
import { info } from "@/lib/infoStyles";

export { info };
export const SUPPORT_EMAIL = "unautomation.ops@gmail.com";

export default function InfoPage({ active, title, en, hi }: { active: Tab; title: [string, string]; en: ReactNode; hi: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => setLang(getLangClient()), []);
  return (
    <main style={info.page}>
      <SiteHeader active={active} lang={lang} />
      <section style={info.card}>
        <h1 style={info.h1}>{lang === "hi" ? title[1] : title[0]}</h1>
        {lang === "hi" ? hi : en}
      </section>
    </main>
  );
}
