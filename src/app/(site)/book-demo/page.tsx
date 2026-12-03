import type { Metadata } from "next";
import { CheckCircle2, Clock, Gift, Globe2 } from "lucide-react";
import { getActiveCourses } from "@/lib/public-data";
import { getSettings } from "@/lib/settings";
import { BookingForm } from "@/components/forms/BookingForm";

export const metadata: Metadata = {
  title: "Book a Free Demo Class",
  description: "Book a free English speaking or personality development demo class with Anjali. Choose a time in your own time zone – online or in Bhopal.",
  alternates: { canonical: "/book-demo" },
};

export default async function BookDemoPage({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const [{ program }, courses, s] = await Promise.all([searchParams, getActiveCourses(), getSettings()]);
  const valid = courses.some((c) => c.slug === program) ? program : undefined;
  return (
    <section className="relative">
      <div className="bg-grain absolute inset-x-0 top-0 h-80 opacity-60" aria-hidden />
      <div className="container-page relative grid gap-10 py-12 sm:py-16 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">Free Demo Class</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.1] sm:text-5xl">Book your free demo</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Meet {s.business.founderName}, discuss your goals and experience the teaching style – completely free.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              { icon: Gift, t: "100% free, no obligation", d: "No payment details required." },
              { icon: Clock, t: `${s.booking.slotMinutes}-minute session`, d: "Understand your level and goals." },
              { icon: Globe2, t: "Your time zone", d: "Times are shown in your local time." },
              { icon: CheckCircle2, t: "Personalised plan", d: "Get a recommendation for your learning path." },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold text-navy">{t}</span>
                  <span className="text-sm text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <BookingForm courses={courses.map((c) => ({ slug: c.slug, title: c.title }))} defaultCourseSlug={valid} />
      </div>
    </section>
  );
}
