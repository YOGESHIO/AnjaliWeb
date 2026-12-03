"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { videoEmbedUrl, videoThumbnail } from "@/lib/utils";

/**
 * Click-to-load video. Nothing is loaded from YouTube/Vimeo until the visitor presses
 * play (privacy friendly and fast). Uses youtube-nocookie.com for YouTube.
 */
export function VideoEmbed({ url, title, poster }: { url?: string | null; title: string; poster?: string | null }) {
  const [playing, setPlaying] = useState(false);
  const embed = videoEmbedUrl(url);
  const thumb = poster || videoThumbnail(url);

  if (!url) {
    return (
      <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-navy-800 to-navy-900 text-white/70">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50">
          <Play className="ml-1 h-6 w-6 text-gold" />
        </span>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em]">{title}</p>
        <p className="mt-1 text-[0.7rem] text-white/45">Video placeholder – add a link from Admin</p>
      </div>
    );
  }

  if (!embed) {
    return (
      <video className="aspect-video w-full rounded-2xl bg-black" controls preload="none" poster={thumb ?? undefined}>
        <source src={url} />
      </video>
    );
  }

  if (playing) {
    return (
      <iframe
        className="aspect-video w-full rounded-2xl bg-black"
        src={`${embed}${embed.includes("?") ? "&" : "?"}autoplay=1`}
        title={title}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-navy-900"
      aria-label={`Play video: ${title}`}
    >
      {thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-90" />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-navy-900/70 to-transparent" />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-lift transition-transform group-hover:scale-110">
        <Play className="ml-1 h-6 w-6 text-navy" fill="currentColor" />
      </span>
      <span className="absolute bottom-4 left-4 text-left text-sm font-semibold text-white">{title}</span>
    </button>
  );
}
