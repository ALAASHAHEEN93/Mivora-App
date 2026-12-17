"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function send(body: object) {
  const data = JSON.stringify(body);
  // sendBeacon survives leaving the page (booking links open the provider's site).
  if (navigator.sendBeacon?.("/api/hit", new Blob([data], { type: "text/plain" }))) return;
  fetch("/api/hit", { method: "POST", body: data, keepalive: true }).catch(() => {});
}

/**
 * Cookieless analytics (F-PLAT-08): tells the server "this page was opened" and "a booking link
 * was clicked". Sends only the path or the listing slug; the server keeps daily totals only.
 * Nothing is stored in the browser. Skipped when the browser asks not to be tracked.
 */
export function PageCounter() {
  const pathname = usePathname();

  useEffect(() => {
    if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    send({ p: pathname });
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
      const link = (e.target as Element | null)?.closest?.("a[data-track-booking]");
      const slug = link?.getAttribute("data-track-booking");
      if (slug) send({ b: slug });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
