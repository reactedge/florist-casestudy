import { pageMetadata } from "@/lib/page-metadata";
import Offers from "./Home/Offers";
import Story from "./Home/Story";
import Information from "./Home/Information";
import "@/styles/home.css";
import "@/styles/reactedge/faq.css";

export const metadata = pageMetadata({
  path: "/",
  title: "Bristol Florist & Local Flower Delivery",
  description: "Order a hand-tied seasonal bouquet from Poppy & Fern in Bishopston. Local delivery within 24 hours of confirmation in selected Bristol areas.",
});

export default function Home() {
  return (
    <>
      <Offers />
      <Story />
      <Information />
    </>
  );
}
