"use client";

import { Widget } from "@reactedge/banner";
import { WidgetComponent as BannerSSR } from "@reactedge/banner/ssr";
import { useEffect, useRef } from "react";
import contract from "../contracts/banner/home.json";

export default function Banner() {
  const container = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    if (!container.current || mounted.current) return;
    mounted.current = true;
    Widget({ container: container.current, contract, hydrate: true });
  }, []);

  return (
    <section aria-label="Seasonal offers">
      <h1 className="sr">Poppy &amp; Fern, Bristol florist.</h1>
      <div className="home-banner" ref={container}>
        <BannerSSR contract={contract} />
      </div>
    </section>
  );
}
