import CategoryFaq from "../reactedge/widgets/CategoryFaq";
import { Truck } from "lucide-react";
import Delivery from "./Information/Delivery";
import { mapRuntime } from "../reactedge/runtime";

export default function Information() {
  return (
    <div className="information">
      <div id="faqs">
        <CategoryFaq />
      </div>
      <Delivery mapEnabled={Boolean(mapRuntime)}>
        <p className="label"><Truck aria-hidden /> Local delivery</p>
        <h2 id="delivery-title">Flowers within <em>24 hours</em></h2>
        <p>We deliver within 24 hours of order confirmation across these Bristol neighbourhoods.</p>
        <ul>
          <li><strong>BS1</strong> City Centre &amp; Harbourside</li>
          <li><strong>BS6</strong> Redland &amp; Cotham</li>
          <li><strong>BS7</strong> Bishopston &amp; Horfield</li>
          <li><strong>BS8</strong> Clifton &amp; Hotwells</li>
        </ul>
      </Delivery>
    </div>
  );
}
