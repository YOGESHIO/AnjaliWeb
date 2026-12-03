import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy-policy" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  const name = s.business.name;
  const contact = s.contact.email ? <a href={`mailto:${s.contact.email}`}>{s.contact.email}</a> : <Link href="/contact">our contact page</Link>;
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>
        This Privacy Policy explains how {name} (&quot;we&quot;, &quot;us&quot;), based in {s.business.city}, {s.business.region}, India, collects and uses
        personal data when you use this website. We process personal data in accordance with India&apos;s Digital Personal Data Protection Act, 2023
        (DPDP Act) and, where applicable, the EU/UK General Data Protection Regulation (GDPR).
      </p>
      <h2>1. Data we collect</h2>
      <ul>
        <li><strong>Information you submit:</strong> name, phone number, email address, country, program of interest, preferred mode and time, and any message you write when you send an enquiry or book a demo.</li>
        <li><strong>Students under 18:</strong> the student&apos;s name and class, and the parent or guardian&apos;s name and contact details. Enquiries for minors must be made by a parent or guardian.</li>
        <li><strong>Corporate enquiries:</strong> company name, designation, business email and training requirements.</li>
        <li><strong>Website usage:</strong> pages visited, buttons clicked, approximate country (from our hosting provider), device type and referring website. We do not store IP addresses in our analytics. A pseudonymous visitor identifier is used only if you accept analytics cookies.</li>
      </ul>
      <p>We only collect contact details that you voluntarily provide. We do not use device fingerprinting or buy personal data.</p>
      <h2>2. Why we use your data</h2>
      <ul>
        <li>To respond to your enquiry, arrange and manage your free demo class, and provide training you request (legal basis: your consent and steps prior to a contract).</li>
        <li>To send booking confirmations and service messages related to your enquiry.</li>
        <li>To send occasional updates about programs, only if you opted in (you can opt out at any time).</li>
        <li>To understand how the website is used and improve it (only with your consent for analytics cookies).</li>
        <li>To keep the website secure and prevent spam and abuse (legitimate interest).</li>
      </ul>
      <h2>3. Sharing</h2>
      <p>
        We do not sell your personal data. We share it only with service providers who help us operate the website and communicate with you (for
        example hosting, email delivery, WhatsApp Business messaging and – if you consent – Google Analytics and Meta). These providers process data on
        our instructions. Some providers may process data outside India; where required we rely on appropriate safeguards.
      </p>
      <h2>4. Retention</h2>
      <p>
        Enquiry and booking records are kept for up to {s.privacy.leadRetentionMonths} months after our last interaction, unless you become a student or
        we are required to keep them longer by law. Website analytics events are kept for up to {s.privacy.eventRetentionMonths} months. Data is then
        deleted or anonymised.
      </p>
      <h2>5. Security</h2>
      <p>
        We use HTTPS encryption, access-controlled admin accounts with hashed passwords, audit logs and spam protection. Only authorised staff can
        access enquiry records.
      </p>
      <h2>6. Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, update or erase your personal data, withdraw consent, object to or
        restrict processing, data portability, and to nominate a person to exercise your rights. To exercise any right, contact us at {contact}. You may
        also lodge a complaint with the Data Protection Board of India or your local supervisory authority.
      </p>
      <h2>7. Cookies</h2>
      <p>
        See our <Link href="/cookie-policy">Cookie Policy</Link> for details. You can change your cookie choices at any time using the &quot;Cookie
        settings&quot; link in the footer.
      </p>
      <h2>8. Contact / Grievance Officer</h2>
      <p>
        For privacy questions or grievances, please contact {name} at {contact}. We aim to respond within 30 days.
      </p>
      <h2>9. Changes</h2>
      <p>We may update this policy from time to time. The &quot;Last updated&quot; date shows when it last changed.</p>
      <p><em>This policy is provided as a template and should be reviewed by a qualified legal professional before publication.</em></p>
    </LegalPage>
  );
}
