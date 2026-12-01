"use client";

import { useEffect, useState, CSSProperties } from "react";
import { GUIDES, Guide, GuideId } from "@/lib/guides";
import type { VerseCard } from "@/lib/verse_lookup";

type Message = { role: "user" | "assistant"; content: string };

type Session = {
  id: string;
  guideId: GuideId;
  title: string;
  updatedAt: number;
  messages: Message[];
  panel: VerseCard[];
};

const ONE_LINE: Record<GuideId, string> = {
  rishi: "Calm and grounded, with an ancient, steady wisdom.",
  devi: "Warm and nurturing, with gentle strength.",
  "counsellor-male": "Clear and practical, with modern structure.",
  "counsellor-female": "Empathetic and articulate, with modern warmth.",
};

const MAX_CHARS = 4000;
const HISTORY_KEY = "geeta-marg-history-v1";
const GATE_KEY = "geeta-marg-gate-v1";

// Storage can be blocked (private window, cleared site data). The app still works without it.
function loadValue<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveValue(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: the conversation stays in memory for this visit.
  }
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function mergePanel(existing: VerseCard[], incoming: unknown): VerseCard[] {
  if (!Array.isArray(incoming)) return existing;
  const seen = new Set(existing.map((c) => c.ref));
  const added = (incoming as VerseCard[]).filter((c) => !seen.has(c.ref));
  return [...existing, ...added];
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [aiUnderstood, setAiUnderstood] = useState(false);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftGuide, setDraftGuide] = useState<GuideId | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<VerseCard | null>(null);

  useEffect(() => {
    setSessions(loadValue<Session[]>(HISTORY_KEY, []));
    setAccepted(loadValue<boolean>(GATE_KEY, false));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveValue(HISTORY_KEY, sessions);
  }, [sessions, ready]);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const guideId: GuideId | null = active ? active.guideId : draftGuide;
  const guide: Guide | null = guideId ? GUIDES[guideId] : null;
  const messages: Message[] = active ? active.messages : [];
  const panel: VerseCard[] = active ? active.panel : [];
  const history = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  const canContinue = aiUnderstood && adultConfirmed;

  function acceptGate() {
    if (!canContinue) return;
    setAccepted(true);
    saveValue(GATE_KEY, true);
  }

  function startNewChat() {
    setActiveId(null);
    setDraftGuide(null);
    setError(null);
  }

  function openSession(s: Session) {
    setActiveId(s.id);
    setDraftGuide(null);
    setError(null);
  }

  function deleteSession(id: string) {
    if (!window.confirm("Delete this conversation from this device?")) return;
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeId === id) startNewChat();
  }

  function chooseGuide(g: Guide) {
    setActiveId(null);
    setDraftGuide(g.id);
    setError(null);
  }

  async function send() {
    const text = input.trim();
    if (!text || loading || !guideId) return;

    const base: Session = active ?? {
      id: newId(),
      guideId,
      title: text.slice(0, 40),
      updatedAt: Date.now(),
      messages: [],
      panel: [],
    };
    const sessionId = base.id;
    const next: Message[] = [...base.messages, { role: "user", content: text }];

    setSessions((prev) => {
      const updated: Session = { ...base, messages: next, updatedAt: Date.now() };
      return prev.some((s) => s.id === sessionId)
        ? prev.map((s) => (s.id === sessionId ? updated : s))
        : [updated, ...prev];
    });
    setActiveId(sessionId);
    setDraftGuide(null);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, guideId: base.guideId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: [...next, { role: "assistant", content: data.reply }],
                  panel: mergePanel(s.panel, data.panel),
                  updatedAt: Date.now(),
                }
              : s
          )
        );
      }
    } catch {
      setError("Network problem. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return null;

  if (!accepted) {
    return (
      <main style={styles.page}>
        <Header />
        <section style={styles.card}>
          <h2 style={styles.h2}>Before we begin</h2>
          <p>
            You are talking with an AI guide. It is not a real person, a priest, a licensed
            counsellor, a doctor or a lawyer. It is here to listen and reflect with you.
          </p>
          <p>
            Conversations are saved only in this browser, on this device. You can revisit or
            delete them from the list on the left.
          </p>
          <p>For emergencies, call 112. For mental health support, call Tele-MANAS on 14416.</p>
          <label style={styles.check}>
            <input
              type="checkbox"
              checked={aiUnderstood}
              onChange={(e) => setAiUnderstood(e.target.checked)}
            />
            <span>I understand that this is an AI guide.</span>
          </label>
          <label style={styles.check}>
            <input
              type="checkbox"
              checked={adultConfirmed}
              onChange={(e) => setAdultConfirmed(e.target.checked)}
            />
            <span>I confirm that I am 18 years of age or older.</span>
          </label>
          <button
            style={{ ...styles.button, opacity: canContinue ? 1 : 0.5, cursor: canContinue ? "pointer" : "not-allowed" }}
            disabled={!canContinue}
            onClick={acceptGate}
          >
            I understand, continue
          </button>
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <Header />
      <div style={styles.layout}>
        <aside style={styles.sidebar} aria-label="Chat history">
          <button style={styles.newChat} onClick={startNewChat}>
            + New chat
          </button>
          <p style={styles.historyNote}>Saved on this device only.</p>
          {history.length === 0 && (
            <p style={styles.panelEmpty}>Your conversations will appear here.</p>
          )}
          {history.map((s) => {
            const g = GUIDES[s.guideId];
            const isActive = s.id === activeId;
            return (
              <div
                key={s.id}
                style={{ ...styles.historyItem, ...(isActive ? styles.historyActive : {}) }}
              >
                <button style={styles.historyOpen} onClick={() => openSession(s)} title={s.title}>
                  <span style={styles.historyTitle}>{s.title}</span>
                  <span style={styles.historyMeta}>
                    {g?.displayName} · {formatDate(s.updatedAt)}
                  </span>
                </button>
                <button
                  style={styles.deleteBtn}
                  onClick={() => deleteSession(s.id)}
                  aria-label="Delete conversation"
                >
                  ×
                </button>
              </div>
            );
          })}
        </aside>

        <div style={styles.main}>
          {!guide && (
            <>
              <p style={styles.hint}>Choose the guide you would like to talk with.</p>
              <div style={styles.grid}>
                {Object.values(GUIDES).map((g) => (
                  <button key={g.id} style={styles.guideCard} onClick={() => chooseGuide(g)}>
                    <strong style={{ fontSize: 17, color: "#8A4B2A" }}>{g.displayName}</strong>
                    <span style={{ fontSize: 13, color: "#7A5C45" }}>
                      {g.kind} · {g.gender}
                    </span>
                    <span style={{ fontSize: 14 }}>{ONE_LINE[g.id]}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {guide && (
            <>
              <div style={styles.topBar}>
                <span>
                  Talking with <strong>{guide.displayName}</strong>
                </span>
                <button style={styles.link} onClick={startNewChat}>
                  Change guide
                </button>
              </div>

              <section style={styles.chat} aria-live="polite">
                {messages.length === 0 && <div style={styles.botBubble}>{guide.intro}</div>}
                {messages.map((m, i) => (
                  <div key={i} style={m.role === "user" ? styles.userBubble : styles.botBubble}>
                    {m.content}
                  </div>
                ))}
                {loading && <div style={styles.botBubble}>…</div>}
                {error && <div style={styles.error}>{error}</div>}
              </section>

              <form
                style={styles.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <textarea
                  style={styles.textarea}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Share as much as you like. Press Enter for a new line."
                  maxLength={MAX_CHARS}
                  rows={4}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button style={styles.button} type="submit" disabled={loading}>
                  Send
                </button>
              </form>
              <p style={styles.count}>
                {input.length} / {MAX_CHARS}
              </p>
            </>
          )}
        </div>

        <aside style={styles.panel} aria-label="Relevant verses">
          <h3 style={styles.panelTitle}>Verses for this conversation</h3>
          {panel.length === 0 && (
            <p style={styles.panelEmpty}>
              Verses that fit what you share will appear here. Click one to read it.
            </p>
          )}
          {panel.map((c) => (
            <button key={c.ref} style={styles.verseItem} onClick={() => setOpen(c)}>
              <strong style={{ color: "#8A4B2A" }}>Bhagavad Gita {c.ref}</strong>
              <span style={{ fontSize: 13, color: "#7A5C45" }}>
                {c.layman.length > 90 ? c.layman.slice(0, 90) + "…" : c.layman}
              </span>
            </button>
          ))}
        </aside>
      </div>

      {open && (
        <div style={styles.overlay} onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHead}>
              <strong style={{ color: "#2F6F73" }}>Bhagavad Gita {open.ref}</strong>
              <button style={styles.close} onClick={() => setOpen(null)} aria-label="Close">
                ×
              </button>
            </div>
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

function Header() {
  return (
    <header style={styles.header}>
      <div style={styles.lotus} aria-hidden="true">ॐ</div>
      <h1 style={styles.title}>Geeta Marg AI</h1>
      <p style={styles.subtitle}>मन की बात कहिए, शांत मार्ग पाइए</p>
      <p style={styles.subtitleEn}>Share what's on your mind, and find a calm path.</p>
    </header>
  );
}

// Warm, homely palette: cream, terracotta and peacock blue. Soothing for someone who is not feeling well.
const styles: Record<string, CSSProperties> = {
  page: { maxWidth: 1180, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14, color: "#3D2B1F", background: "#FFF4E3" },
  header: { textAlign: "center", padding: "16px 12px", background: "#2F6F73", color: "#FFF8EE", borderRadius: 14 },
  lotus: { fontSize: 34, color: "#F2B45A", lineHeight: 1 },
  title: { margin: "4px 0 0", fontSize: 26, color: "#FFF8EE", letterSpacing: 0.3 },
  subtitle: { margin: "2px 0 0", color: "#FFF8EE", fontSize: 16 },
  subtitleEn: { margin: "2px 0 0", color: "#CFE6E4", fontSize: 13 },
  card: { background: "#FFFDF8", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 10, lineHeight: 1.6, maxWidth: 720, margin: "0 auto", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  check: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 15, lineHeight: 1.5, cursor: "pointer" },
  h2: { margin: 0, fontSize: 20, color: "#2F6F73" },
  hint: { color: "#7A5C45", fontSize: 15, margin: 0, textAlign: "center" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%" },
  guideCard: { display: "flex", flexDirection: "column", gap: 6, textAlign: "left", padding: 14, border: "none", borderRadius: 14, background: "#FFFDF8", cursor: "pointer", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  layout: { display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" },
  sidebar: { flex: "0 1 230px", background: "#FFFDF8", borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 6, minWidth: 200, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  newChat: { padding: "10px 12px", fontSize: 15, borderRadius: 10, border: "none", background: "#2F6F73", color: "#FFF8EE", cursor: "pointer", fontWeight: 600, width: "100%" },
  historyNote: { margin: "4px 2px 6px", fontSize: 12, color: "#7A5C45" },
  historyItem: { display: "flex", alignItems: "center", gap: 4, borderRadius: 10, padding: "2px 4px 2px 0" },
  historyActive: { background: "#FBEBCF" },
  historyOpen: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2, background: "none", border: "none", textAlign: "left", cursor: "pointer", padding: "8px 8px", color: "#3D2B1F", fontFamily: "inherit" },
  historyTitle: { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14 },
  historyMeta: { fontSize: 11, color: "#7A5C45" },
  deleteBtn: { background: "none", border: "none", color: "#9B3D2A", cursor: "pointer", fontSize: 18, padding: "0 6px", lineHeight: 1 },
  main: { flex: "1 1 520px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: "#7A5C45", background: "#FBEBCF", borderRadius: 12, padding: "8px 12px" },
  link: { background: "none", border: "none", color: "#2F6F73", textDecoration: "underline", cursor: "pointer", fontSize: 14, padding: 0, fontWeight: 600 },
  chat: { display: "flex", flexDirection: "column", gap: 10, minHeight: 320, padding: "6px 2px" },
  userBubble: { alignSelf: "flex-end", background: "#F7DDB0", color: "#3D2B1F", padding: "9px 13px", borderRadius: "14px 14px 3px 14px", maxWidth: "80%", whiteSpace: "pre-wrap", lineHeight: 1.55, boxShadow: "0 1px 2px rgba(120,80,40,0.10)" },
  botBubble: { alignSelf: "flex-start", background: "#FFFDF8", color: "#3D2B1F", padding: "9px 13px", borderRadius: "14px 14px 14px 3px", maxWidth: "80%", whiteSpace: "pre-wrap", lineHeight: 1.6, boxShadow: "0 1px 2px rgba(120,80,40,0.10)" },
  error: { color: "#9B3D2A", fontSize: 14, background: "#FFFDF8", padding: "6px 10px", borderRadius: 8 },
  form: { display: "flex", gap: 8, alignItems: "flex-end", background: "#FBEBCF", borderRadius: 14, padding: 8 },
  textarea: { flex: 1, padding: 10, fontSize: 16, borderRadius: 10, border: "1px solid #FFFDF8", background: "#FFFDF8", fontFamily: "inherit", resize: "vertical", outline: "none", color: "#3D2B1F" },
  button: { padding: "12px 18px", fontSize: 16, borderRadius: 10, border: "none", background: "#2F6F73", color: "#FFF8EE", cursor: "pointer", fontWeight: 600 },
  count: { fontSize: 12, color: "#7A5C45", textAlign: "right", margin: 0 },
  panel: { flex: "0 1 260px", background: "#FFFDF8", borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", gap: 8, minWidth: 220, boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  panelTitle: { margin: 0, fontSize: 16, color: "#8A4B2A" },
  panelEmpty: { margin: 0, fontSize: 13, color: "#7A5C45", lineHeight: 1.5 },
  verseItem: { display: "flex", flexDirection: "column", gap: 4, textAlign: "left", padding: 10, border: "1px solid #F0DCB8", borderRadius: 10, background: "#FFF9EE", cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(61, 43, 31, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 },
  modal: { background: "#FFFDF8", borderRadius: 16, padding: 20, maxWidth: 520, width: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" },
  modalHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  close: { background: "none", border: "none", fontSize: 26, cursor: "pointer", color: "#7A5C45", lineHeight: 1 },
  modalH4: { margin: "14px 0 4px", fontSize: 14, color: "#8A4B2A" },
  modalP: { margin: 0, lineHeight: 1.7, fontSize: 15 },
  modalNote: { marginTop: 16, fontSize: 12, color: "#7A5C45" },
};
