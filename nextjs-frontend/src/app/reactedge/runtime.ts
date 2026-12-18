export const contactRuntime = {
  integrations: { cloudflare: { siteKey: process.env.NEXT_PUBLIC_CLOUDFLARE_KEY ?? "" } },
};

export const consentKey = process.env.NEXT_PUBLIC_COOKIE_STORAGE_KEY?.trim() || "myflorist:analytics-consent";
export const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
