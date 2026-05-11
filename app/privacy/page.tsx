import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — AI Restaurant Pack",
};

export default function PrivacyPage() {
  const lastUpdated = "2026-05-11";

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Legal
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-stone-500">Last updated: {lastUpdated}</p>
      </header>

      <div className="prose prose-stone max-w-none space-y-6 text-sm leading-6 text-stone-700">
        <Section title="Who we are">
          <p>
            AI Restaurant Pack (&quot;the Service&quot;) is a tool that helps independent
            restaurants generate social media posts and reply to customer messages on
            Instagram and Facebook using AI. This policy explains what data the Service
            collects, why, and what your rights are.
          </p>
          <p>
            The Service is operated by Superb Labs. For any privacy question, contact
            us at <a href="mailto:arca3@briarbear.ai" className="text-amber-700 underline">arca3@briarbear.ai</a>.
          </p>
        </Section>

        <Section title="Who this policy covers">
          <p>This policy applies to two groups of people:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Restaurant owners</strong> who connect their Instagram or Facebook
              accounts to the Service.
            </li>
            <li>
              <strong>Customers of those restaurants</strong> whose direct messages
              (DMs) are received and processed by the Service in order to draft or send
              replies.
            </li>
          </ul>
        </Section>

        <Section title="What we collect">
          <h3 className="font-semibold text-stone-900">From restaurant owners</h3>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              Restaurant configuration: name, cuisine, city, signature dishes,
              brand-voice description, audience, posting cadence, and any free-text
              knowledge base entries (hours, menu, policies) you choose to enter.
            </li>
            <li>
              Instagram account info: Instagram Business user ID, username, and a
              long-lived access token issued by Meta.
            </li>
            <li>
              Facebook Page info: Page ID, Page name, and a long-lived Page access
              token issued by Meta.
            </li>
          </ul>

          <h3 className="mt-4 font-semibold text-stone-900">From customers of the restaurant</h3>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              The text of direct messages sent to the restaurant&apos;s connected
              Instagram or Facebook Page.
            </li>
            <li>
              The sender&apos;s platform-scoped ID, display name or username (as
              provided by Meta), and message timestamp.
            </li>
          </ul>
          <p className="mt-2">
            We do not collect phone numbers, email addresses, payment information, or
            location data. We do not use cookies for advertising or cross-site tracking.
          </p>
        </Section>

        <Section title="Why we collect it">
          <ul className="list-disc space-y-1 pl-6">
            <li>
              Restaurant configuration is used to shape AI-generated posts and replies
              so they sound like the restaurant.
            </li>
            <li>
              Access tokens are used to receive incoming DMs and to send replies or
              publish posts on the restaurant&apos;s behalf — only after the owner
              connects their account.
            </li>
            <li>
              Customer DMs are processed so the AI can draft a reply or, for confident
              factual questions, send one automatically. The owner approves or
              overrides AI behavior at any time.
            </li>
          </ul>
        </Section>

        <Section title="How AI processing works">
          <p>
            Incoming DMs and restaurant configuration are sent to Google&apos;s Gemini
            API to generate the AI response. Google processes this data under their own
            terms — see{" "}
            <a
              href="https://ai.google.dev/gemini-api/terms"
              className="text-amber-700 underline"
              target="_blank"
              rel="noreferrer"
            >
              Gemini API Terms
            </a>{" "}
            and{" "}
            <a
              href="https://policies.google.com/privacy"
              className="text-amber-700 underline"
              target="_blank"
              rel="noreferrer"
            >
              Google&apos;s Privacy Policy
            </a>
            . We do not use customer message contents to train any AI model.
          </p>
        </Section>

        <Section title="How long we keep data">
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Customer DMs</strong> are automatically deleted from our systems
              <strong> 3 days</strong> after they were received. We also cap stored DMs
              at the 100 most recent per restaurant.
            </li>
            <li>
              <strong>Restaurant configuration</strong> is kept for as long as the
              restaurant uses the Service. It can be deleted at any time from the
              Settings page.
            </li>
            <li>
              <strong>Instagram and Facebook access tokens</strong> are kept until the
              restaurant disconnects the account or the token is revoked by Meta.
            </li>
          </ul>
        </Section>

        <Section title="Who we share data with">
          <p>
            We do not sell, rent, or share personal data with third parties for
            marketing. The only third parties that process data on our behalf are:
          </p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Meta Platforms</strong> — for receiving and sending Instagram /
              Facebook messages and publishing posts.
            </li>
            <li>
              <strong>Google (Gemini API)</strong> — for AI-generated drafts and replies.
            </li>
            <li>
              <strong>Vercel</strong> — for hosting the Service.
            </li>
          </ul>
        </Section>

        <Section title="Your rights">
          <p>You can at any time:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Disconnect Instagram or Facebook from the <Link href="/settings" className="text-amber-700 underline">Settings page</Link>.</li>
            <li>Reset or delete your restaurant configuration from the same page.</li>
            <li>
              Request a copy or full deletion of any data we hold about you by emailing{" "}
              <a href="mailto:arca3@briarbear.ai" className="text-amber-700 underline">arca3@briarbear.ai</a>.
              We respond within 30 days.
            </li>
          </ul>
          <p>
            If you are a customer of a restaurant that uses the Service and want your
            messages removed sooner than the 3-day automatic expiry, email us and we
            will purge them within 7 days.
          </p>
        </Section>

        <Section title="Security">
          <p>
            Access tokens and DM contents are stored on the server filesystem with
            standard hosting-provider access controls. The Service is operated as a
            small private beta — we do not represent that it meets enterprise
            security standards. Do not enter sensitive personal data (medical
            information, government IDs, financial details) into the Service.
          </p>
        </Section>

        <Section title="Children">
          <p>
            The Service is not directed to children under 13 and we do not knowingly
            collect data from them. If you believe a child has sent a DM that we have
            stored, email us and we will delete it.
          </p>
        </Section>

        <Section title="Changes to this policy">
          <p>
            We may update this policy as the Service evolves. The &quot;Last
            updated&quot; date at the top of this page always reflects the current
            version. Material changes will be communicated to connected restaurants
            via email.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions, deletion requests, or any other privacy concern:{" "}
            <a href="mailto:arca3@briarbear.ai" className="text-amber-700 underline">arca3@briarbear.ai</a>.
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
