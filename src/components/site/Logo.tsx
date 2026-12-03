export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  const [first, ...rest] = name.split(" ");
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0 lg:h-10 lg:w-10" aria-hidden>
        <rect width="40" height="40" rx="10" fill={light ? "#FAFAF7" : "#142B4A"} />
        <path d="M20 8.5 10.6 32h4.8l1.9-5.3h5.4l1.9 5.3h4.8L20 8.5Zm-1.4 14.6L20 19l1.4 4.1h-2.8Z" fill="#C9A45C" />
      </svg>
      <span className="leading-none">
        <span className={`block font-display text-[1.15rem] font-semibold tracking-tight lg:text-[1.3rem] ${light ? "text-white" : "text-navy"}`}>{first}</span>
        <span className={`mt-0.5 block text-[0.6rem] font-bold uppercase tracking-[0.2em] lg:text-[0.65rem] ${light ? "text-gold-300" : "text-gold-700"}`}>
          {rest.join(" ") || "Academy"}
        </span>
      </span>
    </span>
  );
}
