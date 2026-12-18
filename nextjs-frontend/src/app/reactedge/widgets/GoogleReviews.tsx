import { ArrowUpRight, MessageCircle } from "lucide-react";
import { CardContent } from "@/components/Cards";
import { googleReviewsEnabled, reviewsRuntime } from "../runtime";
import GoogleReviewsClient from "./GoogleReviewsClient";
import "@/styles/reactedge/reviews.css";

export default function GoogleReviews() {
  const { apiKey, placeId } = reviewsRuntime.integrations.googleMaps;
  if (!googleReviewsEnabled || (!apiKey && !placeId)) return null;

  return (
    <section aria-labelledby="reviews-title">
      <CardContent className="reviews">
        <div>
          <p className="label"><MessageCircle aria-hidden /> Google reviews</p>
          <h2 id="reviews-title">See reviews for <em>any business</em></h2>
          {apiKey && <p>Paste a Google Place ID to preview reviews for your business or a client’s business.</p>}
          <a className="text-link" target="_blank" rel="noopener noreferrer"
            href="https://developers.google.com/maps/documentation/places/web-service/place-id">
            Find a Place ID <ArrowUpRight aria-hidden />
          </a>
        </div>
        {apiKey && <GoogleReviewsClient />}
        {apiKey && <p className="reviews-help">Enable JavaScript to look up Google reviews.</p>}
        {!apiKey && placeId && (
          <a className="text-link" href={`https://search.google.com/local/reviews?placeid=${encodeURIComponent(placeId)}`}>
            Read reviews on Google <ArrowUpRight aria-hidden />
          </a>
        )}
      </CardContent>
    </section>
  );
}
