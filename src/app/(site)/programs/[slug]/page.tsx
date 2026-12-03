import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, MessageCircle, Users, ArrowDown, Info } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { asTopics, asTransformation, getActiveCourses, getCourseBySlug, getTestimonials } from "@/lib/public-data";
import { whatsappLink, whatsappMessageFor } from "@/lib/whatsapp";
import { MediaFrame } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/Section";
import { FaqList } from "@/components/ui/Faq";
import { CourseIcon } from "@/components/ui/Icon";
import { TrackedLink } from "@/components/site/Tracking";
import { CtaBand, TestimonialCard } from "@/components/site/Sections";
import { EnquiryForm, type FormVariant } from "@/components/forms/EnquiryForm";
import { JsonLd, breadcrumbJsonLd, courseJsonLd, faqJsonLd } from "@/components/site/JsonLd";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "Program not found" };
  return {
    title: { absolute: course.seoTitle || `${course.title} | Anjali English Academy` },
    description: course.seoDescription || course.summary,
    alternates: { canonical: `/programs/${course.slug}` },
    openGraph: { title: course.seoTitle || course.title, description: course.seoDescription || course.summary, images: course.imageUrl ? [course.imageUrl] : undefined },
  };
}

export default async function ProgramPage({ params }: Props) {
  const { slug } = await params;
  const [course, settings, allCourses] = await Promise.all([getCourseBySlug(slug), getSettings(), getActiveCourses()]);
  if (!course) notFound();
  const testimonials = await getTestimonials(course.id);
  const topics = asTopics(course.topics);
  const benefits = asTopics(course.benefits);
  const transformation = asTransformation(course.transformation);
  const wa = whatsappLink(settings.contact.whatsapp, whatsappMessageFor(settings.contact.whatsappDefaultMessage, course.title));

  const variant = course.variant;
  const formVariant: FormVariant = variant === "SCHOOL" ? "school" : variant === "CORPORATE" ? "corporate" : variant === "EXECUTIVE" ? "executive" : "general";
  const usesFormAsCta = variant === "CORPORATE" || variant === "EXECUTIVE";
  const ctaHref = usesFormAsCta ? "#enquire" : `/book-demo?program=${course.slug}`;
  const isPremium = variant === "EXECUTIVE";
  const formTitle =
    variant === "CORPORATE" ? "Request a Corporate Training Proposal" : variant === "EXECUTIVE" ? "Request a Private Consultation" : variant === "SCHOOL" ? "Parent enquiry form" : `Enquire about ${course.shortTitle || course.title}`;
  const formDescription =
    variant === "CORPORATE"
      ? "Tell us about your team and training needs. We will respond with a tailored proposal."
      : variant === "EXECUTIVE"
        ? "All enquiries are handled personally and in confidence."
        : variant === "SCHOOL"
          ? "For students under 18, a parent or guardian should fill in this form."
          : "Share your goals and we will recommend the best way to start.";

  return (
    <>
      <JsonLd data={courseJsonLd(settings, course)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Programs", path: "/programs" }, { name: course.title, path: `/programs/${course.slug}` }])} />
      {course.faqs.length > 0 && <JsonLd data={faqJsonLd(course.faqs)} />}

      {/* Hero */}
      <section className={`relative overflow-hidden border-b ${isPremium ? "on-dark border-navy-800 bg-navy-900" : "border-line bg-cream"}`}>
        {!isPremium && <div className="bg-grain absolute inset-0 opacity-60" aria-hidden />}
        {isPremium && <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold/0 via-gold to-gold/0" aria-hidden />}
        <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:py-20">
          <div className="animate-fade-up">
            <nav aria-label="Breadcrumb" className={`text-sm ${isPremium ? "text-white/60" : "text-muted"}`}>
              <Link href="/programs" className="hover:underline">Programs</Link> <span aria-hidden>/</span> <span>{course.shortTitle || course.title}</span>
            </nav>
            <p className={`eyebrow mt-5 ${isPremium ? "eyebrow-light" : ""}`}>{course.title}</p>
            <h1 className={`mt-4 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-[3.4rem] ${isPremium ? "!text-white" : ""}`}>{course.heroTitle || course.title}</h1>
            <p className={`mt-5 max-w-xl text-lg leading-relaxed ${isPremium ? "text-white/75" : "text-muted"}`}>{course.heroSubtitle || course.summary}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <TrackedLink href={ctaHref} event="CTA_CLICK" label={`program-hero:${course.slug}`} className={`btn ${isPremium ? "btn-gold" : "btn-primary"} !px-6`}>
                {course.ctaLabel} {usesFormAsCta ? <ArrowDown className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </TrackedLink>
              {wa && (
                <TrackedLink href={wa} event="WHATSAPP_CLICK" label={`program-hero:${course.slug}`} className={`btn ${isPremium ? "btn-ghost-light" : "btn-outline"}`}>
                  <MessageCircle className="h-4 w-4" /> Ask on WhatsApp
                </TrackedLink>
              )}
            </div>
            <ul className={`mt-8 flex flex-wrap gap-2 text-sm ${isPremium ? "text-white/80" : "text-navy"}`}>
              {course.features.slice(0, 4).map((f) => (
                <li key={f} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${isPremium ? "border-white/20" : "border-line bg-white"}`}>
                  <Check className="h-3.5 w-3.5 text-gold" aria-hidden /> {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative animate-fade-up [animation-delay:120ms]">
            <MediaFrame src={course.imageUrl} alt={course.title} label={course.title} className="aspect-[5/4] rounded-[1.75rem] shadow-lift" priority />
            <span className="absolute -bottom-5 left-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-navy-900 shadow-lift">
              <CourseIcon name={course.icon} className="h-7 w-7" />
            </span>
          </div>
        </div>
      </section>

      {/* Overview & audience */}
      <section className="container-page grid gap-12 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16 lg:py-24">
        <Reveal>
          <SectionHeading eyebrow="Overview" title={course.tagline} />
          <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-muted">{course.description}</p>
        </Reveal>
        <Reveal delay={0.1} className="card self-start p-6 sm:p-7">
          <p className="flex items-center gap-2 font-display text-xl font-semibold text-navy">
            <Users className="h-5 w-5 text-gold-700" /> Who it&apos;s for
          </p>
          <ul className="mt-4 space-y-3">
            {course.audience.map((a) => (
              <li key={a} className="flex items-start gap-3 text-[0.95rem]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden /> {a}
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* Topics */}
      {topics.length > 0 && (
        <section className="bg-sand/60 py-16 lg:py-24">
          <div className="container-page">
            <SectionHeading eyebrow={variant === "CORPORATE" ? "Training Programs" : "What You Will Learn"} title={variant === "CORPORATE" ? "Modules we offer" : "Program curriculum"} />
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topics.map((t, i) => (
                <Reveal as="li" key={t.title} delay={(i % 3) * 0.06} className="card flex gap-4 p-5">
                  <span className="font-display text-2xl font-semibold text-gold-700">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="block font-semibold text-navy">{t.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{t.description}</span>
                  </span>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Variant-specific: benefits */}
      {benefits.length > 0 && (
        <section className="container-page py-16 lg:py-24">
          <SectionHeading
            eyebrow={variant === "CORPORATE" ? "How We Work" : "Why One-to-One"}
            title={variant === "CORPORATE" ? "A training partnership built around your goals" : "Why personal coaching helps you progress"}
            align="center"
          />
          <div className={`mt-12 grid gap-5 sm:grid-cols-2 ${benefits.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {benefits.map((b, i) => (
              <Reveal key={b.title} delay={i * 0.06} className="relative rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-soft">
                {variant === "CORPORATE" && <span className="text-xs font-bold uppercase tracking-[0.14em] text-gold-700">Step {i + 1}</span>}
                <h3 className="mt-2 text-xl font-semibold">{b.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{b.description}</p>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Variant-specific: transformation (learning objectives, no guarantees) */}
      {transformation.length > 0 && (
        <section className="on-dark bg-navy py-16 lg:py-24">
          <div className="container-page">
            <SectionHeading eyebrow="Learning Objectives" title="The shift we work towards together" light align="center" />
            <ul className="mx-auto mt-12 max-w-4xl space-y-3">
              {transformation.map((t, i) => (
                <Reveal as="li" key={t.from} delay={i * 0.06} className="grid items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:grid-cols-[1fr_auto_1fr] sm:gap-6 sm:p-5">
                  <span className="text-white/60 line-through decoration-white/30">{t.from}</span>
                  <ArrowRight className="hidden h-5 w-5 text-gold sm:block" aria-hidden />
                  <span className="font-semibold text-white">{t.to}</span>
                </Reveal>
              ))}
            </ul>
            <p className="mx-auto mt-6 flex max-w-2xl items-start justify-center gap-2 text-center text-xs text-white/55">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> These are learning objectives, not guaranteed results. Progress depends on individual practice and participation.
            </p>
          </div>
        </section>
      )}

      {/* Outcomes & format */}
      <section className="container-page grid gap-6 py-16 lg:grid-cols-2 lg:py-24">
        <Reveal className="card p-7 sm:p-9">
          <h2 className="text-2xl font-semibold">Learning outcomes</h2>
          <p className="mt-2 text-sm text-muted">What this program is designed to help you achieve.</p>
          <ul className="mt-6 space-y-3.5">
            {course.outcomes.map((o) => (
              <li key={o} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden /> <span>{o}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1} className="on-dark rounded-[var(--radius-card)] bg-navy p-7 text-white sm:p-9">
          <h2 className="text-2xl font-semibold !text-white">Format & delivery</h2>
          <p className="mt-2 text-sm text-white/65">Flexible options to fit your schedule and location.</p>
          <ul className="mt-6 space-y-3.5">
            {course.features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-white/85">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden /> {f}
              </li>
            ))}
          </ul>
          <TrackedLink href={ctaHref} event="CTA_CLICK" label={`program-format:${course.slug}`} className="btn btn-gold mt-8">
            {course.ctaLabel}
          </TrackedLink>
        </Reveal>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-sand/60 py-16 lg:py-24">
          <div className="container-page">
            <SectionHeading eyebrow="Testimonials" title="Learner experiences" />
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {testimonials.slice(0, 3).map((t) => (
                <TestimonialCard key={t.id} t={t} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Enquiry + FAQs */}
      <section id="enquire" className="container-page grid scroll-mt-24 gap-12 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-24">
        <div>
          <SectionHeading
            eyebrow={usesFormAsCta ? "Get in Touch" : "Free Demo Class"}
            title={usesFormAsCta ? course.ctaLabel : "Start with a free demo"}
            text={
              usesFormAsCta
                ? formDescription
                : "Prefer to pick a time right away? Book your free demo online – or send an enquiry and we will call you back."
            }
          />
          {!usesFormAsCta && (
            <TrackedLink href={`/book-demo?program=${course.slug}`} event="CTA_CLICK" label={`program-enquire:${course.slug}`} className="btn btn-primary mt-6">
              Choose a demo time <ArrowRight className="h-4 w-4" />
            </TrackedLink>
          )}
          {course.faqs.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-xl font-semibold">Questions about this program</h3>
              <FaqList items={course.faqs} />
            </div>
          )}
        </div>
        <EnquiryForm
          variant={formVariant}
          courses={allCourses.map((c) => ({ slug: c.slug, title: c.title }))}
          defaultCourseSlug={course.slug}
          title={formTitle}
          description={usesFormAsCta ? undefined : formDescription}
          submitLabel={usesFormAsCta ? course.ctaLabel : "Send Enquiry"}
        />
      </section>

      <CtaBand
        title={variant === "CORPORATE" ? "Invest in how your teams communicate." : "Your confidence starts with one conversation."}
        text={variant === "CORPORATE" ? "Let's design a program around your organisation's goals." : "Book a free, no-obligation demo class today."}
        button={course.ctaLabel}
        href={ctaHref}
      />
    </>
  );
}
