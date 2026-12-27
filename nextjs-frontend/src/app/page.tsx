import { pageMetadata } from "@/lib/page-metadata";
import Banner from "./reactedge/widgets/Banner";
import Story from "./Home/Story";
import Information from "./Home/Information";
import "@/styles/home.css";
import "@/styles/reactedge/faq.css";

export const metadata = pageMetadata({
  path: "/",
  title: "ReactEdge Widgets in Next.js – Florist Case Study",
  description:
    "Separate JSON contracts let Poppy & Fern update each CMSBlock, Banner and MegaMenu independently. " +
    "The interactive RegionMap loads only when visitors flip the 24-hour delivery schedule.",
});

export default function Home() {
  return (
    <>
      <Banner />
      <Story />
      <Information />
    </>
  );
}
