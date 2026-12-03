"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { EventType } from "@/lib/analytics";
import { useSite } from "./SiteProvider";

export function PageViewTracker() {
  const pathname = usePathname();
  const { track } = useSite();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    track("PAGE_VIEW");
  }, [pathname, track]);
  return null;
}

type TrackedLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  event: EventType;
  label?: string;
};

/** Link that records a conversion event (CTA, WhatsApp, call, email) when clicked. */
export function TrackedLink({ href, event, label, onClick, children, ...rest }: TrackedLinkProps) {
  const { track } = useSite();
  const external = /^(https?:|tel:|mailto:)/.test(href);
  const handle = (e: React.MouseEvent<HTMLAnchorElement>) => {
    track(event, label);
    onClick?.(e);
  };
  if (external) {
    const newTab = href.startsWith("http");
    return (
      <a href={href} onClick={handle} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={handle} {...rest}>
      {children}
    </Link>
  );
}
