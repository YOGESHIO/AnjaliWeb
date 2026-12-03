import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow justify-center">404</p>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">This page could not be found</h1>
      <p className="mt-4 max-w-md text-muted">The page may have moved. Explore our programs or book a free demo.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn btn-navy">Go to homepage</Link>
        <Link href="/book-demo" className="btn btn-outline">Book a free demo</Link>
      </div>
    </section>
  );
}
