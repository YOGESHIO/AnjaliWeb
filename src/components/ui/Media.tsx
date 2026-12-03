import Image from "next/image";
import { ImageIcon, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shows an uploaded image, or a clearly labelled placeholder until a real photo is added
 * from the admin dashboard.
 */
export function MediaFrame({
  src,
  alt,
  label,
  className,
  sizes = "(min-width: 1024px) 40vw, 100vw",
  priority = false,
  portrait = false,
}: {
  src?: string | null;
  alt: string;
  label: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  portrait?: boolean;
}) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-sand", className)}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const Icon = portrait ? UserRound : ImageIcon;
  return (
    <div
      role="img"
      aria-label={`${alt} (placeholder)`}
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-navy-800 via-navy to-navy-900 text-center",
        className,
      )}
    >
      <div className="bg-grain absolute inset-0 opacity-[0.35] [filter:invert(1)]" aria-hidden />
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full border border-gold/30" aria-hidden />
      <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full border border-gold/20" aria-hidden />
      <Icon className="relative h-12 w-12 text-gold/80" strokeWidth={1.2} aria-hidden />
      <p className="relative mt-3 px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{label}</p>
      <p className="relative mt-1 px-6 text-[0.7rem] text-white/45">Placeholder – replace from Admin</p>
    </div>
  );
}
