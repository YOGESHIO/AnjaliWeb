import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { LegalPage } from "@/components/site/LegalPage";
import { CookieSettingsButton } from "@/components/site/ConsentBanner";

export const metadata: Metadata = { title: "Cookie Policy", alternates: { canonical: "/cookie-policy" } };

const ROWS = [
  ["aea_consent", "Essential", "Stores your cookie choices", "6 months"],
  ["aea_session", "Essential (admin only)", "Keeps administrators signed in", "12 hours"],
  ["aea_attr (session storage)", "Essential", "Remembers the page and campaign you arrived from, sent only if you submit a form", "Browser session"],
  ["aea_vid", "Analytics", "Pseudonymous id for counting unique visitors", "12 months"],
  ["_ga, _ga_*", "Analytics", "Google Analytics 4", "Up to 2 years"],
  ["_fbp", "Marketing", "Meta Pixel advertising measurement", "3 months"],
];

export default async function CookiePolicyPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Cookie Policy" updated="December 2026">
      <p>
        Cookies are small files stored on your device. {s.business.name} uses essential cookies to run the website and, only with your permission,
        analytics and marketing cookies. Non-essential scripts (Google Analytics, Meta Pixel) are not loaded until you consent.
      </p>
      <h2>Categories</h2>
      <ul>
        <li><strong>Essential</strong> – required for security, remembering your consent choice and form functionality. Cannot be switched off.</li>
        <li><strong>Functional</strong> – remembers optional preferences. Embedded videos load only when you press play.</li>
        <li><strong>Analytics</strong> – helps us understand how visitors use the website.</li>
        <li><strong>Marketing</strong> – measures the effectiveness of our advertising.</li>
      </ul>
      <p>
        Without analytics consent we still count basic, anonymous page views and button clicks on our own server without cookies, IP addresses or any
        identifier, so we can understand overall interest in our programs.
      </p>
      <h2>Cookies we use</h2>
      <div className="not-prose -mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-navy">
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Category</th>
              <th className="py-2 pr-3">Purpose</th>
              <th className="py-2">Duration</th>
            </tr>
          </thead>
          <tbody className="text-muted">
            {ROWS.map((r) => (
              <tr key={r[0]} className="border-b border-line/70">
                {r.map((c) => (
                  <td key={c} className="py-2 pr-3 align-top">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Changing your choice</h2>
      <p>
        You can change or withdraw consent at any time: <CookieSettingsButton className="font-semibold text-royal underline" />. Withdrawing consent
        removes analytics and marketing cookies set by this website.
      </p>
    </LegalPage>
  );
}
