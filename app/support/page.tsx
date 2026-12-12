import InfoPage, { info, SUPPORT_EMAIL } from "@/components/InfoPage";

export const metadata = { title: "Support · Geeta Marg" };

export default function Support() {
  return (
    <InfoPage active="support" title="Support">
      <h3 style={info.h3}>I can&apos;t sign in</h3>
      <p style={info.p}>Choose &quot;sign up / sign in with your email&quot; and enter the 6-digit code we email you. Check your spam folder if it hasn&apos;t arrived within a minute. You can also continue with Google.</p>
      <h3 style={info.h3}>The share button doesn&apos;t open WhatsApp or Instagram</h3>
      <p style={info.p}>Open Geeta Marg in Chrome (Android) or Safari (iPhone), or install it with the &quot;Install app&quot; button. Browsers inside other apps often block sharing.</p>
      <h3 style={info.h3}>I reached today&apos;s limit</h3>
      <p style={info.p}>Free messages reset every day. The countdown on screen shows when you can write again.</p>
      <h3 style={info.h3}>Voice isn&apos;t working</h3>
      <p style={info.p}>Allow microphone access when your browser asks. Voice works best in Chrome. Switch the voice language between English and Hindi with the small toggle.</p>
      <h3 style={info.h3}>Delete my data</h3>
      <p style={info.p}>Go to <a href="/settings" style={info.link}>Settings</a> → Delete my account. Everything is removed within 30 days.</p>
      <p style={info.note}>Still stuck? Email <a href={`mailto:${SUPPORT_EMAIL}`} style={info.link}>{SUPPORT_EMAIL}</a>.</p>
    </InfoPage>
  );
}
