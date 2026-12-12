"use client";

import { useEffect, useMemo, useState, CSSProperties } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { cancelSubscriptionUrl } from "@/lib/billing";
import SiteHeader from "@/components/SiteHeader";
import { GUIDES, type GuideId, loadDefaultGuide, saveDefaultGuide } from "@/lib/guides";
import { getLangClient, setLangClient, type Lang } from "@/lib/i18n";

type Profile = { name: string | null; plan: string; country: string | null };

export default function Settings() {
  const supabase = useMemo(() => createBrowserSupabase(), []);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [defGuide, setDefGuide] = useState<GuideId | "">("");

  useEffect(() => {
    setLang(getLangClient());
    setDefGuide(loadDefaultGuide() ?? "");
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      setEmail(user?.email ?? null);
      if (user) {
        const { data: p } = await supabase
          .from("profiles")
          .select("name, plan, country")
          .eq("id", user.id)
          .maybeSingle();
        setProfile((p as Profile | null) ?? null);
      }
      setReady(true);
    })();
  }, [supabase]);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all chats? This cannot be undone.")) return;
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      await supabase.auth.signOut();
      window.location.href = "/";
    } else {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error ?? "Could not delete your account.");
    }
  }

  if (!ready) return null;

  return (
    <main style={styles.page}>
      <SiteHeader active="settings" lang={lang} />
      <a href="/" style={styles.back}>← {lang === "hi" ? "बातचीत पर वापस" : "Back to chat"}</a>
      <h1 style={styles.h1}>{lang === "hi" ? "सेटिंग्स" : "Settings"}</h1>

      <section style={styles.card}>
        <h2 style={styles.h2}>{lang === "hi" ? "पसंद" : "Preferences"}</h2>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span>{lang === "hi" ? "ऐप की भाषा" : "App language"}</span>
          <select value={lang} onChange={(e) => { const l = e.target.value as Lang; setLangClient(l); setLang(l); }} style={{ padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #E8D5B5" }}>
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span>{lang === "hi" ? "डिफ़ॉल्ट मार्गदर्शक (हर नई बातचीत इन्हीं से शुरू होगी)" : "Default guide (every new chat starts with this guide)"}</span>
          <select value={defGuide} onChange={(e) => { const v = e.target.value as GuideId | ""; setDefGuide(v); saveDefaultGuide(v || null); }} style={{ padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #E8D5B5" }}>
            <option value="">{lang === "hi" ? "हर बार चुनें" : "Ask me each time"}</option>
            {Object.values(GUIDES).map((g) => <option key={g.id} value={g.id}>{g.displayName}</option>)}
          </select>
        </label>
        <a href="/insights" style={{ color: "#2F6F73", fontWeight: 700 }}>✨ {lang === "hi" ? "बातचीत को और सटीक बनाएँ" : "Make our talks more accurate"}</a>
      </section>

      <section style={styles.card}>
        <h2 style={styles.h2}>Your account</h2>
        <div>Email: {email ?? "Not signed in"}</div>
        <div>Name: {profile?.name ?? "-"}</div>
        <div>Country: {profile?.country ?? "-"}</div>
        <div>Plan: {profile?.plan ?? "free"}</div>
        {profile && profile.plan !== "free" ? (
          <>
            <p style={{ margin: 0 }}>
              Cancelling stops future payments. You keep access until the period you have already paid for ends. Cancellation is handled in Google Play.
            </p>
            <a href={cancelSubscriptionUrl(profile.plan)} style={styles.danger}>Cancel subscription in Google Play</a>
          </>
        ) : (
          <p style={{ margin: 0 }}>Paid plans (Premium and Pro) will be available in the Android app.</p>
        )}
        <button style={styles.button} onClick={signOut}>Sign out</button>
      </section>

      <section style={styles.card}>
        <h2 style={styles.h2}>Your data</h2>
        <p style={{ margin: 0 }}>
          Deleting your account removes your profile, chats and usage records. It does not cancel a Google Play subscription. Cancel that in Google Play first.
        </p>
        <button style={styles.danger} onClick={deleteAccount}>Delete my account</button>
        {message && <div style={styles.error}>{message}</div>}
      </section>

      <section style={styles.card}>
        <a href="/legal" style={styles.link}>Privacy Policy, Terms and Refund Policy</a>
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: { maxWidth: 680, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14 },
  back: { color: "#2F6F73", fontWeight: 600, textDecoration: "none" },
  h1: { margin: 0, fontSize: 24, color: "#2F6F73" },
  h2: { margin: 0, fontSize: 18, color: "#8A4B2A" },
  card: { background: "#FFFDF8", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 10, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  button: { padding: "10px 16px", fontSize: 15, borderRadius: 10, border: "none", background: "#2F6F73", color: "#FFF8EE", cursor: "pointer", fontWeight: 600, alignSelf: "flex-start" },
  danger: { padding: "10px 16px", fontSize: 15, borderRadius: 10, border: "none", background: "#9B3D2A", color: "#FFF8EE", cursor: "pointer", fontWeight: 600, alignSelf: "flex-start" },
  error: { color: "#9B3D2A", fontSize: 14 },
  link: { color: "#2F6F73", fontWeight: 600 },
};
