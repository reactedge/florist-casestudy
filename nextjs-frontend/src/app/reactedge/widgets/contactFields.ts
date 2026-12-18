import { useEffect, useState } from "react";

// The published client renders sibling labels and offers no field defaults.
// Supply accessible names and pass the offer through the widget's normal input events.
export function prepareFields(form: Element, bouquet?: string) {
  for (const control of form.querySelectorAll<HTMLElement>("input, textarea, select")) {
    const name = control.dataset.fieldName ?? "reason";
    control.id = "enquiry-" + name;
    const label = control.parentElement?.querySelector("label");
    if (label) label.htmlFor = control.id;
    if (name === "name" || name === "email") control.setAttribute("autocomplete", name);
  }
  const message = form.querySelector("textarea");
  const reason = form.querySelector("select");
  if (message) message.maxLength = 2000;
  if (!message || !reason) return;
  reason.value = bouquet ? "bouquet" : "general";
  reason.dispatchEvent(new Event("change", { bubbles: true }));
  if (bouquet && !message.value) {
    message.setRangeText(`I’m interested in the ${bouquet} bouquet. `);
    message.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

// ContactUs 0.3.9 reports submission failures through its activity event.
export function useContactError() {
  const [error, setError] = useState("");
  useEffect(() => {
    function report(event: Event) {
      if (!(event instanceof CustomEvent) || event.detail?.widget !== "contactus") return;
      const { phase, level } = event.detail;
      if (phase === "submit") {
        setError(level === "error" ? "We couldn’t confirm delivery. Please check your details and try again." : "");
      }
      if (phase === "turnstile-load") setError("Verification couldn’t load. Please refresh the page.");
    }
    window.addEventListener("reactedge:activity", report);
    return () => window.removeEventListener("reactedge:activity", report);
  }, []);
  return error;
}
