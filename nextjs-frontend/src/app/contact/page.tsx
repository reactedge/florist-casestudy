import { Mail } from "lucide-react";
import { HeroCard } from "@/components/Cards";
import { offers } from "@/data/offers";
import ContactUs from "../reactedge/widgets/ContactUs";
import "@/styles/contact.css";

export const metadata = {
  title: "Contact our Bristol studio",
  description: "Enquire about a bouquet, arrange collection in Bishopston or check local Bristol delivery.",
};

export default async function Contact({ searchParams }: PageProps<"/contact">) {
  const { bouquet } = await searchParams;
  const selection = offers.find((offer) => offer.name === bouquet);
  return (
    <HeroCard className="contact-page">
      <div>
        <p className="label"><Mail /> Contact</p>
        <h1>Get in <em>touch</em></h1>
        <p>Tell us about the flowers you have in mind. For delivery, include your preferred date, budget and postcode.</p>
        <p>We’ll reply by email to confirm availability and pricing. Your enquiry doesn’t commit you to an order.</p>
      </div>
      <ContactUs key={selection?.name} bouquet={selection?.name} />
    </HeroCard>
  );
}
