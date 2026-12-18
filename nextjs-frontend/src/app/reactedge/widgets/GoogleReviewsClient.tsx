"use client";

import { useState, type FormEvent } from "react";
import ReviewFrame from "./GoogleReviewsClient/ReviewFrame";

export default function GoogleReviewsClient() {
  const [lookup, setLookup] = useState({ id: "", attempt: 0 });

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(new FormData(event.currentTarget).get("placeId")).trim();
    setLookup(previous => ({ id, attempt: previous.attempt + 1 }));
  }

  return (
    <div className="reviews-preview">
      <form onSubmit={preview}>
        <label htmlFor="review-place">Google Place ID</label>
        <div className="reviews-fields">
          <input id="review-place" name="placeId" placeholder="Paste a Place ID" autoComplete="off" spellCheck={false}
            required pattern="\s*[A-Za-z0-9_\-]+\s*" title="Paste just the Place ID, without a Google Maps link." />
          <button type="submit" className="button">Show reviews</button>
        </div>
      </form>
      {lookup.id && <ReviewFrame key={lookup.attempt} placeId={lookup.id} />}
    </div>
  );
}
