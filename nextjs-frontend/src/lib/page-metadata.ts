import website from "@/app/reactedge/contracts/jsonldblock/website.json";
import type { Metadata } from "next";
import { offers } from "@/data/offers";

export const siteName = website.data.structured.initialContent.name;

type PageDetails = {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt?: string;
};

export function pageMetadata({ path, title, description, image, imageAlt }: PageDetails): Metadata {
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
      images: [image ? { url: image, alt: imageAlt } : { url: offers[0].image, alt: offers[0].alt }],
    },
  };
}
