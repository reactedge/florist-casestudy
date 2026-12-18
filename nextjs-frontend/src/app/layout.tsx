import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "@/styles/globals.css";
import "@/styles/reactedge/usp.css";
import "@/styles/reactedge/menu.css";

export const metadata: Metadata = {
  title: { default: "Poppy & Fern | Independent Bristol Florist", template: "%s | Poppy & Fern" },
  description: "Seasonal hand-tied bouquets from an independent Bristol florist, with local delivery within 24 hours.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main className="wrap" id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
