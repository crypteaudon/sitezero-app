import { Nav } from "./(marketing)/_components/Nav";
import { SiteFooter } from "./(marketing)/_components/SiteFooter";
import { Heading, Lede, PrimaryLink } from "./(marketing)/_components/ui";

// No brand-font import here: the root not-found is part of every route, so importing it
// would preload SiteZero's font on customer sites. This page falls back to system-ui.
export default function NotFound() {
  return (
    <div className="min-h-dvh bg-surface font-brand text-navy">
      <Nav />
      <main className="mx-auto max-w-7xl px-5 py-28 md:px-8">
        <Heading as="h1">This page isn&apos;t here.</Heading>
        <Lede className="mt-6">The link may be old, or the page may have moved.</Lede>
        <PrimaryLink href="/" className="mt-9">
          Go to the home page
        </PrimaryLink>
      </main>
      <SiteFooter />
    </div>
  );
}
