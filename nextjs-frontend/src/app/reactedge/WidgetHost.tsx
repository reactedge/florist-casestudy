"use client";

import { useRef, useState, type ReactNode } from "react";

type WidgetHostProps<Options extends object> = {
  widget: (props: Options & { container: HTMLDivElement }) => void;
  options: Options;
  readySelector: string;
  onReady?: (element: Element) => void;
  children: ReactNode;
};

// These packages create a separate React root. Keep the server content visible
// until the widget has rendered its UI, including inside an open shadow root.
export default function WidgetHost<Options extends object>({
  widget, options, readySelector, onReady, children,
}: WidgetHostProps<Options>) {
  const mounted = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  function attach(container: HTMLDivElement | null) {
    if (!container || ready) return;
    if (mounted.current !== container) {
      mounted.current = container;
      try {
        widget({ ...options, container });
      } catch (error) {
        console.error("Failed to mount ReactEdge widget", error);
        return;
      }
    }

    const root = container.shadowRoot ?? container;
    const observer = new MutationObserver(checkReady);
    function checkReady() {
      const element = root.querySelector(readySelector);
      if (element) {
        observer.disconnect();
        onReady?.(element);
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
