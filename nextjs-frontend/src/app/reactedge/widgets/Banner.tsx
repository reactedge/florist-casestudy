"use client";

import { WidgetComponent } from "@reactedge/banner";
import contract from "../contracts/banner/home.json";

export default function Banner() {
  return (
    <section aria-label="Seasonal offers">
      <h1 className="sr">Poppy &amp; Fern, Bristol florist.</h1>
      <div className="home-banner">
        <WidgetComponent contract={contract} />
      </div>
    </section>
  );
}
