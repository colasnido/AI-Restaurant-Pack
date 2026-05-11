import Link from "next/link";

export const metadata = {
  title: "Terms of Service — AI Restaurant Pack",
};

export default function TermsPage() {
  const lastUpdated = "2026-05-11";

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Legal
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Terms of Service</h1>
        <p className="mt-2 text-sm text-stone-500">Last updated: {lastUpdated}</p>
      </header>

      <div className="prose prose-stone max-w-none space-y-6 text-sm leading-6 text-stone-700">
        <Section title="1. Agreement">
          <p>
            These Terms of Service (&quot;Terms&quot;) govern your use of AI Restaurant
            Pack (&quot;the Service&quot;), operated by Superb Labs (&quot;we&quot;,
            &quot;us&quot;). By connecting your Instagram or Facebook account, or by
            otherwise using the Service, you agree to these Terms. If you do not
            agree, do not use the Service.
          </p>
        </Section>

        <Section title="2. Who can use the Service">
          <p>
            The Service is intended for restaurant owners and their authorized staff.
            You must be at least 18 years old, legally able to enter contracts, and the
            authorized operator of the Instagram and Facebook accounts you connect. You
            are responsible for keeping your access credentials secure.
          </p>
        </Section>

        <Section title="3. What the Service does">
          <p>The Service uses AI to:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Generate draft social media posts in your restaurant&apos;s brand voice.</li>
            <li>
              Publish those posts to your connected Instagram and/or Facebook accounts
              when you approve them.
            </li>
            <li>
              Receive direct messages from customers and either draft replies for your
              approval or, for clear factual questions you have authorized auto-reply
              on, send replies automatically.
            </li>
          </ul>
          <p>
            AI-generated content is suggestive, not authoritative. You are responsible
            for reviewing posts and replies before they go live, and for any content
            published from your accounts via the Service.
          </p>
        </Section>

        <Section title="4. Your responsibilities">
          <ul className="list-disc space-y-1 pl-6">
            <li>
              You will only connect accounts that you legitimately operate or have
              written permission to operate.
            </li>
            <li>
              You will not use the Service to send spam, harass anyone, impersonate
              another person or business, or violate any law.
            </li>
            <li>
              You will comply with Meta&apos;s{" "}
              <a
                href="https://www.facebook.com/terms"
                className="text-amber-700 underline"
                target="_blank"
                rel="noreferrer"
              >
                Facebook Terms
              </a>
              ,{" "}
              <a
                href="https://help.instagram.com/581066165581870"
                className="text-amber-700 underline"
                target="_blank"
                rel="noreferrer"
              >
                Instagram Terms
              </a>
              , and Meta&apos;s Platform Policies. Repeated violations may cause Meta
              to suspend your account.
            </li>
            <li>
              You will not enter unlawful, harmful, or misleading content into the
              restaurant configuration or knowledge base fields.
            </li>
          </ul>
        </Section>

        <Section title="5. AI output disclaimer">
          <p>
            AI-generated drafts and auto-replies may be inaccurate, incomplete, or
            inappropriate for a given situation. The Service can &quot;hallucinate&quot;
            facts. You are solely responsible for content published or sent from your
            connected accounts, including AI-generated content that was auto-sent
            under settings you enabled. We make no warranty that AI output will be
            accurate, error-free, or suitable for any particular purpose.
          </p>
        </Section>

        <Section title="6. Beta status">
          <p>
            The Service is currently in private beta. Features may change, break, or
            be removed without notice. We may pause or limit access while we improve
            the product. Availability is not guaranteed and there are no uptime
            commitments during beta.
          </p>
        </Section>

        <Section title="7. Fees">
          <p>
            During the beta, the Service is provided free of charge to design partners.
            If we introduce paid plans, we will give you written notice and the
            opportunity to accept or decline before any charge is made.
          </p>
        </Section>

        <Section title="8. Data and privacy">
          <p>
            Your data is handled as described in our{" "}
            <Link href="/privacy" className="text-amber-700 underline">
              Privacy Policy
            </Link>
            . By using the Service you also consent to the data practices described
            there.
          </p>
        </Section>

        <Section title="9. Third-party services">
          <p>
            The Service depends on Meta (Instagram, Facebook) and Google (Gemini API)
            to function. These services are operated by third parties under their own
            terms. We are not responsible for outages, policy changes, account
            suspensions, or data loss caused by these third parties.
          </p>
        </Section>

        <Section title="10. Termination">
          <p>
            You can stop using the Service at any time by disconnecting your accounts
            and deleting your restaurant configuration from the{" "}
            <Link href="/settings" className="text-amber-700 underline">
              Settings page
            </Link>
            . We may suspend or terminate your access at any time, with or without
            notice, for any reason — including violation of these Terms or to comply
            with a request from Meta or law enforcement.
          </p>
        </Section>

        <Section title="11. Disclaimer of warranties">
          <p>
            THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot;,
            WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DISCLAIM ALL
            IMPLIED WARRANTIES INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR
            PURPOSE, AND NON-INFRINGEMENT.
          </p>
        </Section>

        <Section title="12. Limitation of liability">
          <p>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE WILL NOT BE LIABLE FOR ANY
            INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, OR PUNITIVE DAMAGES, OR FOR
            ANY LOSS OF PROFITS, REVENUE, DATA, GOODWILL, OR REPUTATION ARISING FROM
            YOUR USE OF THE SERVICE. OUR TOTAL CUMULATIVE LIABILITY TO YOU FOR ALL
            CLAIMS ARISING FROM OR RELATING TO THE SERVICE WILL NOT EXCEED THE GREATER
            OF (A) THE AMOUNT YOU PAID US IN THE TWELVE MONTHS BEFORE THE CLAIM, OR
            (B) ₱5,000 PHP.
          </p>
        </Section>

        <Section title="13. Changes to these Terms">
          <p>
            We may update these Terms as the Service evolves. The &quot;Last
            updated&quot; date at the top reflects the current version. Material
            changes will be communicated to connected restaurants by email. Continued
            use of the Service after changes take effect constitutes acceptance.
          </p>
        </Section>

        <Section title="14. Governing law">
          <p>
            These Terms are governed by the laws of the Republic of the Philippines.
            Any dispute will be resolved in the courts of Angeles City, Pampanga,
            unless otherwise required by applicable consumer protection law.
          </p>
        </Section>

        <Section title="15. Contact">
          <p>
            Questions about these Terms:{" "}
            <a href="mailto:arca3@briarbear.ai" className="text-amber-700 underline">
              arca3@briarbear.ai
            </a>
            .
          </p>
        </Section>
      </div>

      <footer className="mt-12 border-t border-stone-200 pt-6">
        <Link href="/" className="text-sm text-amber-700 underline">
          ← Back to home
        </Link>
      </footer>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-6 mb-3 text-lg font-semibold text-stone-900">{title}</h2>
      {children}
    </section>
  );
}
