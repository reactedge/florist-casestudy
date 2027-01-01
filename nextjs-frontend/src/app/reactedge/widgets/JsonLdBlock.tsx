import { WebsiteJsonLd } from "@reactedge/jsonldblock/ssr";
import { getSiteUrl } from "@/lib/site-config";
import website from "../contracts/jsonldblock/website.json";

export { WidgetComponent as JsonLdBlock } from "@reactedge/jsonldblock/ssr";

export function WebsiteIdentity() {
  return <WebsiteJsonLd contract={website} siteUrl={getSiteUrl()} />;
}
