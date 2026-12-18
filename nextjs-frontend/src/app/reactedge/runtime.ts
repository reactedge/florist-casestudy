export const contactRuntime = {
  integrations: { cloudflare: { siteKey: process.env.NEXT_PUBLIC_CLOUDFLARE_KEY ?? "" } },
};

export const consentKey = process.env.NEXT_PUBLIC_COOKIE_STORAGE_KEY?.trim() || "myflorist:analytics-consent";
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY?.trim();
export const mapRuntime = apiKey ? { integrations: { googleMaps: { apiKey } } } : undefined;

export const googleReviewsEnabled = process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_ENABLED === "true";
export const reviewsRuntime = {
  integrations: {
    googleMaps: {
      apiKey,
      placeId: process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID?.trim(),
    },
  },
};
