import type { ReactNode } from "react";
import {
  ConsentManagerDialog,
  ConsentManagerProvider,
  CookieBanner,
} from "@c15t/nextjs";
import { ConsentScripts } from "./consent-manager.client";

export function ConsentManager({ children }: { children: ReactNode }) {
  return (
    <ConsentManagerProvider
      options={{
        mode: "offline",
        ignoreGeoLocation: true,
        consentCategories: ["necessary", "marketing", "measurement"],
        legalLinks: {
          privacyPolicy: {
            href: "/policies/privacy",
            label: "Privacy Policy",
          },
          cookiePolicy: {
            href: "/policies/cookies",
            label: "Cookie Policy",
          },
          termsOfService: {
            href: "/policies/terms",
            label: "Terms and Conditions",
          },
        },
      }}
    >
      <CookieBanner
        legalLinks={["privacyPolicy", "termsOfService", "cookiePolicy"]}
      />
      <ConsentManagerDialog />
      <ConsentScripts />
      {children}
    </ConsentManagerProvider>
  );
}
