import CategoryFaq from "../reactedge/widgets/CategoryFaq";
import { WidgetComponent as CmsBlock } from "@reactedge/cmsblock/ssr";
import region from "../reactedge/contracts/cmsblock/florist-region.json";
import Delivery from "./Information/Delivery";
import { mapRuntime } from "../reactedge/runtime";

// Keep the actions accessible on both sides of the card.
const { structured } = region.data;
const { cta, ...content } = structured.initialContent;
const front = {
  ...region,
  data: { ...region.data, structured: { ...structured, initialContent: { ...content, cta: [] } } },
};

export default function Information() {
  return (
    <div className="information">
      <div id="faqs">
        <CategoryFaq />
      </div>
      <Delivery mapEnabled={Boolean(mapRuntime)} actions={cta}>
        <CmsBlock contract={front} />
      </Delivery>
    </div>
  );
}
