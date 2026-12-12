"use client";
// One header for every page: the Geeta Marg logo and a single, tidy row of tabs.
// Tabs use client-side navigation with prefetching, so switching pages is instant.
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { DICT, type Lang } from "@/lib/i18n";

export type Tab = "home" | "learn" | "plan" | "about" | "support" | "contact" | "legal" | "settings";

const TABS: { id: Tab; href: string; icon: string }[] = [
  { id: "home", href: "/", icon: "🏠" },
  { id: "learn", href: "/learn", icon: "📚" },
  { id: "plan", href: "/plan", icon: "⭐" },
  { id: "about", href: "/about", icon: "🪷" },
  { id: "support", href: "/support", icon: "🛟" },
  { id: "contact", href: "/contact", icon: "✉️" },
  { id: "legal", href: "/legal", icon: "🔒" },
  { id: "settings", href: "/settings", icon: "⚙️" },
];

export default function SiteHeader({ active, compact = false, lang = "en" }: { active?: Tab; compact?: boolean; lang?: Lang }) {
  const t = DICT[lang];
  const activeRef = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => { activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" }); }, [active]);
  return (
    <header style={s.header}>
      <Link href="/" style={{ ...s.logoBox, maxWidth: compact ? 170 : 220 }} aria-label="Geeta Marg home">
        <img src="/geeta-marg-logo.svg" alt="Geeta Marg AI" style={{ display: "block", width: "100%", height: "auto" }} />
      </Link>
      {!compact && <p style={s.sub}>{t.tagline}</p>}
      <nav style={s.nav} aria-label="Site">
        {TABS.map((tab) => {
          const on = tab.id === active;
          return (
            <Link key={tab.id} href={tab.href} prefetch ref={on ? activeRef : undefined} style={{ ...s.tab, ...(on ? s.tabActive : {}) }} aria-current={on ? "page" : undefined}>
              <span aria-hidden>{tab.icon}</span> {t[tab.id]}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

const s: Record<string, CSSProperties> = {
  header: { background: "#2F6F73", color: "#FFF8EE", borderRadius: 14, padding: "10px 10px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 },
  logoBox: { display: "block", width: "100%", background: "#FFF8EE", borderRadius: 12, padding: "6px 12px", boxSizing: "border-box" },
  sub: { margin: 0, color: "#CFE6E4", fontSize: 12.5 },
  nav: { display: "flex", gap: 6, width: "100%", overflowX: "auto", flexWrap: "nowrap", scrollbarWidth: "none", padding: "2px 2px 4px", justifyContent: "flex-start", fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", WebkitOverflowScrolling: "touch" },
  tab: { flex: "0 0 auto", whiteSpace: "nowrap", color: "#FFF8EE", textDecoration: "none", fontSize: 13, padding: "7px 12px", borderRadius: 999, background: "rgba(255,248,238,0.12)", fontWeight: 600, border: "1px solid rgba(255,248,238,0.18)" },
  tabActive: { background: "#FFF8EE", color: "#2F6F73", borderColor: "#FFF8EE" },
};
