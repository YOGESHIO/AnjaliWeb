"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";
import { useSite } from "./SiteProvider";

const CATEGORIES = [
  {
    key: "essential",
    title: "Essential",
    text: "Needed for the website to work: security, remembering your cookie choices and keeping forms working. Always on.",
    locked: true,
  },
  { key: "functional", title: "Functional", text: "Remembers preferences such as embedded video playback settings." },
  { key: "analytics", title: "Analytics", text: "Helps us understand which pages are useful (Google Analytics and first-party statistics)." },
  { key: "marketing", title: "Marketing", text: "Measures the effectiveness of our advertising (Meta Pixel)." },
] as const;

export function ConsentBanner() {
  const { consent, consentReady, preferencesOpen, openPreferences, closePreferences, saveConsent } = useSite();
  const [prefs, setPrefs] = useState({ analytics: false, marketing: false, functional: false });

  useEffect(() => {
    if (preferencesOpen) {
      setPrefs({
        analytics: consent?.analytics ?? false,
        marketing: consent?.marketing ?? false,
        functional: consent?.functional ?? false,
      });
    }
  }, [preferencesOpen, consent]);

  useEffect(() => {
    if (!preferencesOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePreferences();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preferencesOpen, closePreferences]);

  if (!consentReady) return null;
  const showBanner = !consent && !preferencesOpen;

  return (
    <>
      {showBanner && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl animate-fade-up rounded-2xl border border-line bg-white p-5 shadow-lift sm:inset-x-6 sm:bottom-6 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <Cookie className="mt-0.5 hidden h-5 w-5 shrink-0 text-gold-700 sm:block" aria-hidden />
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold text-navy">Your privacy, your choice</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                We use essential cookies to run this website. With your permission, we would also like to use analytics
                and marketing cookies to improve it. You can change your choice at any time.{" "}
                <Link href="/cookie-policy" className="font-semibold text-royal underline">
                  Cookie Policy
                </Link>
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button className="btn btn-navy" onClick={() => saveConsent({ analytics: true, marketing: true, functional: true }, "ACCEPT_ALL")}>
                  Accept All
                </button>
                <button className="btn btn-outline" onClick={() => saveConsent({ analytics: false, marketing: false, functional: false }, "REJECT_ALL")}>
                  Reject Non-Essential
                </button>
                <button className="btn text-navy underline-offset-4 hover:underline" onClick={openPreferences}>
                  Customize Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {preferencesOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-navy-900/50 p-3 backdrop-blur-sm sm:items-center" onClick={closePreferences}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-prefs-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="cookie-prefs-title" className="text-xl font-semibold">
                Cookie preferences
              </h2>
              <button aria-label="Close" onClick={closePreferences} className="rounded-full p-2 hover:bg-sand">
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="mt-4 space-y-3">
              {CATEGORIES.map((c) => {
                const locked = "locked" in c && c.locked;
                const checked = locked ? true : prefs[c.key as keyof typeof prefs];
                return (
                  <li key={c.key} className="rounded-xl border border-line p-4">
                    <label className="flex cursor-pointer items-start justify-between gap-4">
                      <span>
                        <span className="block font-semibold text-navy">{c.title}</span>
                        <span className="mt-1 block text-sm text-muted">{c.text}</span>
                      </span>
                      <input
                        type="checkbox"
                        className="mt-1 h-5 w-5 shrink-0 accent-royal"
                        checked={checked}
                        disabled={locked}
                        onChange={(e) => setPrefs((p) => ({ ...p, [c.key]: e.target.checked }))}
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button className="btn btn-navy flex-1" onClick={() => saveConsent(prefs, consent ? "UPDATE" : "CUSTOM")}>
                Save preferences
              </button>
              <button className="btn btn-outline flex-1" onClick={() => saveConsent({ analytics: true, marketing: true, functional: true }, "ACCEPT_ALL")}>
                Accept all
              </button>
            </div>
            {consent && (
              <button
                className="mt-3 w-full text-center text-sm text-muted underline"
                onClick={() => saveConsent({ analytics: false, marketing: false, functional: false }, "WITHDRAW")}
              >
                Withdraw all optional consent
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function CookieSettingsButton({ className }: { className?: string }) {
  const { openPreferences } = useSite();
  return (
    <button type="button" onClick={openPreferences} className={className}>
      Cookie settings
    </button>
  );
}
