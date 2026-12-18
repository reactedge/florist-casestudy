import { useEffect, useRef } from "react";

// Each widget owns its Google loader and React root. A fresh document releases both on the next search.
export default function ReviewFrame({ placeId }: { placeId: string }) {
  const observer = useRef<ResizeObserver | null>(null);
  useEffect(() => () => observer.current?.disconnect(), []);

  function resize(frame: HTMLIFrameElement) {
    const content = frame.contentDocument?.querySelector("main");
    if (!content) return;
    observer.current?.disconnect();
    observer.current = new ResizeObserver(() => {
      frame.height = String(Math.ceil(content.getBoundingClientRect().height));
    });
    observer.current.observe(content);
  }

  return (
    <iframe src="/review-preview" title="Google reviews for the selected business" data-place-id={placeId}
      onLoad={event => resize(event.currentTarget)} />
  );
}
