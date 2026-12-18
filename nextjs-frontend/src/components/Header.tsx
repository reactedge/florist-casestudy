import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Logo from "./Logo";
import MegaMenu from "@/app/reactedge/widgets/MegaMenu";
import Usp from "@/app/reactedge/widgets/Usp";

export default function Header() {
  return (
    <header>
      <Usp />
      <div className="wrap mast">
        <Logo />
        <MegaMenu />
        <Link className="button" href="/contact">Get in touch <ArrowUpRight /></Link>
      </div>
    </header>
  );
}
