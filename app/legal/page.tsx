"use client";

import { useEffect, useState, CSSProperties } from "react";

// Shows the legal text from public/legal.md. Edit that file to change the wording.
export default function Legal() {
  const [text, setText] = useState("Loading…");

  useEffect(() => {
    fetch("/legal.md")
      .then((r) => r.text())
      .then(setText)
      .catch(() => setText("Could not load the legal pages. Please email unautomation.ops@gmail.com."));
  }, []);

  return (
    <main style={styles.page}>
      <a href="/" style={styles.back}>← Back to chat</a>
      <pre style={styles.text}>{text}</pre>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: { maxWidth: 760, margin: "0 auto", padding: 16, color: "#3D2B1F", background: "#FFF4E3", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14 },
  back: { color: "#2F6F73", fontWeight: 600, textDecoration: "none" },
  text: { whiteSpace: "pre-wrap", fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", lineHeight: 1.6, fontSize: 15, background: "#FFFDF8", padding: 18, borderRadius: 14, margin: 0 },
};
