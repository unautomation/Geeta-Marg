"use client";
import InfoPage, { info, SUPPORT_EMAIL } from "@/components/InfoPage";

export default function Page() {
  void SUPPORT_EMAIL;
  return (
    <InfoPage
      active="contact"
      title={["Contact us", "संपर्क करें"]}
      en={<>
      <p style={info.p}>Email: <a href={`mailto:${SUPPORT_EMAIL}`} style={info.link}>{SUPPORT_EMAIL}</a></p>
      <p style={info.p}>We reply within 2 working days.</p>
      <ul style={info.ul}>
        <li>For privacy or data requests, write &quot;Privacy&quot; in the subject line.</li>
        <li>For partnerships or feedback, write &quot;Hello&quot; in the subject line.</li>
      </ul>
      <p><a href="/legal" style={info.link}>Privacy Policy, Terms and Refund Policy</a></p>
      </>}
      hi={<>
        <p style={info.p}>ईमेल: <a href={`mailto:${SUPPORT_EMAIL}`} style={info.link}>{SUPPORT_EMAIL}</a></p>
        <p style={info.p}>हम 2 कार्यदिवसों में जवाब देते हैं।</p>
        <ul style={info.ul}>
          <li>गोपनीयता या डेटा से जुड़े अनुरोध के लिए विषय में &quot;Privacy&quot; लिखें।</li>
          <li>साझेदारी या सुझाव के लिए विषय में &quot;Hello&quot; लिखें।</li>
        </ul>
        <p><a href="/legal" style={info.link}>गोपनीयता नीति, शर्तें और रिफ़ंड नीति</a></p>
      </>}
    />
  );
}
