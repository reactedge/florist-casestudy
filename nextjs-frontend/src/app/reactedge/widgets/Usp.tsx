"use client";

import { useSyncExternalStore } from "react";
import { WidgetComponent as UspView } from "@reactedge/usp/ssr";
import contract from "../contracts/usp/default.json";

const mobile = "(max-width: 700px)";
function subscribe(update: () => void) {
  const media = window.matchMedia(mobile);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

// A carousel hides inactive slides from assistive technology. Give each
// simultaneously visible desktop message its own single-slide instance.
const panels = contract.data.slides.map(slide => ({ ...contract, data: { slides: [slide] } }));

export default function Usp() {
  const compact = useSyncExternalStore(subscribe, () => window.matchMedia(mobile).matches, () => false);
  return (
    <div className="benefits">
      {compact ? <UspView contract={contract} /> : panels.map(panel => (
        <UspView key={panel.data.slides[0].text} contract={panel} />
      ))}
    </div>
  );
}
