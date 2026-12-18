import Image from "next/image";
import Link from "next/link";

export default function Logo() {
  return (
    <Link className="logo" href="/" aria-label="Poppy & Fern home">
      <Image src="/poppy.svg" alt="" width={46} height={48} />
      Poppy &amp; Fern
    </Link>
  );
}
