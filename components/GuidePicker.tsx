"use client";
// Guides grouped as Ancient thinking / Modern thinking, with a "default guide" toggle on each card.
import type { CSSProperties } from "react";
import { GUIDES, type Guide, type GuideId } from "@/lib/guides";
import GuideFace from "@/components/GuideFace";
import { DICT, type Lang } from "@/lib/i18n";

export default function GuidePicker({ lang, defaultId, onPick, onDefault }: {
  lang: Lang;
  defaultId: GuideId | null;
  onPick: (g: Guide) => void;
  onDefault: (id: GuideId | null) => void;
}) {
  const t = DICT[lang];
  const groups: { title: string; era: Guide["era"] }[] = [
    { title: t.ancient, era: "ancient" },
    { title: t.modern, era: "modern" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
      {groups.map((grp) => (
        <div key={grp.era}>
          <div style={s.group}>{grp.title}</div>
          <div style={s.grid}>
            {Object.values(GUIDES).filter((g) => g.era === grp.era).map((g) => {
              const isDef = defaultId === g.id;
              return (
                <div key={g.id} style={s.card}>
                  <button
                    type="button"
                    style={{ ...s.toggle, ...(isDef ? s.toggleOn : {}) }}
                    onClick={() => onDefault(isDef ? null : g.id)}
                    aria-pressed={isDef}
                    title={isDef ? t.isDefault : t.makeDefault}
                  >
                    {isDef ? `★ ${t.isDefault}` : `☆ ${t.makeDefault}`}
                  </button>
                  <button type="button" style={s.pick} onClick={() => onPick(g)}>
                    <GuideFace id={g.id} size={54} />
                    <strong style={{ fontSize: 17, color: "#8A4B2A" }}>{lang === "hi" ? hiName(g.id) : g.displayName}</strong>
                    <span style={{ fontSize: 14 }}>{lang === "hi" ? g.lineHi : g.line}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function hiName(id: GuideId): string {
  return ({ rishi: "ऋषि", devi: "देवी", "counsellor-male": "अर्जुन", "counsellor-female": "मीरा" } as Record<GuideId, string>)[id];
}

const s: Record<string, CSSProperties> = {
  group: { fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#0F5357", textTransform: "uppercase", margin: "0 0 6px 2px" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  card: { position: "relative", background: "#FFFDF8", border: "1px solid #F0DCB8", borderRadius: 14, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  pick: { display: "flex", flexDirection: "column", gap: 6, textAlign: "left", padding: "34px 14px 14px", border: "none", background: "none", cursor: "pointer", width: "100%", fontFamily: "inherit", color: "#3D2B1F" },
  toggle: { position: "absolute", top: 8, right: 8, fontSize: 11, border: "1px solid #E6D7C3", background: "#FFF9EE", color: "#7A5C45", borderRadius: 999, padding: "3px 8px", cursor: "pointer" },
  toggleOn: { background: "#0F5357", color: "#FFF8EE", borderColor: "#0F5357" },
};
