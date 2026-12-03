"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useSite } from "./SiteProvider";

/** Loads Google Analytics 4 and Meta Pixel ONLY after the matching consent is given. */
export function ThirdPartyScripts() {
  const { consent, settings } = useSite();
  const pathname = usePathname();
  const ga = /^G-[A-Z0-9]{4,}$/.test(settings.ga4MeasurementId) ? settings.ga4MeasurementId : "";
  const pixel = /^\d{6,20}$/.test(settings.metaPixelId) ? settings.metaPixelId : "";
  const analytics = Boolean(consent?.analytics && ga);
  const marketing = Boolean(consent?.marketing && pixel);

  useEffect(() => {
    if (analytics && window.gtag) window.gtag("event", "page_view", { page_path: pathname });
    if (marketing && window.fbq) window.fbq("track", "PageView");
  }, [pathname, analytics, marketing]);

  return (
    <>
      {analytics && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga}',{anonymize_ip:true,send_page_view:false});`}
          </Script>
        </>
      )}
      {marketing && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');`}
        </Script>
      )}
    </>
  );
}
