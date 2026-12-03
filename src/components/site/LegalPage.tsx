export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <section className="container-page max-w-3xl py-14 sm:py-20">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-muted">Last updated: {updated}</p>
      <div className="prose-legal mt-8">{children}</div>
    </section>
  );
}
