import Link from "next/link";

// =============================================================================
// Landing page — animated demo of the two live AI employees.
// Two CTAs only: "Get started" and "See the full pack" both lead to /pack
// (the editorial hospitality landing where the full bundle lives).
// =============================================================================

export default function Home() {
  return (
    <main className="bg-gradient-to-b from-stone-50 via-white to-stone-50">
      <Hero />
      <DMScene />
      <PosterScene />
      <ClosingCTA />
    </main>
  );
}

// -- Hero ---------------------------------------------------------------------

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-stone-200">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-stone-50 to-white" />
      <div className="relative mx-auto max-w-5xl px-6 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
          See it in motion
        </p>
        <h1 className="font-display mt-3 text-4xl font-bold text-stone-900 sm:text-5xl">
          Your AI staff, working in the background.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-stone-600">
          Two of your AI employees are live. Customer messages get answered
          automatically. Social posts get drafted in your brand voice.
          Here&apos;s what that looks like.
        </p>
      </div>
    </section>
  );
}

// -- Scene 1: DM auto-reply ---------------------------------------------------

function DMScene() {
  return (
    <section className="border-b border-stone-200 px-6 py-20">
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Customer DM Responder
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-stone-900">
            A customer messages your Instagram. The AI answers.
          </h2>
          <p className="mt-4 text-stone-600">
            Confident factual questions — &quot;Are you open?&quot;,
            &quot;What&apos;s on the menu?&quot;, &quot;Magkano yung
            sisig?&quot; — get an automatic reply within seconds, in the
            customer&apos;s own language. Everything else waits in your inbox
            with a drafted reply ready for one-click approval.
          </p>

          <ul className="mt-6 space-y-2 text-sm text-stone-700">
            <Bullet>
              Replies in English, Tagalog, or Taglish — whatever the customer
              used
            </Bullet>
            <Bullet>
              Pulls hours, prices, allergens, delivery info from your knowledge
              base
            </Bullet>
            <Bullet>Complaints get a holding reply, you handle the rest</Bullet>
          </ul>
        </div>

        <PhoneMockup />
      </div>
    </section>
  );
}

function PhoneMockup() {
  return (
    <div className="mx-auto w-full max-w-[340px]">
      <div className="rounded-[2.5rem] bg-stone-900 p-3 shadow-2xl">
        <div className="overflow-hidden rounded-[2rem] bg-white">
          {/* Phone status bar */}
          <div className="flex items-center justify-between bg-stone-50 px-5 py-2 text-[10px] font-semibold text-stone-600">
            <span>9:41</span>
            <span>●●●●</span>
          </div>

          {/* IG header */}
          <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-rose-400 to-fuchsia-500 text-xs font-bold text-white">
              LR
            </div>
            <div>
              <div className="text-sm font-semibold text-stone-900">
                lola.rosa.kitchen
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-600">
                <span className="demo-pulse inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Active now
              </div>
            </div>
          </div>

          {/* Chat thread */}
          <div className="flex h-[420px] flex-col gap-2 overflow-hidden bg-white px-3 py-4">
            <div className="demo-chat-1 self-start">
              <ChatBubble side="left">
                Hi po! Are you open this Sunday?
              </ChatBubble>
            </div>

            <div className="demo-chat-2 self-end">
              <TypingIndicator />
            </div>

            <div className="demo-chat-3 self-end">
              <ChatBubble side="right">
                Hi po! Yes, open kami Sunday 11am–10pm. See you! 🧡
              </ChatBubble>
            </div>

            <div className="demo-chat-4 self-start">
              <ChatBubble side="left">Magkano yung sisig?</ChatBubble>
            </div>

            <div className="demo-chat-5 self-end">
              <TypingIndicator />
            </div>

            <div className="demo-chat-6 self-end">
              <ChatBubble side="right">
                Sisig is ₱220 po — single serving. Bring an appetite, ang sarap!
                😄
              </ChatBubble>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-stone-200 bg-stone-50 px-4 py-3 text-center text-[10px] text-stone-500">
            Reply sent automatically by AI Restaurant Pack
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({
  side,
  children,
}: {
  side: "left" | "right";
  children: React.ReactNode;
}) {
  if (side === "left") {
    return (
      <div className="max-w-[230px] rounded-2xl rounded-bl-md bg-stone-100 px-3.5 py-2 text-sm text-stone-800">
        {children}
      </div>
    );
  }
  return (
    <div className="max-w-[230px] rounded-2xl rounded-br-md bg-gradient-to-br from-violet-500 to-fuchsia-500 px-3.5 py-2 text-sm text-white shadow-sm">
      {children}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex max-w-[60px] items-center gap-1 rounded-2xl rounded-br-md bg-stone-200 px-3 py-2">
      <span className="demo-typing-dot h-1.5 w-1.5 rounded-full bg-stone-500" />
      <span className="demo-typing-dot h-1.5 w-1.5 rounded-full bg-stone-500" />
      <span className="demo-typing-dot h-1.5 w-1.5 rounded-full bg-stone-500" />
    </div>
  );
}

// -- Scene 2: Post drafting ---------------------------------------------------

function PosterScene() {
  return (
    <section className="border-b border-stone-200 px-6 py-20">
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-2 lg:items-center">
        <PosterMockup />

        <div className="order-first lg:order-last">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Social Media Poster
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-stone-900">
            Two caption drafts. One click to publish.
          </h2>
          <p className="mt-4 text-stone-600">
            Tell the AI what you want to post about — a weekend special, a new
            dish, a staff shout-out — and it generates two captions in your
            restaurant&apos;s voice: a polished one and a casual Taglish one.
            Pick your favorite, attach a photo, publish to Instagram and
            Facebook at once.
          </p>

          <ul className="mt-6 space-y-2 text-sm text-stone-700">
            <Bullet>
              Captions written in your brand voice, never corporate-speak
            </Bullet>
            <Bullet>Auto-resizes your photo to the right Instagram format</Bullet>
            <Bullet>Publishes to Instagram + Facebook Page in the same step</Bullet>
          </ul>
        </div>
      </div>
    </section>
  );
}

function PosterMockup() {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              New post
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900">
              Lola Rosa&apos;s Kitchen
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
            <span className="demo-pulse inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            AI ready
          </div>
        </div>

        {/* Step 1: topic */}
        <div className="demo-post-1 mt-4 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-800">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
            Topic
          </div>
          <div className="mt-1">Weekend special: crispy pata, buy 1 take 1</div>
        </div>

        {/* Step 2: drafts appear */}
        <div className="demo-post-2 mt-3 space-y-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-amber-700">
              <span>FORMAL</span>
              <span className="text-stone-400">Sun morning · 10am</span>
            </div>
            <p className="mt-1 text-sm leading-snug text-stone-800">
              This weekend only — crispy pata, buy one take one. Same Lola Rosa
              crunch, twice the table-share. Reserve early, this one moves fast.
            </p>
            <div className="mt-1.5 text-[10px] text-stone-500">
              #LolaRosasKitchen #AngelesCityEats #CrispyPata
            </div>
          </div>
        </div>

        <div className="demo-post-3 mt-2 space-y-2">
          <div className="rounded-lg border-2 border-amber-400 bg-amber-50 px-3 py-2 shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-semibold text-amber-700">
              <span>CASUAL · TAGLISH</span>
              <span className="text-stone-400">Sun morning · 10am</span>
            </div>
            <p className="mt-1 text-sm leading-snug text-stone-800">
              Crispy pata weekend, mga ka-Lola! 🐷 Buy 1 Take 1 this Saturday +
              Sunday lang. Kainan na — bring the whole barangay.
            </p>
            <div className="mt-1.5 text-[10px] text-stone-500">
              #KapampanganFood #BuyOneTakeOne #LolaRosas
            </div>
          </div>
        </div>

        {/* Step 4: publish button */}
        <div className="demo-post-4 mt-4 flex items-center gap-2">
          <button
            type="button"
            className="flex-1 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md"
          >
            ✓ Published to Instagram + Facebook
          </button>
        </div>
      </div>
    </div>
  );
}

// -- CTA ----------------------------------------------------------------------

function ClosingCTA() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-gradient-to-br from-amber-50 via-white to-stone-50 p-10 text-center shadow-sm">
        <h2 className="font-display text-3xl font-bold text-stone-900">
          Want this running on your restaurant&apos;s accounts?
        </h2>
        <p className="mt-3 text-stone-600">
          We&apos;re onboarding design partners in Angeles City right now. Free
          during beta, two-week setup, you stay in control of every reply.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/pack"
            className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
          >
            Get started
          </Link>
          <Link
            href="/pack"
            className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            See the full pack
          </Link>
        </div>
      </div>
    </section>
  );
}

// -- Bits ---------------------------------------------------------------------

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-1 flex h-4 w-4 flex-none items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">
        ✓
      </span>
      <span>{children}</span>
    </li>
  );
}
