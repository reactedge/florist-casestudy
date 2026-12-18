"use client";

import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { Widget } from "@reactedge/megamenu";
import { WidgetComponent as MegaMenuSSR } from "@reactedge/megamenu/ssr";
import WidgetHost from "../WidgetHost";
import contract from "../contracts/megamenu/default.json";
import { main, footerExtras } from "../contracts/megamenu/data.json";

const footerItems = [...main, ...footerExtras];

export default function MegaMenu({ footer = false }: { footer?: boolean }) {
  const bootstrap = footer ? footerItems : main;
  const path = usePathname();
  // ReactEdge replaces its links when crossing the drawer breakpoint.
  const markCurrent = useCallback((nav: HTMLElement | null) => {
    if (!nav) return;
    function update() {
      nav?.querySelectorAll("a").forEach(link => {
        if (link.getAttribute("href") === path) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }
    const observer = new MutationObserver(update);
    observer.observe(nav, { childList: true, subtree: true });
    update();
    return () => observer.disconnect();
  }, [path]);
  return (
    <nav aria-label={footer ? "Footer" : "Main"} ref={markCurrent}>
      <WidgetHost widget={Widget} options={{ contract, bootstrap }} readySelector=".megamenu">
        <MegaMenuSSR contract={contract} bootstrap={bootstrap} />
      </WidgetHost>
    </nav>
  );
}
