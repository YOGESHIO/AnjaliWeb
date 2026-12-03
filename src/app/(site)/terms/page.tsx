import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default async function TermsPage() {
  const s = await getSettings();
  const name = s.business.name;
  return (
    <LegalPage title="Terms & Conditions" updated="December 2026">
      <p>By using this website you agree to these terms. If you do not agree, please do not use the website.</p>
      <h2>1. Services</h2>
      <p>
        {name} provides English communication, personality development and related training online and on-site. Program descriptions on this website
        are for general information. Specific schedules, fees and terms are confirmed with you before enrolment.
      </p>
      <h2>2. Free demo classes</h2>
      <p>
        Demo classes are free of charge and carry no obligation to enrol. Bookings are subject to confirmation and availability. You can reschedule or
        cancel using the link in your confirmation email. We may need to reschedule in exceptional circumstances and will inform you promptly.
      </p>
      <h2>3. No guaranteed results</h2>
      <p>
        Learning outcomes depend on individual effort, practice and participation. We do not guarantee specific results such as fluency levels, job
        offers, exam scores or promotions.
      </p>
      <h2>4. Minors</h2>
      <p>Enquiries and bookings for students under 18 must be made by a parent or legal guardian.</p>
      <h2>5. Acceptable use</h2>
      <p>You agree not to misuse the website, submit false information, attempt to gain unauthorised access, or send spam.</p>
      <h2>6. Intellectual property</h2>
      <p>All content on this website, including text, images, videos and logos, belongs to {name} or its licensors and may not be reused without permission.</p>
      <h2>7. Limitation of liability</h2>
      <p>To the extent permitted by law, {name} is not liable for indirect or consequential losses arising from use of the website.</p>
      <h2>8. Governing law</h2>
      <p>These terms are governed by the laws of India. Courts in {s.business.city}, {s.business.region} have jurisdiction.</p>
      <p><em>These terms are provided as a template and should be reviewed by a qualified legal professional before publication.</em></p>
    </LegalPage>
  );
}
