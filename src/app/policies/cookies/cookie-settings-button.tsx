"use client";

import { useConsentManager } from "@c15t/nextjs/client";
import { Button } from "@/components/ui/button";

export function CookieSettingsButton() {
  const { setIsPrivacyDialogOpen } = useConsentManager();

  return (
    <Button type="button" onClick={() => setIsPrivacyDialogOpen(true)}>
      Cookie settings
    </Button>
  );
}
