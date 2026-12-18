export function getSiteUrl(): string {
  const value = process.env.SITE_URL?.trim();
  if (!value) throw new Error("Set SITE_URL to the florist website’s public origin before building.");

  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname.replace(/\/+$/, "") || url.search || url.hash) {
    throw new Error("SITE_URL must be an HTTP or HTTPS origin without credentials, a path, query or fragment.");
  }
  return url.origin;
}
