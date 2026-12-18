"use client";

import { useEffect, useState } from "react";
import { Widget } from "@reactedge/regionmap";
import { WidgetComponent as RegionMapSSR } from "@reactedge/regionmap/ssr";
import WidgetHost from "../WidgetHost";
import contract from "../contracts/regionmap/default.json";
import { mapRuntime } from "../runtime";

function MapPreview() {
  const [unavailable, setUnavailable] = useState(!mapRuntime);
  useEffect(() => {
    const timeout = setTimeout(() => setUnavailable(true), 10000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <>
      <RegionMapSSR contract={contract} />
      <p role="status">{unavailable ? "Map unavailable. See the postcode list for delivery areas." : "Loading map…"}</p>
    </>
  );
}

export default function RegionMap() {
  if (!mapRuntime) return <MapPreview />;

  return (
    <WidgetHost widget={Widget} options={{ contract, runtime: mapRuntime }} readySelector='[data-widget="regionmap"] > div[style]'>
      <MapPreview />
    </WidgetHost>
  );
}
