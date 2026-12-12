import InfoPage, { info, serverLang } from "@/components/InfoPage";

export const metadata = { title: "About · Geeta Marg" };
export const dynamic = "force-dynamic";

export default function About() {
  const lang = serverLang();
  if (lang === "hi") {
    return (
      <InfoPage active="about" title="गीता मार्ग के बारे में" lang="hi">
        <p style={info.p}>गीता मार्ग एक शांत जगह है जहाँ आप अपने मन की बात कह सकते हैं: काम, परिवार, परीक्षा, क्रोध, डर, कोई नुकसान या कोई कठिन फ़ैसला। आप एक मार्गदर्शक चुनते हैं, अपनी स्थिति बताते हैं, और भगवद्गीता पर आधारित साफ़, व्यावहारिक दिशा पाते हैं, उस अध्याय और श्लोक के साथ जिससे वह आती है।</p>
        <ul style={info.ul}>
          <li><strong>पहले दिशा:</strong> लंबे उपदेश नहीं, आज ही उठाए जा सकने वाले छोटे व्यावहारिक कदम।</li>
          <li><strong>गीता पर आधारित:</strong> जवाब उन श्लोकों की ओर इशारा करते हैं जिन पर वे आधारित हैं।</li>
          <li><strong>आपकी भाषा:</strong> हिंदी, हिंग्लिश या अंग्रेज़ी में लिखें, जवाब उसी भाषा में मिलेगा।</li>
          <li><strong>आवाज़:</strong> बिना हाथ लगाए बात करें और जवाब सुनें।</li>
          <li><strong>आज का श्लोक:</strong> हर दिन सबके लिए एक श्लोक, स्टेटस या स्टोरी पर शेयर करने के लिए तैयार।</li>
          <li><strong>गीता सीखें:</strong> कार्ड पलटते हुए श्लोक और उनके अर्थ सीखें।</li>
        </ul>
        <h2 style={info.h2}>हमारे बारे में</h2>
        <p style={info.p}>गीता मार्ग को दिल्ली की एक छोटी टीम, UN Automation ने बनाया है। गीता में रोज़ की लगभग हर उलझन का उत्तर है, पर ज़्यादातर लोग उसे अपनी स्थिति से जोड़कर कभी पढ़ नहीं पाते। हमारा लक्ष्य सरल है: यह ज्ञान एक मिनट में, किसी भी फ़ोन पर, उस भाषा में पहुँचाना जिसमें आप सोचते हैं।</p>
        <p style={info.note}>गीता मार्ग एक AI मार्गदर्शक है। यह पुजारी, डॉक्टर, वकील या काउंसलर नहीं है, और इससे गलती हो सकती है। आपातकाल में 112 पर कॉल करें; मानसिक स्वास्थ्य सहायता के लिए टेली-मानस 14416 पर कॉल करें।</p>
        <p><a href="/" style={info.link}>मुफ़्त साइन अप करें और बात शुरू करें →</a></p>
      </InfoPage>
    );
  }
  return (
    <InfoPage active="about" title="About Geeta Marg">
      <p style={info.p}>Geeta Marg is a calm place to talk through what is on your mind: work, family, exams, anger, fear, loss or a hard choice. You pick a guide, share your situation, and get clear, practical direction rooted in the Bhagavad Gita, with the chapter and verse it comes from.</p>
      <ul style={info.ul}>
        <li><strong>Direction first:</strong> short, practical steps you can act on today, not long lectures.</li>
        <li><strong>Grounded in the Gita:</strong> answers point to the verses they draw on, so you can read them yourself.</li>
        <li><strong>Your language:</strong> write in English, Hindi or Hinglish and the guide replies in the same.</li>
        <li><strong>Voice:</strong> talk hands-free and listen to replies.</li>
        <li><strong>Verse of the day:</strong> one verse for everyone each day, ready to share to your Status or Story.</li>
        <li><strong>Learn Gita:</strong> swipe through cards to learn verses and their meaning.</li>
      </ul>
      <h2 style={info.h2}>About us</h2>
      <p style={info.p}>Geeta Marg is built by UN Automation, a small team in Delhi. The Gita has an answer for almost every everyday struggle, but most people never get to read it in a way that speaks to their own situation. Our aim is simple: make that wisdom reachable in a minute, on any phone, in the language you think in.</p>
      <p style={info.note}>Geeta Marg is an AI guide. It is not a priest, doctor, lawyer or counsellor, and it can make mistakes. In an emergency call 112; for mental health support call Tele-MANAS on 14416.</p>
      <p><a href="/" style={info.link}>Sign up free and start talking →</a></p>
    </InfoPage>
  );
}
