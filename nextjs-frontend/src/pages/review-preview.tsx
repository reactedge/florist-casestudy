import Head from "next/head";
import { useEffect, useState } from "react";
import { Widget } from "@reactedge/googlereviews";
import { WidgetComponent as GoogleReviewsSSR } from "@reactedge/googlereviews/ssr";
import WidgetHost from "@/app/reactedge/WidgetHost";
import contract from "@/app/reactedge/contracts/googlereviews/default.json";
import { googleReviewsEnabled, reviewsRuntime } from "@/app/reactedge/runtime";
import styles from "@/styles/reactedge/review-preview.module.css";

function mountReviews({ container }: { container: HTMLDivElement }) {
  const placeId = window.frameElement?.getAttribute("data-place-id");
  const { apiKey } = reviewsRuntime.integrations.googleMaps;
  if (placeId && apiKey) {
    Widget({ container, contract, runtime: { integrations: { googleMaps: { apiKey, placeId } } } });
  }
}

function LoadingReviews() {
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setWaiting(false), 8000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status">
      <GoogleReviewsSSR contract={contract} />
      <p>{waiting ? "Looking up reviews…" : "We couldn’t load reviews. Check the Place ID or try again later."}</p>
    </div>
  );
}

export default function ReviewPreview() {
  const [listing, setListing] = useState<{ id: string; empty: boolean }>();
  if (!googleReviewsEnabled) return null;

  function showListing(header: Element) {
    const id = window.frameElement?.getAttribute("data-place-id");
    if (id) setListing({ id, empty: !header.parentElement?.querySelector(".re-widget-reviews__card") });
  }

  return (
    <main className={styles.preview}>
      <Head>
        <title>Google reviews preview | Poppy &amp; Fern</title>
        <meta name="robots" content="noindex" />
      </Head>
      <WidgetHost widget={mountReviews} options={{}} readySelector=".re-widget-reviews__header"
        onReady={showListing}>
        <LoadingReviews />
      </WidgetHost>
      {listing?.empty && <p role="status">No reviews are available for this business.</p>}
      {listing && (
        <a target="_blank" rel="noopener noreferrer" href={`https://search.google.com/local/reviews?placeid=${encodeURIComponent(listing.id)}`}>
          View this business on Google
        </a>
      )}
    </main>
  );
}
