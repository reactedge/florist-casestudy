import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sprout } from "lucide-react";
import { CardContent } from "@/components/Cards";

export default function Story() {
  return (
    <section id="story" aria-labelledby="story-title">
      <CardContent className="story">
        <Image src="/5409710.webp" alt="Florist arranging fresh flowers at a wooden workbench" width={720} height={510} />
        <div>
          <p className="label"><Sprout /> Our story</p>
          <h2 id="story-title">Your local <em>Bristol florist</em></h2>
          <p>We’re Poppy &amp; Fern, a small independent flower studio in Bishopston, Bristol.</p>
          <p>Each morning we pick out the stems that catch our eye at market. Back at the bench, we tie each bouquet by hand,
            mixing bold colours with a little wild greenery.</p>
          <Link className="text-link" href="/contact">Talk to a florist <ArrowUpRight /></Link>
        </div>
      </CardContent>
    </section>
  );
}
