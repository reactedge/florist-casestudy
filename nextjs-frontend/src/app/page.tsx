import { pageMetadata } from "@/lib/page-metadata";
import Banner from "./reactedge/widgets/Banner";
import Story from "./Home/Story";
import Information from "./Home/Information";
import "@/styles/home.css";
import "@/styles/reactedge/faq.css";

export const metadata = pageMetadata({
  path: "/",
  title: "ReactEdge Widget Demo – Banner & RegionMap",
  description: "See two ReactEdge widgets in action on a fictional florist site. Watch the animated hero banner, then flip Poppy & Fern’s delivery card to explore RegionMap.",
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
