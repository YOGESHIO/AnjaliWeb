"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicSettings } from "@/lib/settings";
import { CONSENT_COOKIE, VISITOR_COOKIE, parseConsent, type ConsentState, type EventType } from "@/lib/analytics";

type Attribution = {
  landingPage: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
};

type Ctx = {
  settings: PublicSettings;
  consent: ConsentState | null;
  consentReady: boolean;
  preferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  saveConsent: (c: { analytics: boolean; marketing: boolean; functional: boolean }, action: string) => void;
  track: (type: EventType, label?: string) => void;
  attribution: () => Attribution;
};

const SiteContext = createContext<Ctx | null>(null);

function readCookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function writeCookie(name: string, value: string, days: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Max-Age=${days * 86400}; Path=/; SameSite=Lax${secure}`;
}

function randomId() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

const ATTR_KEY = "aea_attr";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function SiteProvider({ settings, children }: { settings: PublicSettings; children: React.ReactNode }) {
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [consentReady, setConsentReady] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  useEffect(() => {
    const c = parseConsent(readCookie(CONSENT_COOKIE));
    // Ask again when the policy version changes
    setConsent(c && c.v === settings.consentVersion ? c : null);
    setConsentReady(true);

    // First-touch attribution for this browsing session. Kept in sessionStorage only and
    // sent to us solely when the visitor chooses to submit a form.
    try {
      if (!sessionStorage.getItem(ATTR_KEY)) {
        const params = new URLSearchParams(location.search);
        const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : "";
        const attr: Attribution = {
          landingPage: location.pathname,
          referrer: ref.slice(0, 400),
          utmSource: params.get("utm_source") ?? "",
          utmMedium: params.get("utm_medium") ?? "",
          utmCampaign: params.get("utm_campaign") ?? "",
          utmTerm: params.get("utm_term") ?? "",
          utmContent: params.get("utm_content") ?? "",
        };
        sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
      }
    } catch {
      /* storage unavailable */
    }
  }, [settings.consentVersion]);

  const saveConsent = useCallback(
    (c: { analytics: boolean; marketing: boolean; functional: boolean }, action: string) => {
      const state: ConsentState = { id: consent?.id ?? randomId(), v: settings.consentVersion, ...c, ts: Date.now() };
      writeCookie(CONSENT_COOKIE, encodeURIComponent(JSON.stringify(state)), 180);
      if (c.analytics) {
        if (!readCookie(VISITOR_COOKIE)) writeCookie(VISITOR_COOKIE, randomId(), 365);
      } else {
        writeCookie(VISITOR_COOKIE, "", -1);
        // Remove Google Analytics cookies when consent is withdrawn
        document.cookie.split("; ").forEach((ck) => {
          const name = ck.split("=")[0];
          if (name.startsWith("_ga")) {
            document.cookie = `${name}=; Max-Age=0; Path=/`;
            document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${location.hostname}`;
          }
        });
      }
      if (!c.marketing) {
        document.cookie = "_fbp=; Max-Age=0; Path=/";
        document.cookie = `_fbp=; Max-Age=0; Path=/; Domain=.${location.hostname}`;
      }
      const hadTrackers = consent && (consent.analytics || consent.marketing);
      setConsent(state);
      setPreferencesOpen(false);
      fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentId: state.id, ...c, action, policyVersion: state.v }),
        keepalive: true,
      }).catch(() => undefined);
      // Fully unload third-party scripts that were already running
      if (hadTrackers && (!c.analytics || !c.marketing)) setTimeout(() => location.reload(), 300);
    },
    [consent, settings.consentVersion],
  );

  const attribution = useCallback((): Attribution => {
    try {
      const raw = sessionStorage.getItem(ATTR_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
    return { landingPage: location.pathname, referrer: "", utmSource: "", utmMedium: "", utmCampaign: "", utmTerm: "", utmContent: "" };
  }, []);

  const track = useCallback(
    (type: EventType, label?: string) => {
      const attr = attribution();
      const payload = JSON.stringify({
        type,
        label: label?.slice(0, 120),
        path: location.pathname,
        referrer: type === "PAGE_VIEW" ? document.referrer : "",
        utmSource: attr.utmSource,
      });
      // First-party, cookieless event. The pseudonymous visitor id cookie is only present
      // (and read server-side) when analytics consent has been given.
      try {
        if (!navigator.sendBeacon?.("/api/events", new Blob([payload], { type: "application/json" }))) {
          fetch("/api/events", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true });
        }
      } catch {
        /* ignore */
      }
      if (consent?.analytics && window.gtag && type !== "PAGE_VIEW") {
        window.gtag("event", type.toLowerCase(), { event_label: label, page_path: location.pathname });
      }
      if (consent?.marketing && window.fbq && (type === "FORM_SUBMIT" || type === "BOOKING_SUBMIT")) {
        window.fbq("track", type === "BOOKING_SUBMIT" ? "Schedule" : "Lead");
      }
    },
    [attribution, consent],
  );

  const value = useMemo<Ctx>(
    () => ({
      settings,
      consent,
      consentReady,
      preferencesOpen,
      openPreferences: () => setPreferencesOpen(true),
      closePreferences: () => setPreferencesOpen(false),
      saveConsent,
      track,
      attribution,
    }),
    [settings, consent, consentReady, preferencesOpen, saveConsent, track, attribution],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}
