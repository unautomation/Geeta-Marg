"use client";
// Voice input using the phone/browser's built-in speech recognition (free, no server cost).
// Hindi (hi-IN) or English (en-IN); the user can switch with the small toggle.
import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export default function MicButton({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<"hi-IN" | "en-IN">("hi-IN");
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0]?.transcript ?? "").join(" ").trim();
      if (text) onText(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  if (!supported) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <button
        type="button"
        onClick={toggle}
        aria-label={listening ? "Stop listening" : "Speak your message"}
        title={listening ? "Stop" : "Speak"}
        style={{
          width: 44, height: 44, borderRadius: 999, border: "1px solid #E6D7C3",
          background: listening ? "#B3261E" : "#FFFDF8", color: listening ? "#fff" : "#8A4B2A", fontSize: 20, cursor: "pointer",
        }}
      >
        {listening ? "■" : "🎙"}
      </button>
      <button
        type="button"
        onClick={() => setLang(lang === "hi-IN" ? "en-IN" : "hi-IN")}
        style={{ fontSize: 11, border: 0, background: "transparent", color: "#7A5C45", cursor: "pointer", padding: 0 }}
        title="Voice language"
      >
        {lang === "hi-IN" ? "हिंदी" : "English"}
      </button>
    </div>
  );
}
