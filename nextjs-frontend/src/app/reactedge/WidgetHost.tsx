"use client";

import { useRef, useState, type ReactNode } from "react";

type WidgetHostProps<Options extends object> = {
  widget: (props: Options & { container: HTMLDivElement }) => void | HTMLDivElement;
  options: Options;
  readySelector: string;
  onReady?: (element: Element, host: HTMLDivElement) => void;
  children: ReactNode;
};

// These packages create a separate React root. Keep the server content visible
// until the widget has rendered its UI, including inside an open shadow root.
export default function WidgetHost<Options extends object>({
  widget, options, readySelector, onReady, children,
}: WidgetHostProps<Options>) {
  const mounted = useRef<{ container: HTMLDivElement; host: HTMLDivElement } | null>(null);
  const [ready, setReady] = useState(false);

  function attach(container: HTMLDivElement | null) {
    if (!container || ready) return;
    if (mounted.current?.container !== container) {
      try {
        // A widget can return an existing host when it survives route changes.
        const host = widget({ ...options, container }) ?? container;
        mounted.current = { container, host };
      } catch (error) {
        console.error("Failed to mount ReactEdge widget", error);
        return;
      }
    }

    const { host } = mounted.current;
    const root = host.shadowRoot ?? host;
    const observer = new MutationObserver(checkReady);
    function checkReady() {
      const element = root.querySelector(readySelector);
      if (element) {
        observer.disconnect();
        onReady?.(element, host);
        setReady(true);
      }
    }

    observer.observe(root, { childList: true, subtree: true });
    checkReady();
    return () => observer.disconnect();
  }

  return (
    <>
      {!ready && children}
      <div hidden={!ready} ref={attach} />
    </>
  );
}
