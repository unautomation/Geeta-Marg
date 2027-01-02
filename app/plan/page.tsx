"use client";
// Your Plan: current plan plus every option (Premium, 21-day and 90-day courses).
import { useEffect, useState, type CSSProperties } from "react";
import SiteHeader from "@/components/SiteHeader";
import { getLangClient, type Lang } from "@/lib/i18n";
import { usePlan } from "@/lib/usePlan";

type Opt = { id: string; name: [string, string]; price: [string, string]; points: [string[], string[]]; badge?: [string, string]; soon?: boolean; note?: [string, string] };

const OPTIONS: Opt[] = [
  {
    id: "free",
    name: ["Free", "फ़्री"],
    price: ["₹0", "₹0"],
    points: [
      ["12 messages a day with any guide", "Verse of the day + Status/Story sharing", "Learn Gita cards", "Shows ads"],
      ["किसी भी मार्गदर्शक से रोज़ 12 संदेश", "आज का श्लोक + स्टेटस/स्टोरी शेयर", "गीता सीखें कार्ड", "विज्ञापन दिखते हैं"],
    ],
  },
  {
    id: "premium",
    name: ["Premium", "प्रीमियम"],
    price: ["₹100 / month", "₹100 / माह"],
    badge: ["Most popular", "सबसे लोकप्रिय"],
    points: [
      ["Unlimited chat with all four guides", "No ads anywhere: chat, Learn Gita, verse cards", "Everything in Free"],
      ["चारों मार्गदर्शकों से असीमित बातचीत", "कहीं कोई विज्ञापन नहीं: चैट, गीता सीखें, श्लोक कार्ड", "फ़्री की सारी सुविधाएँ"],
    ],
    note: ["Courses (21-day and 90-day) are bought separately.", "कोर्स (21 दिन और 90 दिन) अलग से खरीदे जाते हैं।"],
  },
  {
    id: "c21",
    name: ["21-Day Habit Build with Geeta", "गीता के साथ 21 दिन की आदत साधना"],
    price: ["₹99 · Day 1 free", "₹99 · पहला दिन मुफ़्त"],
    soon: true,
    points: [
      ["Build one good habit in 21 days, 5–7 minutes a day", "Daily shloka, one idea, one small practice, a check-in", "Tools: habit grid, frog finder, priority matrix", "Week 1 awareness · Week 2 discipline · Week 3 steadiness"],
      ["21 दिनों में एक अच्छी आदत, रोज़ 5–7 मिनट", "रोज़ एक श्लोक, एक विचार, एक छोटा अभ्यास, एक चेक-इन", "साधन: आदत ग्रिड, सबसे कठिन काम पहले, प्राथमिकता तालिका", "पहला सप्ताह जागरूकता · दूसरा अनुशासन · तीसरा स्थिरता"],
    ],
  },
  {
    id: "c90",
    name: ["90-Day Lifestyle Build with Geeta", "गीता के साथ 90 दिन की जीवनशैली साधना"],
    price: ["Price at launch", "कीमत लॉन्च पर"],
    soon: true,
    points: [
      ["Reshape body, work and relationships in 90 days", "Days 1–30 body · 31–60 mind and work · 61–90 heart and relationships", "Weekly reviews and monthly milestone cards"],
      ["90 दिनों में शरीर, काम और रिश्तों को नया रूप", "दिन 1–30 शरीर · 31–60 मन और काम · 61–90 हृदय और रिश्ते", "साप्ताहिक समीक्षा और मासिक उपलब्धि कार्ड"],
    ],
  },
];

export default function PlanPage() {
  const [lang, setLang] = useState<Lang>("en");
  const { plan, signedIn } = usePlan();
  useEffect(() => setLang(getLangClient()), []);
  const L = lang === "hi" ? 1 : 0;
  const current = plan === "premium" || plan === "pro" ? "premium" : "free";

  return (
    <main style={s.page}>
      <SiteHeader active="plan" lang={lang} />
      <section style={s.current}>
        {L ? "आपका मौजूदा प्लान:" : "Your current plan:"} <strong>{current === "premium" ? (L ? "प्रीमियम" : "Premium") : L ? "फ़्री" : "Free"}</strong>
        {!signedIn && <span style={{ fontSize: 12 }}> · {L ? "प्लान देखने के लिए साइन इन करें" : "sign in to see your plan"}</span>}
      </section>
      {OPTIONS.map((o) => {
        const isCur = o.id === current;
        return (
          <section key={o.id} style={{ ...s.card, ...(isCur ? s.cardCur : {}), ...(o.id === "premium" ? s.cardPrem : {}) }}>
            <div style={s.head}>
              <h2 style={s.h2}>{o.name[L]}</h2>
              {o.badge && <span style={s.badge}>{o.badge[L]}</span>}
              {o.soon && <span style={s.soon}>{L ? "जल्द आ रहा है" : "Coming soon"}</span>}
              {isCur && <span style={s.cur}>{L ? "मौजूदा" : "Current"}</span>}
            </div>
            <div style={s.price}>{o.price[L]}</div>
            <ul style={s.ul}>{o.points[L].map((p) => <li key={p}>{p}</li>)}</ul>
            {o.note && <p style={s.note}>{o.note[L]}</p>}
            {o.id === "premium" && !isCur && (
              <button style={s.btn} disabled>{L ? "अपग्रेड करें · भुगतान जल्द शुरू" : "Upgrade · payments launching soon"}</button>
            )}
            {o.soon && <button style={{ ...s.btn, background: "#C9A46A" }} disabled>{L ? "लॉन्च पर सूचना पाएँ" : "Notify me at launch"}</button>}
          </section>
        );
      })}
      <p style={{ ...s.card, margin: 0, borderColor: "#F2A33A", lineHeight: 1.6 }}><span><b>{L ? "कोई छुपा शुल्क नहीं।" : "No surprise charges."}</b> {L ? "कोई ऐसा ट्रायल नहीं जो अपने-आप भुगतान में बदल जाए। आप ख़ुद योजना चुनेंगे, तभी भुगतान होगा।" : "No trial that quietly turns into a payment. You pay only when you choose a plan yourself."}</span></p>
    </main>
  );
}

const s: Record<string, CSSProperties> = {
  page: { maxWidth: 760, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, sans-serif", color: "#3D2B1F", background: "#FFF4E3", minHeight: "100dvh", display: "flex", flexDirection: "column", gap: 12 },
  current: { background: "#FBEBCF", borderRadius: 12, padding: "10px 14px", fontSize: 15 },
  card: { background: "#FFFDF8", borderRadius: 14, padding: "14px 18px", border: "1px solid #F0DCB8", boxShadow: "0 1px 3px rgba(120,80,40,0.10)" },
  cardCur: { borderColor: "#2F6F73", borderWidth: 2 },
  cardPrem: { background: "linear-gradient(160deg,#FFFDF8,#FFF1D6)" },
  head: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  h2: { margin: 0, fontSize: 18, color: "#8A4B2A", fontFamily: "Georgia, serif" },
  badge: { fontSize: 11, background: "#8A4B2A", color: "#FFF8EE", borderRadius: 999, padding: "2px 8px" },
  soon: { fontSize: 11, background: "#C9A46A", color: "#3D2B1F", borderRadius: 999, padding: "2px 8px" },
  cur: { fontSize: 11, background: "#2F6F73", color: "#FFF8EE", borderRadius: 999, padding: "2px 8px" },
  price: { fontSize: 20, fontWeight: 700, color: "#2F6F73", margin: "6px 0" },
  ul: { margin: "4px 0 8px", paddingLeft: 20, lineHeight: 1.7, fontSize: 14.5 },
  note: { fontSize: 12.5, color: "#7A5C45", margin: "0 0 8px" },
  btn: { width: "100%", padding: "11px", fontSize: 15, borderRadius: 10, border: "none", background: "#2F6F73", color: "#FFF8EE", fontWeight: 700, opacity: 0.85 },
};
