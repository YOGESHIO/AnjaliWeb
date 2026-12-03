import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

// Pages read settings/content from Postgres, which is not reachable during the build.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#142B4A",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.seo.defaultTitle, template: s.seo.titleTemplate },
    description: s.seo.defaultDescription,
    keywords: s.seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
    applicationName: s.business.name,
    authors: [{ name: s.business.founderName }],
    openGraph: {
      type: "website",
      siteName: s.business.name,
      locale: "en_IN",
      title: s.seo.defaultTitle,
      description: s.seo.defaultDescription,
      images: s.seo.ogImageUrl ? [{ url: s.seo.ogImageUrl }] : undefined,
    },
    twitter: { card: "summary_large_image", title: s.seo.defaultTitle, description: s.seo.defaultDescription },
    verification: s.seo.googleSiteVerification ? { google: s.seo.googleSiteVerification } : undefined,
    icons: { icon: "/icon.svg" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
