import Link from "next/link";
import { ArrowRight, CalendarCheck, CheckCircle2, Globe2, MapPin, MessageCircle, PlayCircle, Award } from "lucide-react";
import { getBlock } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { getActiveCourses, getFaqs, getTestimonials } from "@/lib/public-data";
import { whatsappLink } from "@/lib/whatsapp";
import { MediaFrame } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/Section";
import { VideoEmbed } from "@/components/ui/VideoEmbed";
import { FaqList } from "@/components/ui/Faq";
import { TrackedLink } from "@/components/site/Tracking";
import { CtaBand, ProgramCard, TestimonialCard } from "@/components/site/Sections";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { JsonLd, faqJsonLd } from "@/components/site/JsonLd";

export default async function HomePage() {
  const [settings, hero, trust, why, process, finalCta, about, courses, testimonials, faqs] = await Promise.all([
    getSettings(),
    getBlock("home.hero"),
    getBlock("home.trust"),
    getBlock("home.why"),
    getBlock("home.process"),
    getBlock("home.finalCta"),
    getBlock("about"),
    getActiveCourses(),
    getTestimonials(),
    getFaqs("general"),
  ]);
  const wa = whatsappLink(settings.contact.whatsapp, settings.contact.whatsappDefaultMessage);
  const homeCourses = courses.filter((c) => c.showOnHome);
  const courseOptions = courses.map((c) => ({ slug: c.slug, title: c.title }));
  const founder = settings.business.founderName;

  return (
    <>
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}

      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="bg-grain absolute inset-0 opacity-70" aria-hidden />
        <div className="absolute -right-40 top-10 hidden h-[36rem] w-[36rem] rounded-full bg-gradient-to-br from-sand to-transparent lg:block" aria-hidden />
        <div className="container-page relative grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pb-24 lg:pt-16">
          <div className="animate-fade-up">
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1 className="mt-5 text-[2.6rem] font-semibold leading-[1.04] sm:text-6xl lg:text-[4.1rem]">{hero.headline}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{hero.subheadline}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <TrackedLink href="/book-demo" event="CTA_CLICK" label="hero-book-demo" className="btn btn-primary !px-6">
                <CalendarCheck className="h-5 w-5" /> {hero.primaryCta}
              </TrackedLink>
              <Link href="/programs" className="btn btn-outline !px-6">
                {hero.secondaryCta} <ArrowRight className="h-4 w-4" />
              </Link>
              <TrackedLink
                href={wa ?? "/contact"}
                event={wa ? "WHATSAPP_CLICK" : "CTA_CLICK"}
                label="hero-talk"
                className="btn !px-4 text-navy hover:text-royal"
              >
                <MessageCircle className="h-5 w-5" /> {hero.tertiaryCta}
              </TrackedLink>
            </div>

            <ul className="mt-10 grid gap-3 text-sm sm:grid-cols-3">
              {[
                { icon: Globe2, title: "Live Online", text: hero.audienceNote },
                { icon: MapPin, title: "Offline & On-Site", text: `Based in ${settings.business.city} · on-site anywhere on request` },
                { icon: Award, title: `${settings.business.yearsExperience} Years`, text: "Training experience" },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3 rounded-xl border border-line bg-white/70 p-3.5 backdrop-blur">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden />
                  <span>
                    <span className="block font-bold text-navy">{title}</span>
                    <span className="block text-muted">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:150ms] lg:max-w-none">
            <div className="absolute -inset-3 rotate-2 rounded-[2rem] border border-gold/40" aria-hidden />
            <MediaFrame
              src={hero.portraitUrl}
              alt={`${founder}, English communication and personality development trainer`}
              label={`Portrait of ${founder}`}
              portrait
              priority
              className="aspect-[4/5] rounded-[1.75rem] shadow-lift"
              sizes="(min-width: 1024px) 38vw, 90vw"
            />
            <div className="absolute -left-4 bottom-10 max-w-[15rem] rounded-2xl border border-line bg-white p-4 shadow-lift sm:-left-10">
              <p className="font-display text-lg font-semibold text-navy">{founder}</p>
              <p className="text-xs leading-relaxed text-muted">English Communication & Personality Development Trainer</p>
            </div>
            <a
              href="#intro-video"
              className="absolute -right-2 top-8 flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-lift hover:bg-navy-800 sm:-right-6"
            >
              <PlayCircle className="h-5 w-5 text-gold" /> Watch intro
            </a>
          </div>
        </div>
      </section>

      {/* ---------------- Trust strip ---------------- */}
      <section aria-label="Why trust us" className="on-dark bg-navy">
        <ul className="container-page grid grid-cols-2 gap-px py-2 sm:grid-cols-3 lg:grid-cols-5">
          {trust.items.map((item, i) => (
            <Reveal as="li" key={item.title} delay={i * 0.05} className={`px-3 py-6 text-center lg:py-8 ${i === trust.items.length - 1 && trust.items.length % 2 ? "col-span-2 sm:col-span-1" : ""}`}>
              <p className="font-display text-xl font-semibold text-gold-300 sm:text-2xl">{item.title}</p>
              <p className="mt-1 text-sm text-white/70">{item.description}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ---------------- Meet Anjali + video ---------------- */}
      <section id="intro-video" className="container-page grid scroll-mt-24 items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <Reveal>
          <VideoEmbed url={hero.introVideoUrl} title={`A short introduction from ${founder}`} />
        </Reveal>
        <Reveal delay={0.1}>
          <SectionHeading eyebrow={`Meet ${founder}`} title="A trainer who helps you find your voice" text={about.intro} />
          <p className="mt-4 leading-relaxed text-muted">{about.philosophy}</p>
          <Link href="/about" className="mt-6 inline-flex items-center gap-1.5 font-bold text-royal hover:underline">
            Read {founder}&apos;s story <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </section>

      {/* ---------------- Programs ---------------- */}
      <section className="bg-sand/60 py-20 lg:py-28" id="programs">
        <div className="container-page">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Our Programs"
              title="Programs for every stage of your journey"
              text="From school classrooms to boardrooms – choose a program designed for your goals, available online and on-site."
            />
            <Link href="/programs" className="btn btn-outline shrink-0 self-start lg:self-auto">
              View all programs
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {homeCourses.map((c, i) => (
              <ProgramCard key={c.id} course={c} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Why choose ---------------- */}
      <section className="container-page py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="Why Choose Anjali" title={why.title} text={why.subtitle} />
            <TrackedLink href="/book-demo" event="CTA_CLICK" label="why-book-demo" className="btn btn-primary mt-8">
              Experience a free demo <ArrowRight className="h-4 w-4" />
            </TrackedLink>
          </Reveal>
          <ul className="grid gap-4 sm:grid-cols-2">
            {why.points.map((p, i) => (
              <Reveal as="li" key={p.title} delay={(i % 2) * 0.08} className="card p-6">
                <CheckCircle2 className="h-6 w-6 text-gold-700" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{p.description}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="on-dark relative overflow-hidden bg-navy-900 py-20 lg:py-28">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" aria-hidden />
        <div className="container-page">
          <SectionHeading eyebrow="Simple Process" title={process.title} light align="center" />
          <ol className="relative mt-14 grid gap-6 md:grid-cols-5 md:gap-4">
            <div className="absolute left-[10%] right-[10%] top-7 hidden h-px bg-white/15 md:block" aria-hidden />
            {process.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.08} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-navy-900 font-display text-xl font-semibold text-gold-300">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-display text-lg font-semibold text-white md:mt-4">{s.title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-white/65">{s.description}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Testimonials ---------------- */}
      {testimonials.length > 0 && (
        <section className="container-page py-20 lg:py-28">
          <SectionHeading eyebrow="Testimonials" title="What learners say" align="center" />
          {testimonials.some((t) => t.isSample) && (
            <p className="mx-auto mt-3 max-w-xl text-center text-xs text-muted">
              Cards marked “Sample” are placeholders and will be replaced with genuine learner feedback.
            </p>
          )}
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.slice(0, 6).map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 0.08} className="h-full">
                <TestimonialCard t={t} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ---------------- Enquiry + FAQ ---------------- */}
      <section className="bg-sand/60 py-20 lg:py-28" id="enquire">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Get Started"
              title="Tell us about your goals"
              text={`Share a few details and ${founder} will get back to you with the right program and a free demo time.`}
            />
            {faqs.length > 0 && (
              <div className="mt-10">
                <h3 className="mb-4 text-xl font-semibold">Frequently asked questions</h3>
                <FaqList items={faqs} />
              </div>
            )}
          </div>
          <Reveal>
            <EnquiryForm courses={courseOptions} title="Send an enquiry" description="We usually respond within one working day." submitLabel="Send Enquiry" />
          </Reveal>
        </div>
      </section>

      <CtaBand title={finalCta.headline} text={finalCta.text} button={finalCta.button} secondary={{ label: "Explore Programs", href: "/programs" }} />
    </>
  );
}
