"use client";

import { Widget } from "@reactedge/categoryfaq";
import { WidgetComponent as CategoryFaqSSR } from "@reactedge/categoryfaq/ssr";
import WidgetHost from "../WidgetHost";
import contract from "../contracts/categoryfaq/default.json";
import bootstrap from "../contracts/categoryfaq/home.json";

export default function CategoryFaq() {
  return (
    <WidgetHost widget={Widget} options={{ contract, bootstrap }} readySelector=".categoryfaq__list">
      <CategoryFaqSSR contract={contract} bootstrap={bootstrap} />
    </WidgetHost>
  );
}
