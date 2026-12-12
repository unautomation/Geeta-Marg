"use client";
// Shows one verse in Devanagari, with the roman transliteration below (tap to hide/show).
import { useState } from "react";
import type { Shloka } from "@/lib/useShlokas";

export default function ShlokaBlock({ s, dark = true }: { s?: Shloka; dark?: boolean }) {
  const [roman, setRoman] = useState(true);
  if (!s) return null;
  const gold = dark ? "#E8C98A" : "#8A4B2A";
  const text = dark ? "#FFFFFF" : "#3D2B1F";
  const soft = dark ? "#CFE3DF" : "#7A5C45";
  return (
    <div style={{ textAlign: "center", margin: "4px 0 10px" }} onClick={() => setRoman((r) => !r)}>
      {s.sp && <div style={{ color: gold, fontSize: 14, marginBottom: 4 }}>{s.sp}</div>}
      {s.dev.map((l, i) => (
        <div key={i} style={{ color: text, fontSize: 19, lineHeight: 1.7, fontFamily: '"Noto Serif Devanagari", "Noto Sans Devanagari", serif' }}>{l}</div>
      ))}
      {roman && (
        <div style={{ marginTop: 6 }}>
          {s.iast.map((l, i) => (
            <div key={i} style={{ color: soft, fontSize: 13.5, fontStyle: "italic", lineHeight: 1.5 }}>{l}</div>
          ))}
        </div>
      )}
    </div>
  );
}
