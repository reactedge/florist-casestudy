import story from "../reactedge/contracts/cmsblock/florist-banner.json";
import { CardContent } from "@/components/Cards";
import { WidgetComponent as CmsBlock } from "@reactedge/cmsblock/ssr";

export default function Story() {
  return (
    <section id="story" aria-label={story.data.structured.initialContent.title}>
      <CardContent className="story">
        <CmsBlock contract={story} />
      </CardContent>
    </section>
  );
}
