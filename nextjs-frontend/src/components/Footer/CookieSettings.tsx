"use client";

import { useEffect, useState } from "react";
import { consentKey, gtmId } from "@/app/reactedge/runtime";

export default function CookieSettings() {
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!gtmId) return;
    // Unmounting the tag manager cannot stop scripts already running in another tab.
    function onStorage(event: StorageEvent) {
      if (event.key === consentKey && event.oldValue === "accepted" && event.newValue !== "accepted") {
        window.location.reload();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function reopen() {
    try {
      const wasAccepted = localStorage.getItem(consentKey) === "accepted";
      localStorage.removeItem(consentKey);
      if (gtmId && wasAccepted) {
        window.location.reload();
        return;
      }
      // The widget listens for storage changes, but browsers only notify other tabs.
      window.dispatchEvent(new StorageEvent("storage", { key: consentKey }));
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".cookie-consent button")?.focus());
    } catch {
      setUnavailable(true);
    }
  }

  return (
    <>
      <button type="button" onClick={reopen}>Cookie settings</button>
      {unavailable && <span role="alert">Your browser has blocked access to cookie settings.</span>}
    </>
  );
}
