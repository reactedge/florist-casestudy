import { JsonLdBlock } from "@/app/reactedge/widgets/JsonLdBlock";
import contract from "@/app/reactedge/contracts/jsonldblock/page-privacy.json";
import { pageMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { HeroCard } from "@/components/Cards";
import "@/styles/privacy.css";

export const metadata = pageMetadata({
  path: "/privacy",
  ...contract.data.structured.initialContent,
});

export default function Privacy() {
  return (
    <article className="privacy">
      <JsonLdBlock contract={contract} />
      <HeroCard><h1>Privacy <em>notice</em></h1></HeroCard>
      <div>
        <p>Poppy &amp; Fern is an independent florist in Bishopston, Bristol. We look after the information you send through this site.</p>
        <h2>Enquiries</h2>
        <p>We collect your name, email address and message to answer your questions and prepare orders at your request.
          A postcode is enough to check delivery. Please leave out payment details and other people’s personal information.</p>
        <h2>Storage and sharing</h2>
        <p>We keep enquiries in our private inbox while we handle your request and any follow-up.
          For email delivery, Cloudflare Turnstile checks for automated submissions and Brevo sends your enquiry to our studio.
          Our hosting provider may process this information to run the service. We don’t sell your details or add you to marketing lists.</p>
        <h2 id="cookies">Cookies and analytics</h2>
        <p>We save your analytics choice in your browser’s local storage. Use Cookie settings to change your choice.</p>
        <p>When analytics is enabled, we only load Google Tag Manager if you accept analytics cookies.
          These cookies help us understand how visitors use the site. We don’t use advertising cookies.</p>
        <p>If you accept analytics, we record when you see, start and submit the contact form.
          Random IDs link those steps to receipt by our service and acceptance by our email provider.
          These analytics exclude your name, email address and message. You can send an enquiry without accepting analytics.</p>
        <p>We serve the photos and typefaces directly from our website.</p>
        <h2>Your information</h2>
        <p>To ask for a copy, correction or deletion of your details, <Link href="/contact">contact the studio</Link> using the email
          address from your original enquiry.</p>
      </div>
    </article>
  );
}
