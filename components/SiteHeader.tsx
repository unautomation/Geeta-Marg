// One header for every page: the full Geeta Marg logo plus tabs to switch between pages.
import type { CSSProperties } from "react";
import { DICT, type Lang } from "@/lib/i18n";

export type Tab = "home" | "learn" | "plan" | "about" | "support" | "contact" | "legal" | "settings";

const TABS: { id: Tab; href: string }[] = [
  { id: "home", href: "/" },
  { id: "learn", href: "/learn" },
  { id: "plan", href: "/plan" },
  { id: "about", href: "/about" },
  { id: "support", href: "/support" },
  { id: "contact", href: "/contact" },
  { id: "legal", href: "/legal" },
  { id: "settings", href: "/settings" },
];

export default function SiteHeader({ active, compact = false, lang = "en" }: { active?: Tab; compact?: boolean; lang?: Lang }) {
  const t = DICT[lang];
  return (
    <header style={s.header}>
      <a href="/" style={{ display: "block", ...s.logoBox, maxWidth: compact ? 180 : 260 }} aria-label="Geeta Marg home">
        <img src="/geeta-marg-logo.svg" alt="Geeta Marg AI" style={{ display: "block", width: "100%", height: "auto" }} />
      </a>
      {!compact && <p style={s.sub}>{t.tagline}</p>}
      <nav style={s.nav} aria-label="Site">
        {TABS.map((tab) => (
          <a key={tab.id} href={tab.href} style={{ ...s.tab, ...(tab.id === active ? s.tabActive : {}) }} aria-current={tab.id === active ? "page" : undefined}>
            {t[tab.id]}
          </a>
        ))}
      </nav>
    </header>
  );
}

const s: Record<string, CSSProperties> = {
  header: { textAlign: "center", padding: "14px 12px 10px", background: "#2F6F73", color: "#FFF8EE", borderRadius: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 },
  logoBox: { background: "#FFF8EE", borderRadius: 14, padding: "8px 14px", width: "100%", boxSizing: "border-box" },
  sub: { margin: 0, color: "#CFE6E4", fontSize: 13 },
  nav: { display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", fontFamily: "system-ui, Segoe UI, Roboto, sans-serif" },
  tab: { color: "#FFF8EE", textDecoration: "none", fontSize: 13, padding: "6px 12px", borderRadius: 999, background: "rgba(255,248,238,0.12)", fontWeight: 600 },
  tabActive: { background: "#FFF8EE", color: "#2F6F73" },
};
