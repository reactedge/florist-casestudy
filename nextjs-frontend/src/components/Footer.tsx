import Logo from "./Logo";
import MegaMenu from "@/app/reactedge/widgets/MegaMenu";

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Logo />
        <MegaMenu footer />
        <small>
          <span>© {new Date().getFullYear()} Poppy &amp; Fern · Bristol, UK</span>
          <span>Powered by <a href="https://www.reactedge.net/">ReactEdge</a></span>
        </small>
      </div>
    </footer>
  );
}
