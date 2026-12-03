import { getSettings, publicSettings } from "@/lib/settings";
import { getActiveCourses } from "@/lib/public-data";
import { SiteProvider } from "@/components/site/SiteProvider";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FloatingActions } from "@/components/site/FloatingActions";
import { ConsentBanner } from "@/components/site/ConsentBanner";
import { ThirdPartyScripts } from "@/components/site/ThirdPartyScripts";
import { PageViewTracker } from "@/components/site/Tracking";
import { JsonLd, organizationJsonLd } from "@/components/site/JsonLd";

export const dynamic = "force-dynamic";

const HEX = /^#[0-9a-fA-F]{6}$/;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, courses] = await Promise.all([getSettings(), getActiveCourses()]);
  const nav = courses.map((c) => ({ slug: c.slug, title: c.shortTitle || c.title, tagline: c.tagline }));
  const b = settings.branding;
  const brandVars = [
    HEX.test(b.navy) && `--color-navy:${b.navy}`,
    HEX.test(b.royal) && `--color-royal:${b.royal}`,
    HEX.test(b.warmWhite) && `--color-cream:${b.warmWhite}`,
    HEX.test(b.gold) && `--color-gold:${b.gold}`,
    HEX.test(b.ink) && `--color-ink:${b.ink}`,
  ]
    .filter(Boolean)
    .join(";");

  return (
    <SiteProvider settings={publicSettings(settings)}>
      {brandVars && <style>{`:root{${brandVars}}`}</style>}
      <JsonLd data={organizationJsonLd(settings)} />
      <Header courses={nav} />
      <main id="main">{children}</main>
      <Footer settings={settings} courses={nav} />
      <FloatingActions courses={nav} />
      <ConsentBanner />
      <ThirdPartyScripts />
      <PageViewTracker />
    </SiteProvider>
  );
}
