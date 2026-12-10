"use client";
// Registers the service worker so the site can be installed as an app, and offers an "Install app" button
// on browsers that support it (Chrome / Android).
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function PwaRegister() {
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!installEvt) return null;
  return (
    <button
      onClick={async () => {
        await installEvt.prompt();
        setInstallEvt(null);
      }}
      style={{
        position: "fixed", right: 16, bottom: 16, zIndex: 50, padding: "10px 16px", borderRadius: 999,
        border: 0, background: "#8A4B2A", color: "#fff", fontWeight: 600, boxShadow: "0 4px 14px rgba(0,0,0,.18)", cursor: "pointer",
      }}
    >
      Install app
    </button>
  );
}
