"use client";
// Owner-only tool: re-encrypt everything with the current key. Works only while ROTATE_TOKEN is set in Vercel.
import { useState } from "react";

export default function Rotate() {
  const [token, setToken] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true); setLog([]);
    for (let round = 1; round <= 50; round++) {
      const r = await fetch("/api/admin/rotate", { method: "POST", headers: { "x-rotate-token": token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setLog((l) => [...l, `Stopped: ${j.error ?? r.status}`]); break; }
      const line = Object.entries(j.report as Record<string, { updated: number; failed: number }>).map(([k, v]) => `${k}: ${v.updated} updated${v.failed ? `, ${v.failed} failed` : ""}`).join(" · ");
      setLog((l) => [...l, `Round ${round} (key ${j.keyId}): ${line}`]);
      if (j.done) { setLog((l) => [...l, "✅ Done. Everything is encrypted with the current key."]); break; }
      if (Object.values(j.report as Record<string, { updated: number }>).every((v) => v.updated === 0)) { setLog((l) => [...l, "⚠️ Some rows could not be read with any known key. Keep the old key in MESSAGE_ENC_KEYS_OLD and tell Claude."]); break; }
    }
    setBusy(false); setToken("");
  }
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: 20, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 20 }}>Re-encrypt stored data</h1>
      <p style={{ fontSize: 14 }}>Owner tool. Paste the ROTATE_TOKEN from Vercel and press Start.</p>
      <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ROTATE_TOKEN" style={{ width: "100%", padding: 10, fontSize: 16, boxSizing: "border-box" }} />
      <button disabled={busy || token.length < 24} onClick={run} style={{ marginTop: 10, padding: "10px 16px", fontSize: 16 }}>{busy ? "Working…" : "Start"}</button>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, marginTop: 14 }}>{log.join("\n")}</pre>
    </main>
  );
}
