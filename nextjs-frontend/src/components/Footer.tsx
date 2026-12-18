import Logo from "./Logo";
import MegaMenu from "@/app/reactedge/widgets/MegaMenu";

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Logo />
        <MegaMenu footer />
        <small>© {new Date().getFullYear()} Poppy &amp; Fern · Bristol, UK</small>
      </div>
    </footer>
  );
}
