"use client";
// The short answer first, the rest on demand.
import { useState } from "react";

export default function ReplyBody({ text, hi }: { text: string; hi: boolean }) {
  const [open, setOpen] = useState(false);
  const parts = text.trim().split(/\n\s*\n/);
  const first = parts[0], rest = parts.slice(1).join("\n\n");
  const fold = rest.length > 220 && first.length < 420;
  if (!fold) return <>{text.trim()}</>;
  return (
    <>
      <div className="gm-short">{first}</div>
      {open && <div style={{ marginTop: 10 }}>{rest}</div>}
      <button type="button" className="gm-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? (hi ? "कम दिखाएँ" : "Show less") : hi ? "पूरा पढ़ें" : "Read more"}</button>
    </>
  );
}
