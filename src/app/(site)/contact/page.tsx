import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Clock, Globe2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getActiveCourses } from "@/lib/public-data";
import { telLink, whatsappLink } from "@/lib/whatsapp";
import { PageHero } from "@/components/site/Sections";
import { TrackedLink } from "@/components/site/Tracking";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

export const metadata: Metadata = {
  title: "Contact Anjali English Academy – Bhopal & Online",
  description: "Contact Anjali English Academy for English speaking classes, personality development, one-to-one coaching and corporate training – online, in Bhopal, and on-site wherever your organisation is.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [s, courses] = await Promise.all([getSettings(), getActiveCourses()]);
  const tel = telLink(s.contact.phone);
  const wa = whatsappLink(s.contact.whatsapp, s.contact.whatsappDefaultMessage);
  const socials = Object.entries(s.social).filter(([, u]) => typeof u === "string" && /^https?:\/\//.test(u));
  const mapUrl = /^https:\/\/(www\.)?google\.com\/maps\/embed/.test(s.contact.mapEmbedUrl) ? s.contact.mapEmbedUrl : "";

  const channels = [
    tel && { icon: Phone, label: "Call", value: s.contact.phone, href: tel, event: "CALL_CLICK" as const },
    wa && { icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: wa, event: "WHATSAPP_CLICK" as const },
    s.contact.email && { icon: Mail, label: "Email", value: s.contact.email, href: `mailto:${s.contact.email}`, event: "EMAIL_CLICK" as const },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string; event: "CALL_CLICK" | "WHATSAPP_CLICK" | "EMAIL_CLICK" }[];

  return (
    <>
      <PageHero eyebrow="Contact Us" title="Let's talk about your goals" text={`Reach out by phone, WhatsApp or email – or send a message below and ${s.business.founderName} will get back to you.`} />
      <section className="container-page grid gap-10 py-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-20">
        <div className="space-y-4">
          {channels.map(({ icon: Icon, label, value, href, event }) => (
            <TrackedLink key={label} href={href} event={event} label="contact-page" className="card flex items-center gap-4 p-5 transition-colors hover:border-royal">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold uppercase tracking-wider text-muted">{label}</span>
                <span className="block break-all font-semibold text-navy">{value}</span>
              </span>
            </TrackedLink>
          ))}
          {channels.length === 0 && (
            <p className="rounded-xl border border-dashed border-line bg-white p-5 text-sm text-muted">
              Phone, WhatsApp and email details will appear here once configured in Admin › Settings. In the meantime, please use the form.
            </p>
          )}
          <div className="card space-y-4 p-5">
            <p className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
              <span>
                <span className="block font-semibold text-navy">Location</span>
                <span className="text-sm text-muted">
                  {s.business.showAddress && s.business.addressLine ? `${s.business.addressLine}, ` : ""}
                  {s.business.city}, {s.business.region}, India
                </span>
              </span>
            </p>
            <p className="flex items-start gap-3">
              <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
              <span>
                <span className="block font-semibold text-navy">Online training</span>
                <span className="text-sm text-muted">Live online classes for learners in India and worldwide, scheduled in your time zone.</span>
              </span>
            </p>
            <p className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
              <span>
                <span className="block font-semibold text-navy">Corporate training</span>
                <span className="text-sm text-muted">
                  On-site and online programs for organisations.{" "}
                  <Link href="/programs/corporate-communication-training#enquire" className="font-semibold text-royal underline">
                    Request a proposal
                  </Link>
                </span>
              </span>
            </p>
            {s.contact.hours && (
              <p className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
                <span>
                  <span className="block font-semibold text-navy">Hours</span>
                  <span className="text-sm text-muted">{s.contact.hours}</span>
                </span>
              </p>
            )}
          </div>
          {socials.length > 0 && (
            <div className="card p-5">
              <p className="font-semibold text-navy">Follow us</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {socials.map(([k, u]) => (
                  <a key={k} href={u as string} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold capitalize text-navy hover:border-navy">
                    {k === "x" ? "X" : k}
                  </a>
                ))}
              </div>
            </div>
          )}
          {mapUrl && (
            <iframe src={mapUrl} title="Map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="aspect-[4/3] w-full rounded-2xl border border-line" />
          )}
        </div>
        <EnquiryForm variant="contact" courses={courses.map((c) => ({ slug: c.slug, title: c.title }))} title="Send us a message" submitLabel="Send Message" />
      </section>
    </>
  );
}
