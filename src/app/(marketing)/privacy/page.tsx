import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "../_components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy | SiteZero",
  description: "How SiteZero collects, uses and protects information.",
};

// Draft for review by a lawyer before launch. Keep it in step with what the app actually collects.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 12, 2026">
      <p>
        This policy explains what information SiteZero (&ldquo;SiteZero,&rdquo; &ldquo;we&rdquo; or &ldquo;us&rdquo;) collects,
        how we use it, and the choices you have. It covers our website, the website previews we build, and the websites we host for
        our customers.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Public business information.</strong> To build a website preview, we use information a business has made public
          on its Google Business Profile, such as its name, phone number, address, hours, rating, reviews and photos. If the
          profile links to the business&apos;s own website, we also read that site&apos;s public pages for its logo and for what it
          says about its services and service areas, and we draft the preview&apos;s wording from them.
        </li>
        <li>
          <strong>Information you give us.</strong> Your email address when you build a preview or request an audit; your name,
          email, business name and message when you contact us or use the chat; and the website address you ask us to audit.
        </li>
        <li>
          <strong>Customer account and billing information.</strong> When you claim a site, the plan you choose and the details
          needed to run your account. Payments are handled by our payment processor; we don&apos;t store full card numbers.
        </li>
        <li>
          <strong>Information on our customers&apos; websites.</strong> When visitors to a website we host send a service
          request, we process that request on our customer&apos;s behalf so it reaches them.
        </li>
        <li>
          <strong>Approximate location.</strong> When you search for your business, we use the approximate city of your internet
          connection, provided by our hosting provider, to show nearby results first. We don&apos;t store it, and you can change the
          location before searching.
        </li>
        <li>
          <strong>Basic technical information.</strong> Like most websites, our hosting provider records standard information such
          as IP address, browser type and pages requested, to keep the service running and secure.
        </li>
      </ul>

      <h2>How we use information</h2>
      <ul>
        <li>To build, show and host website previews and customer websites.</li>
        <li>To send you your preview link, your audit and follow-up emails about them. You can unsubscribe at any time.</li>
        <li>To reply to your messages and provide support.</li>
        <li>To run your account, process payments and provide the features in your plan.</li>
        <li>To keep our services secure and to comply with the law.</li>
      </ul>
      <p>We don&apos;t sell your personal information.</p>

      <h2>Who we share it with</h2>
      <p>We share information only with service providers that help us run SiteZero, and only as needed for that work:</p>
      <ul>
        <li>Hosting and infrastructure (Vercel)</li>
        <li>Database storage (Supabase)</li>
        <li>Business listing data and photos (Google)</li>
        <li>Drafting website wording from a business&apos;s public pages (Anthropic)</li>
        <li>Payments (our payment processor)</li>
        <li>Customer relationship, messaging and booking tools used in our Site + Leads and Site + AI plans</li>
      </ul>
      <p>We may also share information if required by law or to protect the rights and safety of SiteZero, our customers or others.</p>

      <h2>Previews of your business</h2>
      <p>
        Previews are hidden from search engines and stay online for a limited time unless the business claims them. If we built a
        preview of your business and you&apos;d like it removed, <Link href="/contact?topic=remove">send us a removal request</Link>{" "}
        and we&apos;ll take it down.
      </p>

      <h2>How long we keep information</h2>
      <p>
        We keep information for as long as we need it for the purposes above. Unclaimed previews go offline after their preview
        period. You can ask us to delete information we hold about you at any time.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can ask to see, correct or delete the personal information we hold about you, and you can opt out of marketing emails
        using the link in any email. Depending on where you live, you may have additional rights under local law. To make a
        request, <Link href="/contact">contact us</Link>.
      </p>

      <h2>Security</h2>
      <p>
        We use reasonable safeguards to protect information, including encrypted connections and access controls. No method of
        storing or sending information is completely secure, so we can&apos;t promise absolute security.
      </p>

      <h2>Children</h2>
      <p>SiteZero is a service for businesses and isn&apos;t directed to children under 13. We don&apos;t knowingly collect their information.</p>

      <h2>Changes to this policy</h2>
      <p>If we change this policy, we&apos;ll update the date at the top of this page. Significant changes will be communicated to customers by email.</p>

      <h2>Contact</h2>
      <p>
        Questions about this policy? <Link href="/contact">Send us a message</Link>.
      </p>
    </LegalPage>
  );
}
