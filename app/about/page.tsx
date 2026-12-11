import type { CSSProperties } from "react";

export const metadata = { title: "About Geeta Marg · Support · Contact" };

const SUPPORT = "unautomation.ops@gmail.com";

export default function About() {
  return (
    <main style={s.page}>
      <a href="/" style={s.back}>← Back to Geeta Marg</a>
      <div style={s.hero}>
        <img src="/icon-192.png" alt="" style={{ width: 72, height: 72, borderRadius: 18 }} />
        <h1 style={s.h1}>Geeta Marg</h1>
        <p style={s.tag}>Life guidance from the Bhagavad Gita, in Hindi, Hinglish or English.</p>
      </div>

      <section style={s.card} id="about">
        <h2 style={s.h2}>What Geeta Marg is</h2>
        <p>Geeta Marg is a calm place to talk through what is on your mind: work, family, exams, anger, fear, loss or a hard choice. You pick a guide, share your situation, and get clear, practical direction rooted in the Bhagavad Gita, with the chapter and verse it comes from.</p>
        <ul style={s.ul}>
          <li><strong>Direction first:</strong> short, practical steps you can act on today, not long lectures.</li>
          <li><strong>Grounded in the Gita:</strong> every answer points to the verses it draws on, so you can read them yourself.</li>
          <li><strong>Your language:</strong> write in Hindi, Hinglish or English and the guide replies in the same.</li>
          <li><strong>Voice:</strong> talk hands-free and listen to replies.</li>
          <li><strong>Verse of the day:</strong> one verse for everyone each day, ready to share to your Status or Story.</li>
        </ul>
        <p style={s.note}>Geeta Marg is an AI guide. It is not a priest, doctor, lawyer or counsellor, and it can make mistakes. If you are in danger or crisis, please call 112 or Tele-MANAS at 14416.</p>
      </section>

      <section style={s.card} id="us">
        <h2 style={s.h2}>About us</h2>
        <p>Geeta Marg is built by UN Automation, a small team in Delhi. We started it because the Gita has an answer for almost every everyday struggle, but most people never get to read it in a way that speaks to their own situation. Our aim is simple: make that wisdom reachable in a minute, on any phone, in the language you think in.</p>
      </section>

      <section style={s.card} id="support">
        <h2 style={s.h2}>Support</h2>
        <ul style={s.ul}>
          <li><strong>Can't sign in?</strong> Use "sign up / sign in with your email" and enter the 6-digit code we send. Check your spam folder if it hasn't arrived in a minute.</li>
          <li><strong>Share button not opening WhatsApp or Instagram?</strong> Open Geeta Marg in Chrome (Android) or Safari (iPhone), or install it from the "Install app" button. Browsers inside other apps often block sharing.</li>
          <li><strong>Reached today's limit?</strong> Free messages reset every day; the countdown shows when.</li>
          <li><strong>Delete your data:</strong> go to Settings → Delete my account. Everything is removed.</li>
        </ul>
      </section>

      <section style={s.card} id="contact">
        <h2 style={s.h2}>Contact us</h2>
        <p>Email: <a href={`mailto:${SUPPORT}`} style={s.link}>{SUPPORT}</a></p>
        <p>We reply within 2 working days. For privacy requests, write "Privacy" in the subject line.</p>
        <p><a href="/legal" style={s.link}>Privacy Policy, Terms and Refund Policy</a></p>
      </section>
    </main>
  );
}

const s: Record<string, CSSProperties> = {
  page: { maxWidth: 760, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100vh", display: "flex", flexDirection: "column", gap: 14, lineHeight: 1.65 },
  back: { color: "#2F6F73", fontWeight: 600, textDecoration: "none", fontSize: 14 },
  hero: { background: "#2F6F73", color: "#FFF8EE", borderRadius: 16, padding: "24px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 },
  h1: { margin: 0, fontSize: 28, fontFamily: "Georgia, serif" },
  tag: { margin: 0, color: "#CFE6E4" },
  card: { background: "#FFFDF8", borderRadius: 14, padding: "14px 18px", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  h2: { margin: "0 0 6px", fontSize: 19, color: "#8A4B2A" },
  ul: { paddingLeft: 20, margin: "6px 0" },
  note: { fontSize: 13, color: "#7A5C45" },
  link: { color: "#2F6F73", fontWeight: 600 },
};
