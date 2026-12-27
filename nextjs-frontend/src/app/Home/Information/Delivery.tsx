"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, List, Map } from "lucide-react";
import { CardContent } from "@/components/Cards";

const RegionMap = dynamic(() => import("@/app/reactedge/widgets/RegionMap"));

type DeliveryProps = {
  children: ReactNode;
  mapEnabled: boolean;
  actions: { href: string; label: string; className: string }[];
};

export default function Delivery({ children, mapEnabled, actions }: DeliveryProps) {
  const map = actions.find(action => action.href === "#delivery-map");
  const links = actions.filter(action => action.href !== "#delivery-map");
  const [view, setView] = useState<"initial" | "map" | "list">("initial");
  const showingMap = view === "map";

  return (
    <section id="delivery" aria-label="Local delivery">
      <CardContent className="delivery">
        <div className="delivery-faces" data-flipped={showingMap}>
          <div className="delivery-list" inert={showingMap}>{children}</div>
          {mapEnabled && map && (
            <div className="delivery-map" id="delivery-map" inert={!showingMap}>
              {view !== "initial" && <RegionMap />}
            </div>
          )}
        </div>
        <div className="delivery-actions">
          {mapEnabled && map && (
            <button type="button" className={`button ${map.className}`} aria-controls="delivery-map" aria-expanded={showingMap}
              onClick={() => setView(showingMap ? "list" : "map")}>
              {showingMap ? <List aria-hidden /> : <Map aria-hidden />}
              {showingMap ? "View list" : map.label}
            </button>
          )}
          {links.map(({ href, label, className }) => (
            <Link key={href} className={`text-link ${className}`} href={href}>{label} <ArrowUpRight aria-hidden /></Link>
          ))}
        </div>
      </CardContent>
    </section>
  );
}
