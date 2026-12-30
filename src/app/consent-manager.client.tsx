"use client";

import { useEffect, useRef } from "react";
import { useConsentManager } from "@c15t/nextjs/client";
import { GoogleAnalytics } from "@next/third-parties/google";
import GoogleAdSense from "@/components/ads/adsense";

export function ConsentScripts() {
  const { hasConsentFor } = useConsentManager();
  const measurement = hasConsentFor("measurement");
  const marketing =
    hasConsentFor("marketing") &&
    Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
  const previous = useRef({ measurement, marketing });

  useEffect(() => {
    // Unmounting a script does not stop JavaScript that has already run.
    if (
      (previous.current.measurement && !measurement) ||
      (previous.current.marketing && !marketing)
    ) {
      window.location.reload();
    }
    previous.current = { measurement, marketing };
  }, [measurement, marketing]);

  return (
    <>
      {measurement && <GoogleAnalytics gaId="G-Q2M6YCF07C" />}
      {marketing && <GoogleAdSense />}
    </>
  );
}
