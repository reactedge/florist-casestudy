import { pageMetadata } from "@/lib/page-metadata";
import Banner from "./reactedge/widgets/Banner";
import Story from "./Home/Story";
import Information from "./Home/Information";
import "@/styles/home.css";
import "@/styles/reactedge/faq.css";

export const metadata = pageMetadata({
  path: "/",
  title: "ReactEdge Widget Demo – Banner, CMSBlock & RegionMap",
  description: "Meet Poppy & Fern, a fictional Bristol florist. Explore ReactEdge Banner, read our story in CMSBlock and flip the delivery card to see RegionMap.",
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
