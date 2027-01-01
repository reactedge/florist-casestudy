import { JsonLdBlock, WebsiteIdentity } from "@/app/reactedge/widgets/JsonLdBlock";
import contract from "@/app/reactedge/contracts/jsonldblock/page-home.json";
import { pageMetadata } from "@/lib/page-metadata";
import Banner from "./reactedge/widgets/Banner";
import Story from "./Home/Story";
import Information from "./Home/Information";
import "@/styles/home.css";
import "@/styles/reactedge/faq.css";

export const metadata = pageMetadata({
  path: "/",
  ...contract.data.structured.initialContent,
});

export default function Home() {
  return (
    <>
      <WebsiteIdentity />
      <JsonLdBlock contract={contract} />
      <Banner />
      <Story />
      <Information />
    </>
  );
}
