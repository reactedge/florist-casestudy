"use client";

import { Widget } from "@reactedge/contactus";
import { WidgetComponent as ContactUsSSR } from "@reactedge/contactus/ssr";
import Link from "next/link";
import WidgetHost from "../WidgetHost";
import contract from "../contracts/contactus/default.json";
import { contactRuntime as runtime } from "../runtime";
import { prepareFields, useContactError } from "./contactFields";

export default function ContactUs({ bouquet }: { bouquet?: string }) {
  const error = useContactError();
  return (
    <div className="enquiry">
      <WidgetHost widget={Widget} options={{ contract, runtime }} readySelector="[data-contact-form]"
        onReady={form => prepareFields(form, bouquet)}>
        <ContactUsSSR contract={contract} />
      </WidgetHost>
      {runtime.integrations.cloudflare.siteKey && <div id="contactus-turnstile" />}
      {error && <p role="alert">{error}</p>}
      <p className="notice">Read how we use your details in our <Link href="/privacy">privacy notice</Link>.</p>
      <Link className="text-link" href="/">Back to home</Link>
    </div>
  );
}
