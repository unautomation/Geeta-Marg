import type { CSSProperties, ReactNode } from "react";
import SiteHeader, { type Tab } from "@/components/SiteHeader";

export const SUPPORT_EMAIL = "unautomation.ops@gmail.com";

export default function InfoPage({ active, title, children }: { active: Tab; title: string; children: ReactNode }) {
  return (
    <main style={info.page}>
      <SiteHeader active={active} />
      <section style={info.card}>
        <h1 style={info.h1}>{title}</h1>
        {children}
      </section>
    </main>
  );
}

export const info: Record<string, CSSProperties> = {
  page: { maxWidth: 820, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14, lineHeight: 1.7, fontSize: 15.5 },
  card: { background: "#FFFDF8", borderRadius: 14, padding: "18px 22px", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  h1: { margin: "0 0 10px", fontSize: 24, color: "#8A4B2A", fontFamily: "Georgia, serif" },
  h2: { margin: "22px 0 6px", fontSize: 19, color: "#2F6F73", fontFamily: "Georgia, serif", borderTop: "1px solid #F0DCB8", paddingTop: 16 },
  h3: { margin: "14px 0 4px", fontSize: 16, color: "#8A4B2A" },
  p: { margin: "4px 0" },
  ul: { paddingLeft: 22, margin: "4px 0" },
  note: { fontSize: 13, color: "#7A5C45" },
  link: { color: "#2F6F73", fontWeight: 600 },
};
