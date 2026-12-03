import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Quote, Star } from "lucide-react";
import { CourseIcon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { VideoEmbed } from "@/components/ui/VideoEmbed";
import { TrackedLink } from "./Tracking";

export type CardCourse = { slug: string; title: string; summary: string; icon: string; tagline: string };

export function ProgramCard({ course, index = 0 }: { course: CardCourse; index?: number }) {
  return (
    <Reveal delay={(index % 4) * 0.06} className="h-full">
      <Link
        href={`/programs/${course.slug}`}
        className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-lift"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-navy transition-colors group-hover:bg-navy group-hover:text-gold">
          <CourseIcon name={course.icon} className="h-6 w-6" />
        </span>
        <h3 className="mt-5 text-xl font-semibold leading-snug">{course.title}</h3>
        <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-muted">{course.summary}</p>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-royal">
          Learn More <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>
    </Reveal>
  );
}

export type TestimonialItem = {
  id: string;
  name: string;
  designation: string | null;
  quote: string;
  rating: number | null;
  photoUrl: string | null;
  videoUrl: string | null;
  isSample: boolean;
};

export function TestimonialCard({ t }: { t: TestimonialItem }) {
  return (
    <figure className="relative flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-soft">
      {t.isSample && (
        <span className="absolute right-4 top-4 rounded-full bg-amber-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-amber-800">
          Sample
        </span>
      )}
      <Quote className="h-8 w-8 text-gold" aria-hidden />
      {t.videoUrl && (
        <div className="mt-4">
          <VideoEmbed url={t.videoUrl} title={`Video testimonial – ${t.name}`} />
        </div>
      )}
      {t.rating ? (
        <div className="mt-4 flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={`h-4 w-4 ${i < t.rating! ? "fill-gold text-gold" : "text-line"}`} />
          ))}
        </div>
      ) : null}
      <blockquote className="mt-4 flex-1 text-[0.98rem] leading-relaxed text-ink">“{t.quote}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
        {t.photoUrl ? (
          <Image src={t.photoUrl} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy font-display text-lg font-semibold text-gold" aria-hidden>
            {t.name.charAt(0)}
          </span>
        )}
        <span>
          <span className="block font-semibold text-navy">{t.name}</span>
          {t.designation && <span className="block text-sm text-muted">{t.designation}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

export function CtaBand({
  title,
  text,
  button = "Book Your Free Demo",
  href = "/book-demo",
  secondary,
}: {
  title: string;
  text?: string;
  button?: string;
  href?: string;
  secondary?: { label: string; href: string };
}) {
  return (
    <section className="container-page py-16 sm:py-20">
      <Reveal>
        <div className="on-dark relative overflow-hidden rounded-[1.75rem] bg-navy px-6 py-14 text-center sm:px-12 sm:py-20">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full border border-gold/25" aria-hidden />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full border border-gold/15" aria-hidden />
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent" aria-hidden />
          <h2 className="relative mx-auto max-w-3xl text-3xl font-semibold leading-tight !text-white sm:text-5xl">{title}</h2>
          {text && <p className="relative mx-auto mt-5 max-w-xl text-base text-white/75 sm:text-lg">{text}</p>}
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <TrackedLink href={href} event="CTA_CLICK" label={`cta-band:${title.slice(0, 30)}`} className="btn btn-gold">
              {button} <ArrowRight className="h-4 w-4" />
            </TrackedLink>
            {secondary && (
              <Link href={secondary.href} className="btn btn-ghost-light">
                {secondary.label}
              </Link>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function PageHero({
  eyebrow,
  title,
  text,
  children,
  aside,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-cream">
      <div className="bg-grain absolute inset-0 opacity-60" aria-hidden />
      <div className={`container-page relative grid items-center gap-10 py-14 sm:py-20 ${aside ? "lg:grid-cols-[1.1fr_0.9fr]" : ""}`}>
        <div className="animate-fade-up">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-[3.5rem]">{title}</h1>
          {text && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{text}</p>}
          {children}
        </div>
        {aside && <div className="animate-fade-up [animation-delay:120ms]">{aside}</div>}
      </div>
    </section>
  );
}
