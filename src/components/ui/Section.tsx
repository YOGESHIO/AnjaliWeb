import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  text,
  align = "left",
  light = false,
  className,
  as: H = "h2",
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  light?: boolean;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-2xl", className)}>
      {eyebrow && <p className={cn("eyebrow", light && "eyebrow-light", align === "center" && "justify-center")}>{eyebrow}</p>}
      <H className={cn("mt-3 text-3xl font-semibold leading-[1.12] sm:text-4xl lg:text-[2.75rem]", light && "!text-white")}>{title}</H>
      {text && <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", light ? "text-white/75" : "text-muted")}>{text}</p>}
    </div>
  );
}
