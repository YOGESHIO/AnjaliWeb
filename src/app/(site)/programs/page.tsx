import type { Metadata } from "next";
import { getActiveCourses } from "@/lib/public-data";
import { PageHero, ProgramCard, CtaBand } from "@/components/site/Sections";

export const metadata: Metadata = {
  title: "English Speaking & Personality Development Programs",
  description:
    "Explore English speaking, communication, personality development, public speaking, corporate and executive coaching programs – online worldwide, in Bhopal, and on-site at your organisation's location.",
  alternates: { canonical: "/programs" },
};

export default async function ProgramsPage() {
  const courses = await getActiveCourses();
  return (
    <>
      <PageHero
        eyebrow="Programs"
        title="Find the right program for you"
        text="Every program is practical, personalised and available online or on-site. Not sure which one fits? Book a free demo and we will guide you."
      />
      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((c, i) => (
            <ProgramCard key={c.id} course={c} index={i} />
          ))}
        </div>
      </section>
      <CtaBand title="Not sure where to start?" text="Book a free demo class and get a personalised recommendation." />
    </>
  );
}
