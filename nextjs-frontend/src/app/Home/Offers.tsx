"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Sun } from "lucide-react";
import { HeroCard } from "@/components/Cards";
import { offers } from "@/data/offers";

export default function Offers() {
  const [index, setIndex] = useState(0);
  const offer = offers[index];
  const step = (amount: number) => setIndex((index + amount + offers.length) % offers.length);
  return (
    <section aria-label="Seasonal offers" aria-roledescription="carousel">
      <HeroCard className="offers">
        <div className="copy">
          <p className="label"><Sun /> Seasonal offer</p>
          <div aria-live="polite" aria-atomic="true">
            <h1><span className="sr">Poppy &amp; Fern, Bristol florist. </span>{offer.first} <em>{offer.last}</em></h1>
            <p>{offer.text}</p>
            <span className="sr">From £{offer.price}</span>
          </div>
          <Link className="button" href={`/contact?bouquet=${encodeURIComponent(offer.name)}`}>
            Enquire now<span className="sr"> about {offer.name}</span> <ArrowRight />
          </Link>
          <div className="controls">
            <button aria-label="Previous offer" onClick={() => step(-1)}><ArrowLeft /></button>
            <button aria-label="Next offer" onClick={() => step(1)}><ArrowRight /></button>
            <span>0{index + 1}</span>
            <progress aria-label="Offer number" value={index + 1} max={offers.length} />
            <span>0{offers.length}</span>
          </div>
        </div>
        <div className="visual">
          <Image src={offer.image} alt={offer.alt} fill sizes="(max-width: 700px) 100vw, 55vw" preload />
          <div className="price" aria-hidden="true">From <b>£{offer.price}</b></div>
        </div>
      </HeroCard>
    </section>
  );
}
