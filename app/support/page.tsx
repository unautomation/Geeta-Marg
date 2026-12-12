import InfoPage, { info, SUPPORT_EMAIL, serverLang } from "@/components/InfoPage";

export const metadata = { title: "Support · Geeta Marg" };
export const dynamic = "force-dynamic";

export default function Support() {
  if (serverLang() === "hi") {
    return (
      <InfoPage active="support" title="सहायता" lang="hi">
        <h3 style={info.h3}>साइन इन नहीं हो रहा</h3>
        <p style={info.p}>&quot;ईमेल से साइन अप / साइन इन&quot; चुनें और ईमेल पर आया 6 अंकों का कोड डालें। एक मिनट में न आए तो स्पैम फ़ोल्डर देखें। आप Google से भी जारी रख सकते हैं।</p>
        <h3 style={info.h3}>शेयर बटन WhatsApp या Instagram नहीं खोल रहा</h3>
        <p style={info.p}>गीता मार्ग को Chrome (Android) या Safari (iPhone) में खोलें, या &quot;Install app&quot; बटन से इंस्टॉल करें। दूसरे ऐप्स के अंदर खुलने वाले ब्राउज़र अक्सर शेयरिंग रोक देते हैं।</p>
        <h3 style={info.h3}>आज की सीमा पूरी हो गई</h3>
        <p style={info.p}>मुफ़्त संदेश हर दिन फिर से मिलते हैं। स्क्रीन पर टाइमर बताता है कि आप कब फिर लिख सकते हैं।</p>
        <h3 style={info.h3}>आवाज़ काम नहीं कर रही</h3>
        <p style={info.p}>ब्राउज़र पूछे तो माइक्रोफ़ोन की अनुमति दें। आवाज़ Chrome में सबसे अच्छी चलती है। छोटे टॉगल से भाषा अंग्रेज़ी या हिंदी चुनें।</p>
        <h3 style={info.h3}>मेरा डेटा हटाएँ</h3>
        <p style={info.p}><a href="/settings" style={info.link}>सेटिंग्स</a> → Delete my account। सब कुछ 30 दिनों में हटा दिया जाता है।</p>
        <p style={info.note}>फिर भी दिक्कत है? ईमेल करें: <a href={`mailto:${SUPPORT_EMAIL}`} style={info.link}>{SUPPORT_EMAIL}</a></p>
      </InfoPage>
    );
  }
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
