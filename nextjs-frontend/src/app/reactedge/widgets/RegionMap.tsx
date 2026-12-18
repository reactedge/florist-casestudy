"use client";

import { useEffect, useState } from "react";
import { Widget } from "@reactedge/regionmap";
import { WidgetComponent as RegionMapSSR } from "@reactedge/regionmap/ssr";
import WidgetHost from "../WidgetHost";
import contract from "../contracts/regionmap/default.json";
import { mapRuntime } from "../runtime";

// RegionMap owns the Google loader and cannot initialise twice in one document.
let mapHost: HTMLDivElement | undefined;

function mountMap({ container }: { container: HTMLDivElement }) {
  const host = mapHost ?? document.createElement("div");
  container.append(host);
  if (!mapHost) {
    Widget({ container: host, contract, runtime: mapRuntime });
    mapHost = host;
  }
  return host;
}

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
    <WidgetHost widget={mountMap} options={{}} readySelector='[data-widget="regionmap"] > div[style]'>
      <MapPreview />
    </WidgetHost>
  );
}
