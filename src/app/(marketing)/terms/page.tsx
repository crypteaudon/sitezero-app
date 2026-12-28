import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "../_components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of service | SiteZero",
  description: "The terms that apply when you use SiteZero.",
};

// Draft for review by a lawyer before launch. Governing law assumes Georgia; confirm.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 12, 2026">
      <p>
        These terms apply when you use SiteZero&apos;s website, build a website preview, or subscribe to a SiteZero plan. By using
        SiteZero, you agree to them. If you&apos;re using SiteZero for a business, you confirm you&apos;re allowed to accept these
        terms for that business.
      </p>

      <h2>Previews</h2>
      <p>
        Website previews are free. They&apos;re built from public business information and stay online for a limited time unless
        claimed. Only the business, or someone authorized to act for it, may claim a preview. We may remove any preview at any time.
      </p>

      <h2>Plans and billing</h2>
      <ul>
        <li>Plans are billed monthly or yearly in advance, at the prices shown when you subscribe.</li>
        <li>Monthly plans have no minimum term. You can cancel anytime, and cancellation takes effect at the end of the current billing period.</li>
        <li>One-time setup fees apply only when you choose a done-for-you build-out, and are charged when you subscribe.</li>
        <li>Fees already paid are not refundable, except where the law requires otherwise.</li>
        <li>We may change prices with at least 30 days&apos; notice by email. Changes apply from your next billing period.</li>
      </ul>

      <h2>Your domain and content</h2>
      <p>
        Domains we register for you are registered in your name. You own your business information, photos and other content you
        provide, and you give us permission to use them to build, host and operate your website. You&apos;re responsible for making
        sure the content on your site is accurate and that you have the right to use it.
      </p>
      <p>
        The designs, templates and software that make up SiteZero belong to us. While your plan is active, you may use them as part
        of your SiteZero website.
      </p>

      <h2>Acceptable use</h2>
      <p>You agree not to use SiteZero to:</p>
      <ul>
        <li>publish anything unlawful, misleading or infringing;</li>
        <li>claim or impersonate a business you aren&apos;t authorized to represent;</li>
        <li>send spam or abusive messages through your site&apos;s forms, texting or chat features;</li>
        <li>interfere with the security or operation of SiteZero; or</li>
        <li>
          copy, scrape, resell or imitate SiteZero&apos;s designs, templates, text or software, or use automated tools to collect
          data from mysitezero.com. Search engines and AI assistants reading our public pages are welcome.
        </li>
      </ul>
      <p>We may suspend or remove sites that break these rules.</p>

      <h2>Third-party services</h2>
      <p>
        Some features rely on third-party services, such as payment processing, texting, booking and AI phone answering. Your use of
        those features may also be subject to those providers&apos; terms, and we aren&apos;t responsible for their outages.
      </p>

      <h2>Cancellation and termination</h2>
      <p>
        When your plan ends, your site goes offline and your domain remains yours. We may end or suspend service if you break these
        terms or don&apos;t pay, after giving notice where we reasonably can.
      </p>

      <h2>Disclaimers</h2>
      <p>
        SiteZero is provided &ldquo;as is.&rdquo; We work to keep it running, but we don&apos;t promise it will be uninterrupted or
        error-free, or that your site will produce any particular number of calls, leads or search rankings.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the extent the law allows, SiteZero isn&apos;t liable for indirect, incidental or consequential damages, or for lost
        profits or revenue. Our total liability for any claim is limited to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of the State of Georgia, without regard to its conflict-of-law rules.</p>

      <h2>Changes to these terms</h2>
      <p>We may update these terms. We&apos;ll update the date at the top of this page and notify customers of significant changes by email.</p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? <Link href="/contact">Send us a message</Link>.
      </p>
    </LegalPage>
  );
}
