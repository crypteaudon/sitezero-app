import { RevealObserver } from "@/components/motion/RevealObserver";
import { Nav } from "./_components/Nav";
import { SiteFooter } from "./_components/SiteFooter";
import { SupportChat } from "./_components/SupportChat";
import { brand } from "../brand-font";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${brand.variable} min-h-dvh overflow-x-clip bg-surface font-brand text-navy`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Nav />
      <main id="main">{children}</main>
      <SiteFooter />
      <SupportChat />
      <RevealObserver />
    </div>
  );
}
