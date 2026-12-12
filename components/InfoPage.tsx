import type { ReactNode } from "react";
import { info } from "@/lib/infoStyles";
import { cookies } from "next/headers";
import SiteHeader, { type Tab } from "@/components/SiteHeader";
import type { Lang } from "@/lib/i18n";

export function serverLang(): Lang {
  return cookies().get("gm_lang")?.value === "hi" ? "hi" : "en";
}

export const SUPPORT_EMAIL = "unautomation.ops@gmail.com";

export default function InfoPage({ active, title, children, lang = "en" }: { active: Tab; title: string; children: ReactNode; lang?: Lang }) {
  return (
    <main style={info.page}>
      <SiteHeader active={active} lang={lang} />
      <section style={info.card}>
        <h1 style={info.h1}>{title}</h1>
        {children}
      </section>
    </main>
  );
}

export { info };
