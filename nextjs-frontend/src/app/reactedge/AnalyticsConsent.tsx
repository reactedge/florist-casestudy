"use client";

import { CookieConsent } from "@reactedge/cookie-consent";
import { createContext, useState, type ReactNode } from "react";
import { consentKey, gtmId, privacyPolicyUrl } from "./runtime";

export const AnalyticsAllowed = createContext(false);

export default function AnalyticsConsent({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false);

  function updateConsent(choice: "accepted" | "rejected") {
    const accepted = choice === "accepted";
    setAllowed(accepted);
    // Both GTM and a signalled ContactUs mount stay active until unloaded.
    if (allowed && !accepted) window.location.reload();
  }

  return (
    <AnalyticsAllowed value={allowed}>
      {children}
      <CookieConsent gtmId={gtmId} storageKey={consentKey} privacyPolicyUrl={privacyPolicyUrl} onConsentChange={updateConsent} />
    </AnalyticsAllowed>
  );
}
