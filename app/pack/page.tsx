import Link from "next/link";
import type { ReactNode } from "react";

// =============================================================================
// Editorial hospitality landing — the "full pack" view of all 6 AI employees.
// Reached only via CTAs on the demo home page.
// =============================================================================

export default function PackPage() {
  return (
    <>
      <Hero />
      <TrustPanel />
      <TeamGrid />
      <HowItWorks />
      <SiteFooter />
    </>
  );
}

// -- Hero ---------------------------------------------------------------------

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-stone-200">
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-br from-amber-50 via-stone-50 to-white"
      />
      <div
        aria-hidden
        className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-5xl items-center gap-12 px-6 py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-stone-700 ring-1 ring-stone-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
            AI employees for independent restaurants
          </span>
          <h1 className="mt-6 font-display text-5xl font-medium leading-[1.05] tracking-tight text-stone-900 sm:text-6xl">
            Hire a team that{" "}
            <span className="italic text-amber-700">actually</span> gets your brand.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-stone-600 sm:text-lg">
            Six AI staff for the recurring digital work — social posts, customer DMs, supplier
            nudges, and more. Drafts only. You stay in charge.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/poster"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-amber-700"
            >
              Try the Social Poster
              <Arrow />
            </Link>
            <Link
              href="/dm-responder"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 shadow-sm transition hover:border-stone-400 hover:bg-stone-50"
            >
              Try the DM Responder
              <Arrow />
            </Link>
          </div>
          <p className="mt-7 text-xs text-stone-500">
            Design-partner phase · 4 Angeles City restaurants onboarding
          </p>
        </div>
        <div className="lg:pl-4">
          <HeroDemoStack />
        </div>
      </div>
    </section>
  );
}

function HeroDemoStack() {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm shadow-sm">
        <span className="text-xs font-medium uppercase tracking-wide text-stone-500">Topic</span>
        <p className="mt-0.5 text-stone-800">Weekend special — crispy pata</p>
      </div>
      <DraftPreview
        angle="Story"
        time="Friday 4:00 PM"
        caption="Lola says — every Friday calls for crispy pata. Skin shattering, meat falling off the bone, sawsawan ready by the time you sit. No air-fryer pretenders."
      />
      <DraftPreview
        angle="Direct offer"
        time="Friday 11:30 AM"
        caption="This weekend only — whole crispy pata for the table, ₱1,250. Walk-in or message us before 5pm Saturday to reserve."
      />
      <DraftPreview
        angle="Engagement question"
        time="Saturday 10:00 AM"
        caption="What's your move with crispy pata — sukang sili, atchara, or rice all the way through? (No wrong answers. Mostly.)"
      />
    </div>
  );
}

function DraftPreview({
  angle,
  caption,
  time,
}: {
  angle: string;
  caption: string;
  time: string;
}) {
  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <header className="mb-2 flex items-center justify-between">
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
          {angle}
        </span>
        <span className="text-xs text-stone-500">{time}</span>
      </header>
      <p className="text-sm leading-relaxed text-stone-700">{caption}</p>
    </article>
  );
}

// -- Trust panel --------------------------------------------------------------

function TrustPanel() {
  return (
    <section className="border-y border-stone-200 bg-white">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            The boring part that matters most
          </p>
          <h2 className="mt-2 font-display text-3xl font-medium text-stone-900 sm:text-4xl">
            You approve every draft for the first 14 days.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone-600">
            We don&apos;t trust AI to post for your brand on day one. Neither should you. After two
            weeks of approvals — when you&apos;ve seen the work and trust it — you can flip on
            auto-pilot per employee. Or never. Your call.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
          <TrustItem
            icon={<ShieldCheckIcon />}
            title="Drafts only"
            description="Every post, reply, and reminder lands in your queue first. Nothing goes out without your okay."
          />
          <TrustItem
            icon={<EyeIcon />}
            title="See what happened"
            description="Every AI run logged with input, output, cost, and duration. No magic, no guesswork."
          />
          <TrustItem
            icon={<ClockIcon />}
            title="Weekly time-saved digest"
            description="Friday email showing what each employee did and roughly how many hours it saved you."
          />
        </div>
      </div>
    </section>
  );
}

function TrustItem({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div>
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-200">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-semibold text-stone-900">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{description}</p>
    </div>
  );
}

// -- The team -----------------------------------------------------------------

type Employee = {
  id: string;
  name: string;
  description: string;
  href: string | null;
  status: "active" | "coming_soon";
  tier: "Tier 1" | "Tier 2" | "Tier 3";
  icon: ReactNode;
};

const employees: Employee[] = [
  {
    id: "social_poster",
    name: "Social Media Poster",
    description: "Drafts Instagram captions in your voice — three angles per post. You approve every one.",
    href: "/poster",
    status: "active",
    tier: "Tier 1",
    icon: <SendIcon />,
  },
  {
    id: "dm_responder",
    name: "Customer DM Responder",
    description: "Reads incoming DMs and drafts three reply options. You hit send.",
    href: "/dm-responder",
    status: "active",
    tier: "Tier 1",
    icon: <MessageIcon />,
  },
  {
    id: "supplier_reminders",
    name: "Supplier Reminders",
    description: "Nudges your suppliers based on usual order patterns. Never run out mid-service.",
    href: null,
    status: "coming_soon",
    tier: "Tier 1",
    icon: <BellIcon />,
  },
  {
    id: "sales_analytics",
    name: "Sales Analytics",
    description: "POS-connected dashboard with insights. Know what's working without digging.",
    href: null,
    status: "coming_soon",
    tier: "Tier 2",
    icon: <BarChartIcon />,
  },
  {
    id: "inventory_alerts",
    name: "Inventory Alerts",
    description: "Low-stock warnings tied to POS or inventory. Catches it before service does.",
    href: null,
    status: "coming_soon",
    tier: "Tier 2",
    icon: <PackageIcon />,
  },
  {
    id: "reservations",
    name: "Reservation Handler",
    description: "Voice, SMS, and web booking agent. Handles double-bookings and no-shows.",
    href: null,
    status: "coming_soon",
    tier: "Tier 3",
    icon: <CalendarIcon />,
  },
];

function TeamGrid() {
  return (
    <section className="bg-stone-50">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              The team
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-stone-900">
              One bundle, six employees.
            </h2>
          </div>
          <p className="text-sm text-stone-500">Two are live now. Four are next.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((e) => (
            <EmployeeCard key={e.id} employee={e} />
          ))}
        </div>
      </div>
    </section>
  );
}

function EmployeeCard({ employee }: { employee: Employee }) {
  const isActive = employee.status === "active";
  const card = (
    <article
      className={
        "group flex h-full flex-col rounded-xl border p-5 transition " +
        (isActive
          ? "border-stone-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
          : "border-stone-200 bg-stone-50/40")
      }
    >
      <div className="mb-4 flex items-start justify-between">
        <div
          className={
            "inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 " +
            (isActive
              ? "bg-amber-50 text-amber-700 ring-amber-200"
              : "bg-stone-100 text-stone-400 ring-stone-200")
          }
        >
          {employee.icon}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={
              "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide " +
              (isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-500")
            }
          >
            {isActive ? "Active" : "Coming soon"}
          </span>
          <span className="text-xs text-stone-400">{employee.tier}</span>
        </div>
      </div>
      <h3 className="text-base font-semibold text-stone-900">{employee.name}</h3>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-stone-600">{employee.description}</p>
      {isActive && (
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-amber-700 group-hover:text-amber-900">
          Open <Arrow />
        </span>
      )}
    </article>
  );

  if (isActive && employee.href) {
    return <Link href={employee.href}>{card}</Link>;
  }
  return card;
}

// -- How it works --------------------------------------------------------------

function HowItWorks() {
  return (
    <section className="border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            How it works
          </p>
          <h2 className="mt-1 font-display text-3xl font-medium text-stone-900">
            Connect, approve, graduate.
          </h2>
        </div>
        <ol className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          <Step
            num="01"
            title="Connect"
            body="Link your Instagram, Messenger, and email. The AI learns your voice from past posts and replies."
          />
          <Step
            num="02"
            title="Approve"
            body="Every post, reply, and reminder lands in your queue as a draft. You read, approve, edit, or reject."
          />
          <Step
            num="03"
            title="Graduate"
            body="After two weeks of approvals, flip on auto-pilot per employee if you want. Or stay manual forever."
          />
        </ol>
      </div>
    </section>
  );
}

function Step({ num, title, body }: { num: string; title: string; body: string }) {
  return (
    <li className="relative pt-3">
      <span
        aria-hidden
        className="absolute left-0 top-0 font-display text-sm font-medium text-amber-700"
      >
        {num}
      </span>
      <span aria-hidden className="block h-px w-12 bg-stone-300" />
      <h3 className="mt-4 text-base font-semibold text-stone-900">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{body}</p>
    </li>
  );
}

// -- Footer -------------------------------------------------------------------

function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-stone-100">
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-6 py-8 text-sm text-stone-500 sm:flex-row sm:items-center">
        <p>
          AI Restaurant Pack · A vertical SaaS for restaurants · Built in the Philippines
        </p>
        <p className="text-xs">Design-partner phase · 2026</p>
      </div>
    </footer>
  );
}

// -- Icons --------------------------------------------------------------------

function IconBase({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function SendIcon() {
  return (
    <IconBase>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </IconBase>
  );
}

function MessageIcon() {
  return (
    <IconBase>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </IconBase>
  );
}

function BellIcon() {
  return (
    <IconBase>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </IconBase>
  );
}

function BarChartIcon() {
  return (
    <IconBase>
      <path d="M3 3v18h18" />
      <path d="M18 17V9" />
      <path d="M13 17V5" />
      <path d="M8 17v-3" />
    </IconBase>
  );
}

function PackageIcon() {
  return (
    <IconBase>
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </IconBase>
  );
}

function CalendarIcon() {
  return (
    <IconBase>
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </IconBase>
  );
}

function ShieldCheckIcon() {
  return (
    <IconBase>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </IconBase>
  );
}

function EyeIcon() {
  return (
    <IconBase>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </IconBase>
  );
}

function ClockIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </IconBase>
  );
}
