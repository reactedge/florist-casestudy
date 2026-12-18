"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, List, Map } from "lucide-react";
import { CardContent } from "@/components/Cards";

const RegionMap = dynamic(() => import("@/app/reactedge/widgets/RegionMap"));

export default function Delivery({ children, mapEnabled }: { children: ReactNode; mapEnabled: boolean }) {
  const [view, setView] = useState<"initial" | "map" | "list">("initial");
  const showingMap = view === "map";

  return (
    <section id="delivery" aria-label="Local delivery">
      <CardContent className="delivery">
        <div className="delivery-faces" data-flipped={showingMap}>
          <div className="delivery-list" inert={showingMap}>{children}</div>
          {mapEnabled && (
            <div className="delivery-map" id="delivery-map" inert={!showingMap}>
              {view !== "initial" && <RegionMap />}
            </div>
          )}
        </div>
        <div className="delivery-actions">
          {mapEnabled && (
            <button type="button" className="button" aria-controls="delivery-map" aria-expanded={showingMap}
              onClick={() => setView(showingMap ? "list" : "map")}>
              {showingMap ? <List aria-hidden /> : <Map aria-hidden />}
              {showingMap ? "View list" : "View map"}
            </button>
          )}
          <Link className="text-link" href="/contact">Check your postcode <ArrowUpRight aria-hidden /></Link>
        </div>
      </CardContent>
    </section>
  );
}
