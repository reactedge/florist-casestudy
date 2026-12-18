import type { Metadata } from "next";
import { offers } from "@/data/offers";

export const siteName = "Poppy & Fern";

type PageDetails = {
  path: string;
  title: string;
  description: string;
  image?: { url: string; alt: string };
};

export function pageMetadata({ path, title, description, image }: PageDetails): Metadata {
  const fullTitle = `${title} | ${siteName}`;

  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_GB",
      siteName,
      title: fullTitle,
      description,
      url: path,
      images: [image ?? { url: offers[0].image, alt: offers[0].alt }],
    },
  };
}
