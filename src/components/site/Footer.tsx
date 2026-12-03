import Link from "next/link";
import { Mail, MapPin, Phone, Globe2 } from "lucide-react";
import type { Settings } from "@/lib/settings";
import { telLink, whatsappLink } from "@/lib/whatsapp";
import { Logo } from "./Logo";
import { TrackedLink } from "./Tracking";
import { CookieSettingsButton } from "./ConsentBanner";
import type { NavCourse } from "./Header";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  x: "X (Twitter)",
};

export function Footer({ settings, courses }: { settings: Settings; courses: NavCourse[] }) {
  const { business, contact, social } = settings;
  const tel = telLink(contact.phone);
  const wa = whatsappLink(contact.whatsapp, contact.whatsappDefaultMessage);
  const socials = Object.entries(social).filter(([, url]) => typeof url === "string" && /^https?:\/\//.test(url));
  const year = new Date().getFullYear();

  return (
    <footer className="on-dark bg-navy-900 pb-28 text-white/80 sm:pb-0">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:py-20">
        <div>
          <Logo name={business.name} light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">
            {business.tagline}. Personalised coaching by {business.founderName} – {business.yearsExperience} years of training experience. Online
            worldwide, classes in {business.city}, and on-site training wherever your organisation needs it.
          </p>
          {socials.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a href={url as string} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white/85 hover:border-gold hover:text-gold-300">
                    {SOCIAL_LABELS[key] ?? key}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold-300">Programs</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {courses.map((c) => (
              <li key={c.slug}>
                <Link href={`/programs/${c.slug}`} className="hover:text-white">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold-300">Academy</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/about" className="hover:text-white">About Anjali</Link></li>
            <li><Link href="/gallery" className="hover:text-white">Gallery & Media</Link></li>
            <li><Link href="/book-demo" className="hover:text-white">Book a Free Demo</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/cookie-policy" className="hover:text-white">Cookie Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms & Conditions</Link></li>
            <li><CookieSettingsButton className="hover:text-white" /></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold-300">Get in touch</p>
          <ul className="mt-4 space-y-3.5 text-sm">
            {tel && (
              <li>
                <TrackedLink href={tel} event="CALL_CLICK" label="footer" className="flex items-start gap-3 hover:text-white">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {contact.phone}
                </TrackedLink>
              </li>
            )}
            {wa && (
              <li>
                <TrackedLink href={wa} event="WHATSAPP_CLICK" label="footer" className="flex items-start gap-3 hover:text-white">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> WhatsApp us
                </TrackedLink>
              </li>
            )}
            {contact.email && (
              <li>
                <TrackedLink href={`mailto:${contact.email}`} event="EMAIL_CLICK" label="footer" className="flex items-start gap-3 break-all hover:text-white">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {contact.email}
                </TrackedLink>
              </li>
            )}
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>
                {business.showAddress && business.addressLine ? `${business.addressLine}, ` : ""}
                {business.city}, {business.region}, India
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> Live online classes for learners worldwide
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {business.name}. All rights reserved.</p>
          <p>English Communication · Personality Development · Corporate Training</p>
        </div>
      </div>
    </footer>
  );
}
