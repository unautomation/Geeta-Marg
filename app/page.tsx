"use client";

import { useEffect, useMemo, useRef, useState, CSSProperties } from "react";
import type { User } from "@supabase/supabase-js";
import { GUIDES, Guide, GuideId, loadDefaultGuide, saveDefaultGuide } from "@/lib/guides";
import GuidePicker, { hiName } from "@/components/GuidePicker";
import { VERSE_HI } from "@/lib/verse_hi";
import { useShlokas } from "@/lib/useShlokas";
import ShlokaBlock from "@/components/ShlokaBlock";
import { DICT, getLangClient, setLangClient, type Lang } from "@/lib/i18n";
import type { VerseCard } from "@/lib/verse_lookup";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import AdSlot from "@/components/AdSlot";
import MicButton from "@/components/MicButton";
import ReplyTools from "@/components/ReplyTools";
import VoiceChat from "@/components/VoiceChat";
import Streak from "@/components/Streak";
import HomeDawn from "@/components/HomeDawn";
import GuideFace from "@/components/GuideFace";
import ReplyBody from "@/components/ReplyBody";
import SiteHeader from "@/components/SiteHeader";
import { loadPinned, togglePinned } from "@/lib/pinned";
import { loadSaved, toggleSaved } from "@/lib/saved";

type Message = { role: "user" | "assistant"; content: string };
type ChatRow = { id: string; guide_id: GuideId; title: string; updated_at: string };
type Profile = { name: string | null; date_of_birth: string | null; country: string | null; plan: string };


const MAX_CHARS = 1000;

function isAdult(dob: string): boolean {
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 18;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Home() {
  const supabase = useMemo(() => createBrowserSupabase(), []);

  // Account state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Sign-in form
  const [email, setEmail] = useState("");
  const [aiUnderstood, setAiUnderstood] = useState(false);
  const [legalAgreed, setLegalAgreed] = useState(false);
  const [sentLink, setSentLink] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  // Profile form
  const [pName, setPName] = useState("");
  const [pDob, setPDob] = useState("");
  const [pCountry, setPCountry] = useState("India");
  const [pAdult, setPAdult] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Chat state
  const [chats, setChats] = useState<ChatRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [guideId, setGuideId] = useState<GuideId | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [panel, setPanel] = useState<VerseCard[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [limitMax, setLimitMax] = useState<number | null>(null);
  const [limitUntil, setLimitUntil] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState<VerseCard | null>(null);
  const [saved, setSaved] = useState<VerseCard[]>([]);
  const [streakKey, setStreakKey] = useState(0);
  const [pinned, setPinned] = useState<string[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [versesOpen, setVersesOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [defaultGuide, setDefaultGuide] = useState<GuideId | null>(null);
  const [pLang, setPLang] = useState<Lang>("en");
  const chatRef = useRef<HTMLElement | null>(null);
  const shlokas = useShlokas();
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    setSaved(loadSaved());
    const l = getLangClient();
    setLang(l);
    setPLang(l);
    const d = loadDefaultGuide();
    setDefaultGuide(d);
    setPinned(loadPinned());
  }, []);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const guide: Guide | null = guideId ? GUIDES[guideId] : null;
  const t = DICT[lang];
  const gName = (g: Guide) => (lang === "hi" ? hiName(g.id) : g.displayName);
  function changeDefault(id: GuideId | null) {
    saveDefaultGuide(id);
    setDefaultGuide(id);
  }
  const canSignIn = aiUnderstood && legalAgreed;
  const history = [...chats].sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)));
  const msLeft = limitUntil ? new Date(limitUntil).getTime() - now : 0;
  const showLimit = msLeft > 0;

  async function loadChats() {
    const res = await fetch("/api/chats", { cache: "no-store" });
    const j = res.ok ? await res.json() : { chats: [] };
    setChats((j.chats ?? []) as ChatRow[]);
  }

  // If an email link lands on the home page with a sign-in code, finish signing in here.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) return;
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (!error) window.history.replaceState({}, "", "/");
    });
  }, [supabase]);

  // Session: restore on load and react to sign-in/out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  // Clock for the limit countdown.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Load profile and chat history once signed in.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoaded(false);
      setChats([]);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("name, date_of_birth, country, plan")
        .eq("id", user.id)
        .maybeSingle();
      setProfile((data as Profile | null) ?? null);
      setProfileLoaded(true);
      await loadChats();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase]);

  async function signInWithGoogle() {
    if (!canSignIn) return;
    setSignInError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) setSignInError(`Google sign-in could not start: ${err.message}`);
  }

  async function signInWithEmail() {
    if (!canSignIn) return;
    const address = email.trim();
    if (!address.includes("@")) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    setSignInError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) setSignInError(`Could not send the code: ${err.message}`);
    else setSentLink(true);
  }

  async function verifyCode() {
    setCodeError(null);
    const { error: err } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code,
      type: "email",
    });
    if (err) setCodeError(`That code did not work: ${err.message}`);
  }

  async function saveProfile() {
    if (!user) return;
    if (!pName.trim() || !pDob || !pCountry.trim()) {
      setProfileError("Please fill in your name, date of birth and country.");
      return;
    }
    if (!isAdult(pDob)) {
      setProfileError("This service is for people aged 18 and above.");
      return;
    }
    if (!pAdult) {
      setProfileError("Please confirm that you are 18 or older.");
      return;
    }
    const { error: err } = await supabase.from("profiles").upsert({
      id: user.id,
      name: pName.trim(),
      date_of_birth: pDob,
      country: pCountry.trim(),
    });
    if (err) {
      setProfileError("Could not save your profile. Please try again.");
      return;
    }
    setLangClient(pLang);
    setLang(pLang);
    setProfileError(null);
    setProfile({ name: pName.trim(), date_of_birth: pDob, country: pCountry.trim(), plan: "free" });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setActiveId(null);
    setGuideId(null);
    setMessages([]);
    setPanel([]);
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all your chats? This cannot be undone.")) return;
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      await signOut();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not delete your account.");
    }
  }

  function startNewChat() {
    setDrawer(false);
    setActiveId(null);
    setGuideId(defaultGuide);
    setMessages([]);
    setPanel([]);
    setError(null);
  }

  function chooseGuide(g: Guide) {
    setPicker(false);
    setDrawer(false);
    setActiveId(null);
    setGuideId(g.id);
    setMessages([]);
    setPanel([]);
    setError(null);
  }

  async function openChat(c: ChatRow) {
    setDrawer(false);
    setActiveId(c.id);
    setGuideId(c.guide_id);
    setPanel([]);
    setError(null);
    const mres = await fetch(`/api/messages?chatId=${encodeURIComponent(c.id)}`, { cache: "no-store" });
    const mj = mres.ok ? await mres.json() : { messages: [] };
    setMessages((mj.messages ?? []) as Message[]);
    const res = await fetch(`/api/verses?chatId=${encodeURIComponent(c.id)}`);
    if (res.ok) {
      const v = await res.json();
      if (Array.isArray(v.panel)) setPanel(v.panel as VerseCard[]);
    }
  }

  async function renameChat(c: ChatRow) {
    const title = window.prompt("Rename this conversation", c.title)?.trim();
    if (!title || title === c.title) return;
    await fetch("/api/chats", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, title }) });
    await loadChats();
  }

  async function deleteChat(id: string) {
    if (!window.confirm("Delete this conversation?")) return;
    await supabase.from("chats").delete().eq("id", id);
    if (activeId === id) startNewChat();
    await loadChats();
  }

  // From the home screen: start a new chat with the usual guide and send at once.
  function askFromHome(text: string) {
    const g = GUIDES[defaultGuide ?? "rishi"];
    setActiveId(null); setPanel([]); setGuideId(g.id);
    void send(text, g, null, []);
  }
  function goHome() { setDrawer(false); setVersesOpen(false); startNewChat(); setGuideId(null); }

  async function send(override?: string, guide: Guide | null = guideId ? GUIDES[guideId] : null, activeId_: string | null = activeId, before: Message[] = messages): Promise<string | null> {
    const text = (override ?? input).trim();
    if (!text || loading || !guide) return null;
    if (text.length > MAX_CHARS) {
      setError(`Please shorten your message to ${MAX_CHARS} characters.`);
      return null;
    }

    const next: Message[] = [...before, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, guideId: guide.id, chatId: activeId_ }),
      });
      const data = await res.json();

      if (res.status === 429 && data.code === "limit") {
        setMessages(before);
        setInput(text);
        setLimitUntil(data.resetsAt ?? null);
        setRemaining(0);
        return null;
      }
      if (!res.ok) {
        setMessages(before);
        setInput(text);
        setError(data.error ?? "Something went wrong.");
        return null;
      }

      setMessages([...next, { role: "assistant", content: data.reply }]);
      if (data.chatId) setActiveId(data.chatId);
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (typeof data.limit === "number") setLimitMax(data.limit);
      if (Array.isArray(data.panel)) {
        setPanel((prev) => {
          const seen = new Set(prev.map((c) => c.ref));
          const added = (data.panel as VerseCard[]).filter((c) => !seen.has(c.ref));
          return [...prev, ...added];
        });
      }
      await loadChats();
      setStreakKey((k) => k + 1);
      return data.reply as string;
    } catch {
      setMessages(before);
      setInput(text);
      setError("Network problem. Please check your connection.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  if (!authReady) return null;

  // Screen 1: sign in.
  if (!user) {
    return (
      <main style={styles.page}>
        <SiteHeader active="home" lang={lang} />
        <section style={styles.card}>
          <h2 style={styles.h2}>{t.signUpTitle}</h2>
          <p>{t.aiNotice}</p>
          <div style={{ display: "flex", gap: 8 }}>
            {(["en", "hi"] as Lang[]).map((l) => (
              <button key={l} type="button" onClick={() => { setLangClient(l); setLang(l); setPLang(l); }}
                style={{ ...styles.link, textDecoration: lang === l ? "underline" : "none", opacity: lang === l ? 1 : 0.6 }}>
                {l === "en" ? "English" : "हिंदी"}
              </button>
            ))}
          </div>
          <label style={styles.check}>
            <input type="checkbox" checked={aiUnderstood} onChange={(e) => setAiUnderstood(e.target.checked)} />
            <span>{t.iUnderstand}</span>
          </label>
          <label style={styles.check}>
            <input type="checkbox" checked={legalAgreed} onChange={(e) => setLegalAgreed(e.target.checked)} />
            <span>
              {t.iAgree}{" "}
              <a href="/legal" style={styles.inlineLink}>{t.privacyTerms}</a>.
            </span>
          </label>

          <button
            style={{ ...styles.button, opacity: canSignIn ? 1 : 0.5, cursor: canSignIn ? "pointer" : "not-allowed" }}
            disabled={!canSignIn}
            onClick={signInWithGoogle}
          >
            {t.google}
          </button>

          <div style={styles.orLine}>{t.orEmail}</div>

          {sentLink ? (
            <>
              <p>{t.codeSent} {email}. {t.codeSent2}</p>
              <div style={styles.emailRow}>
                <input
                  style={styles.input}
                  inputMode="numeric"
                  placeholder={t.codePh}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
                <button
                  style={{ ...styles.button, opacity: code.length === 6 ? 1 : 0.5 }}
                  disabled={code.length !== 6}
                  onClick={verifyCode}
                >
                  {t.verify}
                </button>
              </div>
              {codeError && <div style={styles.error}>{codeError}</div>}
              <button style={styles.link} onClick={() => { setSentLink(false); setCode(""); }}>{t.useOther}</button>
            </>
          ) : (
            <div style={styles.emailRow}>
              <input
                style={styles.input}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button
                style={{ ...styles.button, opacity: canSignIn ? 1 : 0.5 }}
                disabled={!canSignIn}
                onClick={signInWithEmail}
              >
                {t.sendCode}
              </button>
            </div>
          )}
          {signInError && <div style={styles.error}>{signInError}</div>}
          <AdSlot />
        </section>
      </main>
    );
  }

  // Screen 2: profile form (first sign-in only).
  if (profileLoaded && !profile) {
    return (
      <main style={styles.page}>
        <SiteHeader active="home" lang={lang} />
        <section style={styles.card}>
          <h2 style={styles.h2}>{t.aboutYou}</h2>
          <p>{t.aboutYouSub}</p>
          <label style={styles.field}>
            <span>{t.name}</span>
            <input style={styles.input} value={pName} onChange={(e) => setPName(e.target.value)} />
          </label>
          <label style={styles.field}>
            <span>{t.dob}</span>
            <input style={styles.input} type="date" value={pDob} onChange={(e) => setPDob(e.target.value)} />
          </label>
          <label style={styles.field}>
            <span>{t.country}</span>
            <input style={styles.input} value={pCountry} onChange={(e) => setPCountry(e.target.value)} />
          </label>
          <label style={styles.field}>
            <span>{t.appLang}</span>
            <select style={styles.input} value={pLang} onChange={(e) => { const l = e.target.value as Lang; setPLang(l); setLang(l); }}>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
            </select>
          </label>
          <label style={styles.check}>
            <input type="checkbox" checked={pAdult} onChange={(e) => setPAdult(e.target.checked)} />
            <span>{t.confirm18}</span>
          </label>
          <button style={styles.button} onClick={saveProfile}>{t.saveContinue}</button>
          {profileError && <div style={styles.error}>{profileError}</div>}
          <button style={styles.link} onClick={signOut}>{t.signOut}</button>
        </section>
      </main>
    );
  }

  // Screen 3: the chat (fixed full-screen app: only the conversation scrolls).
  return (
    <main style={styles.appPage}>
      <div style={styles.appBar}>
        <button style={styles.iconBtn} onClick={() => { setDrawer((d) => !d); setVersesOpen(false); }} aria-label="Open chat history" title="Chats">☰</button>
        <a href="/" onClick={(e) => { e.preventDefault(); goHome(); }} style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "center" }} aria-label="Geeta Marg home">
          <span style={{ background: "#FFF8EE", borderRadius: 10, padding: "4px 10px", maxWidth: 150, width: "100%" }}>
            <img src="/geeta-marg-logo.svg" alt="Geeta Marg AI" style={{ display: "block", width: "100%", height: "auto" }} />
          </span>
        </a>
        <button style={{ ...styles.iconBtn, width: "auto", padding: "0 10px", fontSize: 15 }} onClick={() => { setVersesOpen((v) => !v); setDrawer(false); }} aria-label={t.versesTitle} title={t.versesTitle}>
          📖{panel.length ? ` ${panel.length}` : ""}
        </button>
      </div>
      {(drawer || versesOpen) && <div style={styles.backdrop} onClick={() => { setDrawer(false); setVersesOpen(false); }} />}
      <div style={styles.appLayout}>
        <aside style={{ ...styles.sidebar, ...styles.drawer, transform: drawer ? "translateX(0)" : "translateX(-105%)" }} aria-label="Chat history" aria-hidden={!drawer}>
          <button style={styles.newChat} onClick={startNewChat}>{t.newChat}</button>
          <a href="/learn" style={styles.learnBtn}>📚 {t.learn}</a>
          <a href="/plan" style={{ ...styles.footerLink, padding: "4px", fontWeight: 600 }}>⭐ {t.plan}</a>
          <a href="/insights" style={{ ...styles.footerLink, padding: "4px", fontWeight: 600 }}>✨ {lang === "hi" ? "बातचीत को और सटीक बनाएँ" : "Make our talks more accurate"}</a>
          <Streak supabase={supabase} refreshKey={streakKey} />
          {history.length === 0 && <p style={styles.panelEmpty}>{t.chatsEmpty}</p>}
          {history.map((c) => {
            const g = GUIDES[c.guide_id];
            const isActive = c.id === activeId;
            return (
              <div key={c.id} style={{ ...styles.historyItem, ...(isActive ? styles.historyActive : {}) }}>
                <button style={styles.historyOpen} onClick={() => openChat(c)} title={c.title}>
                  <span style={styles.historyTitle}>{c.title}</span>
                  <span style={styles.historyMeta}>
                    {pinned.includes(c.id) ? "📌 " : ""}{g ? gName(g) : ""} · {formatDate(c.updated_at)}
                  </span>
                </button>
                <button style={{ ...styles.deleteBtn, fontSize: 14, opacity: pinned.includes(c.id) ? 1 : 0.5 }} onClick={() => setPinned(togglePinned(c.id))} aria-label={pinned.includes(c.id) ? "Unpin conversation" : "Pin conversation"} title={pinned.includes(c.id) ? "Unpin" : "Pin"}>📌</button>
                <button style={styles.deleteBtn} onClick={() => renameChat(c)} aria-label="Rename conversation" title="Rename">✎</button>
                <button style={styles.deleteBtn} onClick={() => deleteChat(c.id)} aria-label="Delete conversation" title="Delete">×</button>
              </div>
            );
          })}

          {saved.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#8A4B2A", margin: "6px 4px" }}>{t.savedVerses}</div>
              {saved.slice(0, 12).map((v) => (
                <button key={v.ref} style={styles.historyOpen} onClick={() => setOpen(v)}>
                  <span style={styles.historyTitle}>Gita {v.ref}</span>
                </button>
              ))}
            </div>
          )}

          <div style={styles.sidebarFooter}>
            <div style={styles.accountEmail}>{user.email ?? "Signed in"}</div>
            <a href="/about" style={styles.footerLink}>{t.about}</a>
            <a href="/support" style={styles.footerLink}>{t.support}</a>
            <a href="/contact" style={styles.footerLink}>{t.contactUs}</a>
            <a href="/legal" style={styles.footerLink}>{t.legalLong}</a>
            <a href="/settings" style={styles.footerLink}>{t.settings}</a>
          </div>
        </aside>

        <div style={{ ...styles.appMain, overflowY: guide ? "hidden" : "auto" }}>
          {!guide && (
            <>
              <HomeDawn lang={lang} name={profile?.name ?? null} guideId={defaultGuide ?? "rishi"} last={history.length ? [...chats].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] : null}
                onAsk={askFromHome} onGuide={chooseGuide} onOpenVerse={(v) => setOpen(v)} onContinue={() => openChat([...chats].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0])} />
            </>
          )}

          {guide && (
            <>
              <div style={styles.topBar}>
                <span style={{ display: "flex", alignItems: "center", gap: 9 }}><GuideFace id={guide.id} size={34} /><strong style={{ color: "#0F5357", fontSize: 16 }}>{gName(guide)}</strong></span>
                <button style={styles.link} onClick={() => setPicker(true)}>{t.changeGuide}</button>
              </div>

              <section ref={chatRef} style={styles.chatScroll} aria-live="polite">
                {messages.length === 0 && <div className="gm-row"><GuideFace id={guide.id} size={32} /><div style={styles.botBubble}>{lang === "hi" ? guide.introHi : guide.intro}</div></div>}
                {messages.map((m, i) => (
                  m.role === "user" ? <div key={i} style={styles.userBubble}>{m.content}</div> : (
                    <div key={i} className="gm-row"><GuideFace id={guide.id} size={32} /><div style={styles.botBubble}>
                      <ReplyBody text={m.content} hi={/[\u0900-\u097F]/.test(m.content)} />
                      <ReplyTools text={m.content} guideName={gName(guide)} chatId={activeId} lang={lang} />
                    </div></div>
                  )
                ))}
                {loading && <div className="gm-row"><GuideFace id={guide.id} size={32} /><div style={styles.botBubble} role="status" aria-label={lang === "hi" ? "लिख रहे हैं" : "Writing a reply"}><span className="gm-dots"><i /><i /><i /></span></div></div>}
                {error && <div style={styles.error}>{error}</div>}
              </section>

              {remaining !== null && (
                <p style={styles.count}>{lang === "hi" ? "संदेश" : "Message"} {limitMax !== null && remaining !== null ? limitMax - remaining : 0} of {limitMax ?? "∞"} today</p>
              )}

              <VoiceChat onUtterance={(t) => send(t)} />
              <form style={styles.form} onSubmit={(e) => { e.preventDefault(); send(); }}>
                <textarea
                  style={styles.textarea}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  maxLength={MAX_CHARS}
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <MicButton onText={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t).slice(0, MAX_CHARS))} />
                <button style={styles.button} type="submit" disabled={loading}>{t.send}</button>
              </form>
              {input.length > 800 && <p style={styles.count}>{input.length} / {MAX_CHARS}</p>}
            </>
          )}
        </div>

        <aside style={{ ...styles.panel, ...styles.rightDrawer, transform: versesOpen ? "translateX(0)" : "translateX(105%)" }} aria-label={t.versesTitle} aria-hidden={!versesOpen}>
          <button style={{ ...styles.close, alignSelf: "flex-end" }} onClick={() => setVersesOpen(false)} aria-label="Close">×</button>
          <h3 style={styles.panelTitle}>{t.versesTitle}</h3>
          {panel.length === 0 && (
            <p style={styles.panelEmpty}>{t.versesEmpty}</p>
          )}
          {panel.map((c) => (
            <button key={c.ref} style={styles.verseItem} onClick={() => setOpen(c)}>
              <strong style={{ color: "#8A4B2A" }}>{t.gita} {c.ref}</strong>
              <span style={{ fontSize: 13, color: "#7A5C45" }}>
                {c.layman.length > 90 ? c.layman.slice(0, 90) + "…" : c.layman}
              </span>
            </button>
          ))}
        </aside>
      </div>

      <div style={styles.adBar}><AdSlot plan={profile?.plan} /></div>
      {!guide && (
        <nav className="gm-nav" aria-label={lang === "hi" ? "मुख्य मेनू" : "Main menu"}>
          <button type="button" className="on" aria-current="page" onClick={goHome}><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></svg>{lang === "hi" ? "होम" : "Home"}</button>
          <button type="button" onClick={() => { setGuideId(defaultGuide ?? "rishi"); setMessages([]); setActiveId(null); setPanel([]); }}><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /></svg>{lang === "hi" ? "बातचीत" : "Talk"}</button>
          <a href="/learn"><svg viewBox="0 0 24 24"><path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .500 8 2 2-1.500 5-2 8-2V4c-3 0-6 .500-8 2zM12 6v14" /></svg>{lang === "hi" ? "गीता" : "Learn"}</a>
          <a href="/plan"><svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7" /></svg>{lang === "hi" ? "योजना" : "Plan"}</a>
          <button type="button" onClick={() => setDrawer(true)}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>{lang === "hi" ? "और" : "More"}</button>
        </nav>
      )}

      {picker && (
        <div style={styles.overlay} role="dialog" aria-modal="true" onClick={() => setPicker(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHead}>
              <strong style={{ color: "#8A4B2A", fontSize: 17 }}>{t.chooseGuide}</strong>
              <button style={styles.close} onClick={() => setPicker(false)} aria-label="Close">×</button>
            </div>
            <GuidePicker lang={lang} defaultId={defaultGuide} onPick={chooseGuide} onDefault={changeDefault} />
          </div>
        </div>
      )}

      {showLimit && (
        <div style={styles.overlay} role="dialog" aria-modal="true">
          <div style={styles.modal}>
            <h3 style={{ margin: "0 0 8px", color: "#8A4B2A" }}>{t.limitTitle}</h3>
            <p style={styles.modalP}>
              {t.limitNext} <strong>{formatCountdown(msLeft)}</strong>.
            </p>
            <p style={styles.modalNote}>{t.paidSoon}</p>
            <button style={styles.button} onClick={() => setLimitUntil(null)}>{t.ok}</button>
          </div>
        </div>
      )}

      {open && (
        <div style={styles.overlay} onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHead}>
              <strong style={{ color: "#0F5357" }}>{t.gita} {open.ref}</strong>
              <span style={{ display: "flex", gap: 6 }}>
                <button
                  style={styles.close}
                  onClick={() => setSaved(toggleSaved(open))}
                  aria-label="Save verse"
                  title={saved.some((v) => v.ref === open.ref) ? "Remove from saved" : "Save verse"}
                >
                  {saved.some((v) => v.ref === open.ref) ? "★" : "☆"}
                </button>
                <button style={styles.close} onClick={() => setOpen(null)} aria-label="Close">×</button>
              </span>
            </div>
            <ShlokaBlock s={shlokas?.[open.ref]} dark={false} />
            {lang === "hi" && VERSE_HI[open.ref] && (
              <>
                <h4 style={styles.modalH4}>{t.meaning}</h4>
                <p style={styles.modalP}>{VERSE_HI[open.ref]}</p>
              </>
            )}
            <h4 style={styles.modalH4}>The verse, in plain words</h4>
            <p style={styles.modalP}>{open.layman}</p>
            {open.managerLens && (
              <>
                <h4 style={styles.modalH4}>Summary</h4>
                <p style={styles.modalP}>{open.managerLens}</p>
              </>
            )}
            {open.practicalStep && (
              <>
                <h4 style={styles.modalH4}>One step you can take</h4>
                <p style={styles.modalP}>{open.practicalStep}</p>
              </>
            )}
            <p style={styles.modalNote}>
              These are our own plain-language words for this teaching, not a copied translation.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}


// Warm, homely palette: cream, terracotta and peacock blue.
const styles: Record<string, CSSProperties> = {
  page: { maxWidth: 1180, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14, color: "#3D2B1F", background: "#FFF8EC" },
  header: { textAlign: "center", padding: "16px 12px", background: "#0F5357", color: "#FFF8EE", borderRadius: 14 },
  lotus: { fontSize: 34, color: "#F2B45A", lineHeight: 1 },
  title: { margin: "4px 0 0", fontSize: 26, color: "#FFF8EE", letterSpacing: 0.3 },
  subtitle: { margin: "2px 0 0", color: "#FFF8EE", fontSize: 16 },
  subtitleEn: { margin: "2px 0 0", color: "#CFE6E4", fontSize: 13 },
  card: { background: "#FFFDF8", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 10, lineHeight: 1.6, maxWidth: 720, margin: "0 auto", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  check: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 15, lineHeight: 1.5, cursor: "pointer" },
  field: { display: "flex", flexDirection: "column", gap: 4, fontSize: 14 },
  input: { padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #E8D5B5", background: "#FFFFFF", fontFamily: "inherit", color: "#3D2B1F", width: "100%", boxSizing: "border-box" },
  emailRow: { display: "flex", gap: 8, alignItems: "center" },
  orLine: { textAlign: "center", color: "#7A5C45", fontSize: 13 },
  inlineLink: { color: "#0F5357", fontWeight: 600 },
  h2: { margin: 0, fontSize: 20, color: "#0F5357" },
  hint: { color: "#7A5C45", fontSize: 15, margin: 0, textAlign: "center" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%" },
  guideCard: { display: "flex", flexDirection: "column", gap: 6, textAlign: "left", padding: 14, border: "1px solid #F0DCB8", borderRadius: 14, background: "#FFFDF8", cursor: "pointer", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  appBar: { display: "flex", alignItems: "center", gap: 10, background: "#0F5357", borderRadius: 14, padding: "8px 10px", position: "sticky", top: 0, zIndex: 30 },
  iconBtn: { background: "rgba(255,248,238,0.15)", border: "none", color: "#FFF8EE", fontSize: 20, width: 40, height: 40, borderRadius: 10, cursor: "pointer", lineHeight: 1 },
  backdrop: { position: "fixed", inset: 0, background: "rgba(61,43,31,0.35)", zIndex: 40 },
  drawer: { position: "fixed", top: 0, left: 0, bottom: 0, width: 290, maxWidth: "85vw", zIndex: 45, borderRadius: "0 14px 14px 0", overflowY: "auto", transition: "transform 0.25s ease", boxShadow: "4px 0 20px rgba(0,0,0,0.15)" },
  adBar: { flexShrink: 0, paddingBottom: "env(safe-area-inset-bottom)" },
  appPage: { maxWidth: 1180, margin: "0 auto", padding: "8px 10px 0", fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", height: "100dvh", overflow: "hidden", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 8, color: "#3D2B1F", background: "#FFF8EC" },
  appLayout: { flex: 1, minHeight: 0, display: "flex" },
  appMain: { flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", gap: 8 },
  chatScroll: { flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", display: "flex", flexDirection: "column", gap: 10, padding: "6px 2px" },
  learnBtn: { display: "block", textAlign: "center", padding: "12px 14px", fontSize: 16, fontWeight: 700, borderRadius: 12, background: "linear-gradient(135deg,#0F4C4A,#0F5357)", color: "#FFF8EE", textDecoration: "none", margin: "4px 0" },
  rightDrawer: { position: "fixed", top: 0, right: 0, bottom: 0, width: 300, maxWidth: "85vw", zIndex: 45, borderRadius: "14px 0 0 14px", overflowY: "auto", transition: "transform 0.25s ease", boxShadow: "-4px 0 20px rgba(0,0,0,0.15)" },
  layout: { display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" },
  sidebar: { flex: "0 1 230px", background: "#FFFDF8", borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 6, minWidth: 200, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  newChat: { padding: "10px 12px", fontSize: 15, borderRadius: 10, border: "none", background: "#0F5357", color: "#FFF8EE", cursor: "pointer", fontWeight: 600, width: "100%" },
  historyItem: { display: "flex", alignItems: "center", gap: 4, borderRadius: 10, padding: "2px 4px 2px 0" },
  historyActive: { background: "#FDF0D8" },
  historyOpen: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2, background: "none", border: "none", textAlign: "left", cursor: "pointer", padding: "8px 8px", color: "#3D2B1F", fontFamily: "inherit" },
  historyTitle: { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14 },
  historyMeta: { fontSize: 11, color: "#7A5C45" },
  deleteBtn: { background: "none", border: "none", color: "#9B3D2A", cursor: "pointer", fontSize: 18, padding: "0 6px", lineHeight: 1 },
  sidebarFooter: { marginTop: "auto", display: "flex", flexDirection: "column", gap: 6, borderTop: "1px solid #F0DCB8", paddingTop: 10 },
  accountEmail: { fontSize: 12, color: "#7A5C45", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  footerLink: { background: "none", border: "none", color: "#0F5357", cursor: "pointer", fontSize: 13, padding: 0, textAlign: "left", textDecoration: "none", fontFamily: "inherit" },
  dangerLink: { background: "none", border: "none", color: "#9B3D2A", cursor: "pointer", fontSize: 13, padding: 0, textAlign: "left", fontFamily: "inherit" },
  main: { flex: "1 1 520px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: "#7A5C45", background: "#FDF0D8", borderRadius: 12, padding: "8px 12px" },
  link: { background: "none", border: "none", color: "#0F5357", textDecoration: "underline", cursor: "pointer", fontSize: 14, padding: 0, fontWeight: 600 },
  chat: { display: "flex", flexDirection: "column", gap: 10, minHeight: 320, padding: "6px 2px" },
  userBubble: { alignSelf: "flex-end", background: "#FFE3B3", color: "#3D2B1F", padding: "9px 13px", borderRadius: "14px 14px 3px 14px", maxWidth: "80%", whiteSpace: "pre-wrap", lineHeight: 1.55, boxShadow: "0 1px 2px rgba(120,80,40,0.10)" },
  botBubble: { alignSelf: "flex-start", background: "#FFFDF8", color: "#3D2B1F", padding: "9px 13px", borderRadius: "14px 14px 14px 3px", maxWidth: "80%", whiteSpace: "pre-wrap", lineHeight: 1.6, boxShadow: "0 1px 2px rgba(120,80,40,0.10)" },
  error: { color: "#9B3D2A", fontSize: 14, background: "#FFFDF8", padding: "6px 10px", borderRadius: 8 },
  form: { display: "flex", gap: 8, alignItems: "flex-end", background: "#FDF0D8", borderRadius: 14, padding: 8 },
  textarea: { flex: 1, padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #FFFDF8", background: "#FFFDF8", fontFamily: "inherit", resize: "vertical", outline: "none", color: "#3D2B1F" },
  button: { padding: "12px 18px", fontSize: 16, borderRadius: 10, border: "none", background: "#0F5357", color: "#FFF8EE", cursor: "pointer", fontWeight: 600 },
  count: { fontSize: 12, color: "#7A5C45", textAlign: "right", margin: 0 },
  panel: { flex: "0 1 260px", background: "#FFFDF8", borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", gap: 8, minWidth: 220, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  panelTitle: { margin: 0, fontSize: 16, color: "#8A4B2A" },
  panelEmpty: { margin: 0, fontSize: 13, color: "#7A5C45", lineHeight: 1.5 },
  verseItem: { display: "flex", flexDirection: "column", gap: 4, textAlign: "left", padding: 10, border: "1px solid #F0DCB8", borderRadius: 10, background: "#FFF9EE", cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(61, 43, 31, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 },
  modal: { background: "#FFFDF8", borderRadius: 16, padding: 20, maxWidth: 520, width: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 10px 30px rgba(0,0,0,0.2)", display: "flex", flexDirection: "column", gap: 8 },
  modalHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  close: { background: "none", border: "none", fontSize: 26, cursor: "pointer", color: "#7A5C45", lineHeight: 1 },
  modalH4: { margin: "14px 0 4px", fontSize: 14, color: "#8A4B2A" },
  modalP: { margin: 0, lineHeight: 1.7, fontSize: 15 },
  modalNote: { marginTop: 8, fontSize: 12, color: "#7A5C45" },
};
