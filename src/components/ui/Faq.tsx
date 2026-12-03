import { ChevronDown } from "lucide-react";

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {items.map((f) => (
        <details key={f.id} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-semibold text-navy sm:px-6 [&::-webkit-details-marker]:hidden">
            <span>{f.question}</span>
            <ChevronDown className="h-5 w-5 shrink-0 text-gold-700 transition-transform group-open:rotate-180" />
          </summary>
          <p className="whitespace-pre-line px-5 pb-5 text-[0.95rem] leading-relaxed text-muted sm:px-6">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
