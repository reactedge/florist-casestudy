import { CookieConsent } from "@reactedge/cookie-consent";
import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-config";
import { siteName } from "@/lib/page-metadata";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "@/styles/globals.css";
import "@/styles/reactedge/usp.css";
import "@/styles/reactedge/menu.css";
import "@/styles/reactedge/cookie-consent.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: siteName,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main className="wrap" id="main">{children}</main>
        <Footer />
        <CookieConsent gtmId={process.env.NEXT_PUBLIC_GTM_ID} storageKey="myflorist:analytics-consent" />
      </body>
    </html>
  );
}
