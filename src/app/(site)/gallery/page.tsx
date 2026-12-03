import type { Metadata } from "next";
import { getGallery } from "@/lib/public-data";
import { PageHero, CtaBand } from "@/components/site/Sections";
import { GalleryGrid } from "@/components/site/GalleryGrid";

export const metadata: Metadata = {
  title: "Gallery & Media – Training Sessions, Workshops & Activities",
  description: "Photos and videos from English communication training sessions, corporate workshops, personality development and student activities.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const { categories, items } = await getGallery();
  return (
    <>
      <PageHero eyebrow="Gallery & Media" title="Moments from our sessions" text="A glimpse into training sessions, workshops and learner activities." />
      <section className="container-page py-14 lg:py-20">
        <GalleryGrid
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          items={items.map((i) => ({
            id: i.id,
            type: i.type,
            title: i.title,
            caption: i.caption,
            altText: i.altText,
            imageUrl: i.imageUrl,
            videoUrl: i.videoUrl,
            categoryId: i.categoryId,
          }))}
        />
      </section>
      <CtaBand title="Be part of the next session" text="Book a free demo class – online or in Bhopal." />
    </>
  );
}
