"use client";
// Hands-free voice conversation, like talking to a person:
// listen → when the user stops speaking, send automatically → read the reply aloud → listen again.
// Uses the phone/browser's built-in speech recognition and voices (free). Tap again to stop.
import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
};

type Phase = "off" | "listening" | "thinking" | "speaking";

function speechCtor() {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

function clean(s: string) {
  return s.replace(/\*\*|__|\*|#+\s/g, "").trim();
}

export default function VoiceChat({ onUtterance }: { onUtterance: (text: string) => Promise<string | null> }) {
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<Phase>("off");
  const [lang, setLang] = useState<"hi-IN" | "en-IN">("hi-IN");
  const [heard, setHeard] = useState("");
  const activeRef = useRef(false);
  const recRef = useRef<Recognition | null>(null);
  // Always call the latest callbacks/settings (the chat history changes between turns).
  const cbRef = useRef(onUtterance);
  cbRef.current = onUtterance;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    setSupported(!!speechCtor() && "speechSynthesis" in window);
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stop() {
    activeRef.current = false;
    recRef.current?.abort();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPhase("off");
    setHeard("");
  }

  function speak(text: string): Promise<void> {
    return new Promise((resolve) => {
      const synth = window.speechSynthesis;
      const u = new SpeechSynthesisUtterance(clean(text));
      u.lang = /[ऀ-ॿ]/.test(text) ? "hi-IN" : "en-IN";
      const voices = synth.getVoices();
      const v = voices.find((x) => x.lang === u.lang) ?? voices.find((x) => x.lang.startsWith(u.lang.slice(0, 2)));
      if (v) u.voice = v;
      u.rate = 0.97;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.cancel();
      synth.speak(u);
    });
  }

  function listen() {
    if (!activeRef.current) return;
    const Ctor = speechCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = langRef.current;
    rec.interimResults = true; // show words while speaking
    rec.continuous = false; // the browser ends the turn when the user pauses
    let finalText = "";
    rec.onresult = (e) => {
      const parts = Array.from(e.results).map((r) => r[0]?.transcript ?? "");
      finalText = parts.join(" ").trim();
      setHeard(finalText);
    };
    rec.onerror = () => {};
    rec.onend = async () => {
      if (!activeRef.current) return;
      if (!finalText) {
        // Silence: keep listening.
        listen();
        return;
      }
      setPhase("thinking");
      const reply = await cbRef.current(finalText);
      setHeard("");
      if (!activeRef.current) return;
      if (reply) {
        setPhase("speaking");
        await speak(reply);
      }
      if (activeRef.current) {
        setPhase("listening");
        listen();
      }
    };
    recRef.current = rec;
    setPhase("listening");
    rec.start();
  }

  function toggle() {
    if (phase !== "off") return stop();
    activeRef.current = true;
    window.speechSynthesis.cancel();
    listen();
  }

  if (!supported) return null;

  const label =
    phase === "off" ? "Voice chat" : phase === "listening" ? "Listening… (tap to stop)" : phase === "thinking" ? "Thinking…" : "Speaking… (tap to stop)";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "6px 0" }}>
      <button
        type="button"
        onClick={toggle}
        style={{
          display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 999, cursor: "pointer",
          border: "1px solid #E6D7C3", fontWeight: 600, fontSize: 14,
          background: phase === "off" ? "#FFFDF8" : "#2F6F73", color: phase === "off" ? "#8A4B2A" : "#fff",
        }}
      >
        <span
          style={{
            width: 10, height: 10, borderRadius: 999,
            background: phase === "listening" ? "#7CF2C8" : phase === "speaking" ? "#F7DDB0" : phase === "thinking" ? "#ccc" : "#8A4B2A",
            boxShadow: phase === "listening" ? "0 0 0 6px rgba(124,242,200,.25)" : "none",
          }}
        />
        {label}
      </button>
      {phase === "off" && (
        <button
          type="button"
          onClick={() => setLang(lang === "hi-IN" ? "en-IN" : "hi-IN")}
          style={{ fontSize: 12, border: 0, background: "transparent", color: "#7A5C45", cursor: "pointer" }}
        >
          Voice language: {lang === "hi-IN" ? "हिंदी / Hinglish" : "English"}
        </button>
      )}
      {heard && <span style={{ fontSize: 13, color: "#7A5C45", fontStyle: "italic" }}>“{heard}”</span>}
    </div>
  );
}
