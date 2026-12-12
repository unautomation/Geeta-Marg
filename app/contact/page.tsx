import InfoPage, { info, SUPPORT_EMAIL } from "@/components/InfoPage";

export const metadata = { title: "Contact · Geeta Marg" };

export default function Contact() {
  return (
    <InfoPage active="contact" title="Contact us">
      <p style={info.p}>Email: <a href={`mailto:${SUPPORT_EMAIL}`} style={info.link}>{SUPPORT_EMAIL}</a></p>
      <p style={info.p}>We reply within 2 working days.</p>
      <ul style={info.ul}>
        <li>For privacy or data requests, write &quot;Privacy&quot; in the subject line.</li>
        <li>For partnerships or feedback, write &quot;Hello&quot; in the subject line.</li>
      </ul>
      <p><a href="/legal" style={info.link}>Privacy Policy, Terms and Refund Policy</a></p>
    </InfoPage>
  );
}
