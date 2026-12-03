import type { Metadata } from "next";
import { Award, BadgeCheck, GraduationCap } from "lucide-react";
import { getBlock } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { MediaFrame } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/Section";
import { VideoEmbed } from "@/components/ui/VideoEmbed";
import { CtaBand } from "@/components/site/Sections";
import { JsonLd } from "@/components/site/JsonLd";
import { siteUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Anjali – English Communication & Personality Development Trainer",
  description:
    "Meet Anjali, an English communication and personality development trainer with 10+ years of experience helping students, professionals and organisations communicate confidently.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const [about, settings] = await Promise.all([getBlock("about"), getSettings()]);
  const name = settings.business.founderName;
  const lists = [
    { title: "Qualifications", icon: GraduationCap, items: about.qualifications },
    { title: "Certifications", icon: BadgeCheck, items: about.certifications },
    { title: "Achievements", icon: Award, items: about.achievements },
  ].filter((l) => l.items.length > 0);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name,
          jobTitle: "English Communication & Personality Development Trainer",
          worksFor: { "@type": "EducationalOrganization", name: settings.business.name, url: siteUrl() },
          address: { "@type": "PostalAddress", addressLocality: settings.business.city, addressCountry: "IN" },
        }}
      />
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-grain absolute inset-0 opacity-60" aria-hidden />
        <div className="container-page relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="relative mx-auto w-full max-w-sm animate-fade-up lg:max-w-none">
            <div className="absolute -inset-3 -rotate-2 rounded-[2rem] border border-gold/40" aria-hidden />
            <MediaFrame src={about.portraitUrl} alt={`${name}, trainer`} label={`Portrait of ${name}`} portrait priority className="aspect-[4/5] rounded-[1.75rem] shadow-lift" />
          </div>
          <div className="animate-fade-up [animation-delay:100ms]">
            <p className="eyebrow">About {name}</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] sm:text-5xl">{about.headline}</h1>
            <p className="mt-6 text-lg leading-relaxed text-muted">{about.intro}</p>
            <dl className="mt-8 grid grid-cols-2 gap-4 sm:max-w-md">
              <div className="rounded-2xl border border-line bg-white p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">Experience</dt>
                <dd className="mt-1 font-display text-3xl font-semibold text-navy">{settings.business.yearsExperience} yrs</dd>
              </div>
              <div className="rounded-2xl border border-line bg-white p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">Training</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-navy">Online & On-site</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <Reveal>
          <SectionHeading eyebrow="Story" title={`${name}'s journey`} />
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted">{about.story}</p>
          <h3 className="mt-10 text-2xl font-semibold">Teaching philosophy</h3>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{about.philosophy}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <VideoEmbed url={about.videoUrl} title={`Introduction from ${name}`} />
        </Reveal>
      </section>

      <section className="bg-sand/60 py-16 lg:py-24">
        <div className="container-page">
          <SectionHeading eyebrow="Methodology" title="How training works" align="center" />
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {about.methodology.map((m, i) => (
              <Reveal as="li" key={m.title} delay={i * 0.06} className="card p-6">
                <span className="font-display text-3xl font-semibold text-gold-700">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-xl font-semibold">{m.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{m.description}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {lists.length > 0 && (
        <section className="container-page py-16 lg:py-24">
          <SectionHeading eyebrow="Credentials" title="Qualifications & achievements" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {lists.map(({ title, icon: Icon, items }) => (
              <Reveal key={title} className="card p-6">
                <Icon className="h-7 w-7 text-gold-700" aria-hidden />
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <ul className="mt-3 space-y-2 text-[0.95rem] text-muted">
                  {items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden /> {it}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <CtaBand title={`Learn with ${name}`} text="Start with a free, no-obligation demo class." />
    </>
  );
}
