"use client";

import { Widget } from "@reactedge/contactus";
import { WidgetComponent as ContactUsSSR } from "@reactedge/contactus/ssr";
import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { AnalyticsAllowed } from "../AnalyticsConsent";
import WidgetHost from "../WidgetHost";
import defaults from "../contracts/contactus/default.json";
import { contactRuntime } from "../runtime";
import { prepareFields } from "./contactFields";

type ContactProps = { bouquet?: string; endpoint?: string; journeyUrl?: string };

export default function ContactUs({ bouquet, endpoint, journeyUrl }: ContactProps) {
  const allowed = useContext(AnalyticsAllowed);
  const [mount, setMount] = useState<{ form: Element; host: HTMLElement } | null>(null);
  const runtime = journeyUrl
    ? { integrations: { ...contactRuntime.integrations, contactusApi: { journeyUrl } } }
    : contactRuntime;

  useEffect(() => {
    if (!journeyUrl || !allowed || !mount || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden) return;
      mount.host.dispatchEvent(new Event("feature-seen"));
      observer.disconnect();
    });
    function observeVisibleTab() {
      observer.disconnect();
      if (!document.hidden && mount) observer.observe(mount.form);
    }
    observeVisibleTab();
    document.addEventListener("visibilitychange", observeVisibleTab);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", observeVisibleTab);
    };
  }, [allowed, journeyUrl, mount]);

  function onReady(form: Element, host: HTMLElement) {
    prepareFields(form, bouquet);
    setMount({ form, host });
  }

  const contract = endpoint ? { ...defaults, data: { ...defaults.data, endpoint } } : defaults;
  return (
    <div className="enquiry">
      <WidgetHost widget={Widget} options={{ contract, runtime }} readySelector="[data-contact-form]"
        onReady={onReady}>
        <ContactUsSSR contract={contract} />
      </WidgetHost>
      {contactRuntime.integrations.cloudflare.siteKey && <div id="contactus-turnstile" />}
      <p className="notice">Read how we use your details in our <Link href="/privacy">privacy notice</Link>.</p>
      <Link className="text-link" href="/">Back to home</Link>
    </div>
  );
}
