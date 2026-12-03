import type { Settings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // Escape "<" to prevent breaking out of the script tag
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\u003c") }} />;
}

export function organizationJsonLd(s: Settings) {
  const sameAs = Object.values(s.social).filter((u) => typeof u === "string" && /^https?:\/\//.test(u));
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": siteUrl("/#organization"),
    name: s.business.name,
    url: siteUrl(),
    description: s.seo.defaultDescription,
    logo: s.business.logoUrl ? siteUrl(s.business.logoUrl) : siteUrl("/icon.svg"),
    founder: { "@type": "Person", name: s.business.founderName, jobTitle: "English Communication & Personality Development Trainer" },
    address: {
      "@type": "PostalAddress",
      addressLocality: s.business.city,
      addressRegion: s.business.region,
      addressCountry: s.business.countryCode,
      ...(s.business.showAddress && s.business.addressLine ? { streetAddress: s.business.addressLine, postalCode: s.business.postalCode } : {}),
    },
    areaServed: ["IN", "Worldwide"],
    ...(s.contact.phone ? { telephone: s.contact.phone } : {}),
    ...(s.contact.email ? { email: s.contact.email } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function courseJsonLd(s: Settings, c: { title: string; summary: string; slug: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: c.summary,
    url: siteUrl(`/programs/${c.slug}`),
    provider: { "@type": "EducationalOrganization", name: s.business.name, sameAs: siteUrl() },
    inLanguage: "en",
    hasCourseInstance: [
      { "@type": "CourseInstance", courseMode: "Online" },
      { "@type": "CourseInstance", courseMode: "Onsite", location: { "@type": "Place", name: `Client's location – based in ${s.business.city}, ${s.business.region}` } },
    ],
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: siteUrl(it.path) })),
  };
}
