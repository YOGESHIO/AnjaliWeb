"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ImageIcon, Play, X } from "lucide-react";
import { cn, videoEmbedUrl, videoThumbnail } from "@/lib/utils";

type Item = {
  id: string;
  type: "IMAGE" | "VIDEO";
  title: string;
  caption: string | null;
  altText: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  categoryId: string | null;
};

export function GalleryGrid({ categories, items }: { categories: { id: string; name: string }[]; items: Item[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState<number | null>(null);
  const visible = useMemo(
    () => items.filter((i) => filter === "all" || (filter === "videos" ? i.type === "VIDEO" : i.categoryId === filter)),
    [items, filter],
  );

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + visible.length) % visible.length)), [visible.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  const usedCats = categories.filter((c) => items.some((i) => i.categoryId === c.id));
  const current = open !== null ? visible[open] : null;

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-line bg-white px-6 py-20 text-center">
        <ImageIcon className="mx-auto h-10 w-10 text-gold-700" />
        <p className="mt-4 font-display text-xl font-semibold text-navy">Gallery coming soon</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">Photos and videos from training sessions will appear here. (Add them from Admin › Gallery.)</p>
      </div>
    );
  }

  return (
    <>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="tablist" aria-label="Gallery categories">
        {[{ id: "all", name: "All" }, ...usedCats, ...(items.some((i) => i.type === "VIDEO") ? [{ id: "videos", name: "Videos" }] : [])].map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={filter === c.id}
            onClick={() => setFilter(c.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              filter === c.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50",
            )}
          >
            {c.name}
          </button>
        ))}
      </div>

      <ul className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {visible.map((item, idx) => {
          const thumb = item.imageUrl || videoThumbnail(item.videoUrl);
          return (
            <li key={item.id} className="mb-4 break-inside-avoid">
              <button onClick={() => setOpen(idx)} className="group relative block w-full overflow-hidden rounded-2xl bg-sand text-left" aria-label={`Open ${item.title}`}>
                {thumb ? (
                  <Image
                    src={thumb}
                    alt={item.altText || item.title}
                    width={800}
                    height={600}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center bg-navy text-white/60">
                    <Play className="h-10 w-10" />
                  </div>
                )}
                {item.type === "VIDEO" && (
                  <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lift">
                    <Play className="ml-1 h-6 w-6 text-navy" fill="currentColor" />
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-900/80 to-transparent p-4 pt-10 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {item.title}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {current && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-navy-900/95 backdrop-blur" role="dialog" aria-modal="true" aria-label={current.title} onClick={close}>
          <div className="flex items-center justify-between p-4 text-white">
            <p className="truncate pr-4 text-sm font-semibold">{current.title}</p>
            <button onClick={close} aria-label="Close" className="rounded-full p-2 hover:bg-white/10">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-4 sm:px-16" onClick={(e) => e.stopPropagation()}>
            {current.type === "VIDEO" && current.videoUrl ? (
              videoEmbedUrl(current.videoUrl) ? (
                <iframe
                  key={current.id}
                  src={`${videoEmbedUrl(current.videoUrl)}&autoplay=1`}
                  title={current.title}
                  className="aspect-video w-full max-w-5xl rounded-xl bg-black"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video key={current.id} src={current.videoUrl} controls autoPlay className="max-h-[78vh] w-full max-w-5xl rounded-xl bg-black" />
              )
            ) : current.imageUrl ? (
              <div className="relative h-[72vh] w-full max-w-5xl">
                <Image src={current.imageUrl} alt={current.altText || current.title} fill sizes="100vw" className="object-contain" />
              </div>
            ) : null}
            {visible.length > 1 && (
              <>
                <button onClick={() => step(-1)} aria-label="Previous" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:left-4">
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button onClick={() => step(1)} aria-label="Next" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:right-4">
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
          {current.caption && <p className="px-4 pb-6 text-center text-sm text-white/75">{current.caption}</p>}
        </div>
      )}
    </>
  );
}
