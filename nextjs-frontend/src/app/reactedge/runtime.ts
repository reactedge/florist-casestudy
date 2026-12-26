export const contactRuntime = {
  integrations: { cloudflare: { siteKey: process.env.NEXT_PUBLIC_CLOUDFLARE_KEY ?? "" } },
};

export const consentKey = process.env.NEXT_PUBLIC_GTM_COOKIE?.trim() || "myflorist:analytics-consent";
export const privacyPolicyUrl = process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL?.trim() || "/privacy#cookies";
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY?.trim();
export const mapRuntime = apiKey ? { integrations: { googleMaps: { apiKey } } } : undefined;
