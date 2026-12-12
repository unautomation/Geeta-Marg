import InfoPage, { info } from "@/components/InfoPage";

export const metadata = { title: "About · Geeta Marg" };

export default function About() {
  return (
    <InfoPage active="about" title="About Geeta Marg">
      <p style={info.p}>Geeta Marg is a calm place to talk through what is on your mind: work, family, exams, anger, fear, loss or a hard choice. You pick a guide, share your situation, and get clear, practical direction rooted in the Bhagavad Gita, with the chapter and verse it comes from.</p>
      <ul style={info.ul}>
        <li><strong>Direction first:</strong> short, practical steps you can act on today, not long lectures.</li>
        <li><strong>Grounded in the Gita:</strong> answers point to the verses they draw on, so you can read them yourself.</li>
        <li><strong>Your language:</strong> write in English, Hindi or Hinglish and the guide replies in the same.</li>
        <li><strong>Voice:</strong> talk hands-free and listen to replies.</li>
        <li><strong>Verse of the day:</strong> one verse for everyone each day, ready to share to your Status or Story.</li>
      </ul>
      <h2 style={info.h2}>About us</h2>
      <p style={info.p}>Geeta Marg is built by UN Automation, a small team in Delhi. The Gita has an answer for almost every everyday struggle, but most people never get to read it in a way that speaks to their own situation. Our aim is simple: make that wisdom reachable in a minute, on any phone, in the language you think in.</p>
      <p style={info.note}>Geeta Marg is an AI guide. It is not a priest, doctor, lawyer or counsellor, and it can make mistakes. In an emergency call 112; for mental health support call Tele-MANAS on 14416.</p>
      <p><a href="/" style={info.link}>Sign up free and start talking →</a></p>
    </InfoPage>
  );
}
