"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, X, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { telLink } from "@/lib/whatsapp";
import { TrackedLink } from "./Tracking";
import { useSite } from "./SiteProvider";
import { Logo } from "./Logo";

export type NavCourse = { slug: string; title: string; tagline: string };

const LINKS = [
  { href: "/programs/corporate-communication-training", label: "Corporate" },
  { href: "/programs/executive-personality-development", label: "Executives" },
  { href: "/about", label: "About Anjali" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
];

export function Header({ courses }: { courses: NavCourse[] }) {
  const pathname = usePathname();
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [programsOpen, setProgramsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const tel = telLink(settings.phone);

  useEffect(() => {
    setOpen(false);
    setProgramsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "border-b border-line/80 bg-cream/90 shadow-[0_4px_20px_-12px_rgb(20_43_74/0.25)] backdrop-blur-md" : "bg-cream",
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link href="/" className="shrink-0" aria-label={`${settings.businessName} – Home`}>
          <Logo name={settings.businessName} />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          <div className="relative" onMouseEnter={() => setProgramsOpen(true)} onMouseLeave={() => setProgramsOpen(false)}>
            <button
              className={cn(
                "flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.92rem] font-semibold transition-colors hover:text-royal",
                pathname.startsWith("/programs") ? "text-royal" : "text-navy",
              )}
              aria-expanded={programsOpen}
              aria-haspopup="true"
              onClick={() => setProgramsOpen((v) => !v)}
            >
              Programs <ChevronDown className={cn("h-4 w-4 transition-transform", programsOpen && "rotate-180")} />
            </button>
            {programsOpen && (
              <div className="absolute left-1/2 top-full w-[38rem] -translate-x-1/2 pt-3">
                <div className="grid animate-fade-up grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-3 shadow-lift">
                  {courses.map((c) => (
                    <Link key={c.slug} href={`/programs/${c.slug}`} className="group rounded-xl p-3 transition-colors hover:bg-sand">
                      <span className="block text-sm font-semibold text-navy group-hover:text-royal">{c.title}</span>
                      <span className="mt-0.5 line-clamp-1 block text-xs text-muted">{c.tagline}</span>
                    </Link>
                  ))}
                  <Link href="/programs" className="col-span-2 mt-1 rounded-xl bg-navy px-4 py-3 text-center text-sm font-semibold text-white hover:bg-navy-800">
                    View all programs →
                  </Link>
                </div>
              </div>
            )}
          </div>
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-[0.92rem] font-semibold transition-colors hover:text-royal",
                isActive(l.href) ? "text-royal" : "text-navy",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {tel && (
            <TrackedLink href={tel} event="CALL_CLICK" label="header" className="hidden h-11 w-11 items-center justify-center rounded-full border border-line text-navy hover:border-navy md:flex xl:hidden" aria-label="Call us">
              <Phone className="h-4 w-4" />
            </TrackedLink>
          )}
          <TrackedLink href="/book-demo" event="CTA_CLICK" label="header-book-demo" className="btn btn-primary hidden !min-h-11 sm:inline-flex">
            Book Free Demo
          </TrackedLink>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full text-navy hover:bg-sand lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-cream lg:hidden">
          <nav className="container-page flex flex-col py-4" aria-label="Mobile">
            <p className="px-1 pb-2 pt-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-700">Programs</p>
            {courses.map((c) => (
              <Link key={c.slug} href={`/programs/${c.slug}`} className="border-b border-line/70 px-1 py-3.5 text-base font-semibold text-navy">
                {c.title}
              </Link>
            ))}
            <p className="px-1 pb-2 pt-6 text-xs font-bold uppercase tracking-[0.14em] text-gold-700">Academy</p>
            {[{ href: "/programs", label: "All Programs" }, ...LINKS.slice(2)].map((l) => (
              <Link key={l.href} href={l.href} className="border-b border-line/70 px-1 py-3.5 text-base font-semibold text-navy">
                {l.label}
              </Link>
            ))}
            <TrackedLink href="/book-demo" event="CTA_CLICK" label="mobile-menu-book-demo" className="btn btn-primary mt-6">
              Book a Free Demo Class
            </TrackedLink>
          </nav>
        </div>
      )}
    </header>
  );
}
