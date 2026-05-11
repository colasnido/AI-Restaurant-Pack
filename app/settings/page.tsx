import Link from "next/link";
import { getRestaurant, isConfigured } from "@/lib/restaurant-store";
import { getConnection, getFacebookConnection } from "@/lib/server-store";
import {
  disconnectFacebookAction,
  disconnectInstagramAction,
  resetRestaurantAction,
  saveRestaurantAction,
} from "./actions";

type Props = {
  searchParams: Promise<{
    saved?: string;
    reset?: string;
    ig_connected?: string;
    ig_disconnected?: string;
    ig_error?: string;
    fb_connected?: string;
    fb_disconnected?: string;
    fb_error?: string;
    fb_warning?: string;
  }>;
};

export default async function SettingsPage({ searchParams }: Props) {
  const restaurant = await getRestaurant();
  const configured = await isConfigured();
  const connection = await getConnection();
  const fbConnection = await getFacebookConnection();
  const params = await searchParams;
  const justSaved = params.saved === "1";
  const justReset = params.reset === "1";
  const igConnected = params.ig_connected === "1";
  const igDisconnected = params.ig_disconnected === "1";
  const igError = params.ig_error;
  const fbConnected = params.fb_connected === "1";
  const fbDisconnected = params.fb_disconnected === "1";
  const fbError = params.fb_error;
  const fbWarning = params.fb_warning;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Setup
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium text-stone-900">
          Tell us about your restaurant.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          Five quick fields. The AI uses these to draft posts and reply to DMs
          in your voice. You can come back and edit anytime.
        </p>
      </header>

      {justSaved && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Saved. Try the{" "}
          <Link
            href="/poster"
            className="font-medium underline hover:text-emerald-700"
          >
            Social Poster
          </Link>{" "}
          or{" "}
          <Link
            href="/dm-responder"
            className="font-medium underline hover:text-emerald-700"
          >
            DM Responder
          </Link>{" "}
          — both will now use your restaurant&apos;s voice.
        </div>
      )}

      {justReset && (
        <div className="mb-6 rounded-lg border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-700">
          Reset to demo data. Fill in your details below to install for your own
          restaurant.
        </div>
      )}

      {igConnected && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Instagram connected. New DMs to your account will land in the{" "}
          <Link
            href="/dm-responder"
            className="font-medium underline hover:text-emerald-700"
          >
            DM Responder
          </Link>
          .
        </div>
      )}

      {igDisconnected && (
        <div className="mb-6 rounded-lg border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-700">
          Instagram disconnected. The DM responder is back to demo mode.
        </div>
      )}

      {igError && (
        <div className="mb-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          Instagram connection failed: {igError}
        </div>
      )}

      {fbConnected && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Facebook Page connected. The{" "}
          <Link
            href="/poster"
            className="font-medium underline hover:text-emerald-700"
          >
            Social Poster
          </Link>{" "}
          can now publish to your Page.
        </div>
      )}

      {fbDisconnected && (
        <div className="mb-6 rounded-lg border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-700">
          Facebook Page disconnected.
        </div>
      )}

      {fbError && (
        <div className="mb-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          Facebook connection failed: {fbError}
        </div>
      )}

      {fbWarning && (
        <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          ⚠ {fbWarning}
        </div>
      )}

      {!configured && !justSaved && !justReset && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You haven&apos;t set up your restaurant yet. Fill in the form below —
          the AI uses these fields to draft posts and replies in your voice.
        </div>
      )}

      <form action={saveRestaurantAction} className="space-y-5">
        <Field
          label="Restaurant name"
          name="name"
          required
          defaultValue={restaurant?.name ?? ""}
          placeholder="e.g. Lola Rosa's Kitchen"
        />
        <Field
          label="Cuisine"
          name="cuisine"
          required
          defaultValue={restaurant?.cuisine ?? ""}
          placeholder="e.g. Filipino comfort food"
          help="Short — what you'd say if a tourist asked what kind of food you serve."
        />
        <Field
          label="City"
          name="city"
          required
          defaultValue={restaurant?.city ?? ""}
          placeholder="e.g. Angeles City"
        />
        <Textarea
          label="Signature dishes"
          name="signatureDishes"
          rows={4}
          required
          defaultValue={restaurant?.signatureDishes.join("\n") ?? ""}
          placeholder={"Sisig\nBringhe\nCrispy pata"}
          help="3–5 dishes, one per line. The AI will lean on these in posts and replies."
        />
        <Textarea
          label="Brand voice"
          name="brandVoiceTone"
          rows={3}
          required
          defaultValue={restaurant?.brandVoice.tone ?? ""}
          placeholder="e.g. warm, family-style, slightly nostalgic — like a grandmother's kitchen"
          help="One or two sentences describing how your restaurant should sound. The AI internalizes this — don't copy-paste from another brand."
        />

        <Textarea
          label="Knowledge base"
          name="knowledgeBase"
          rows={12}
          defaultValue={restaurant?.knowledgeBase ?? ""}
          placeholder={`Hours: Mon-Fri 11am-9pm, Sat-Sun 11am-10pm. Closed Wednesdays.
Address: 123 Main St, Angeles City. Phone: 0917-555-1234.

Reservations: Walk-ins only. For 6+ pax, message us 1 day ahead.

Delivery: We're on GrabFood and FoodPanda within Angeles City.
Direct delivery via Lalamove from our shop for orders ₱500+.

Allergens: Sisig contains soy. Bringhe contains shellfish.
Crispy pata is gluten-free.

Specials: Buy 1 Take 1 Crispy Pata every Wednesday.`}
          help="Optional but powerful. Anything else the AI should know — hours, delivery, allergens, FAQs. Free text. The AI uses this verbatim to answer customer questions confidently."
        />

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
          >
            {configured ? "Save changes" : "Save and install"}
          </button>
          {configured && (
            <button
              type="submit"
              formAction={resetRestaurantAction}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Clear restaurant
            </button>
          )}
        </div>
      </form>

      {/* ─── Instagram connection section ───────────────────────────── */}
      <section className="mt-12 rounded-xl border border-stone-200 bg-white p-5">
        <header className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Instagram connection
            </h2>
            <p className="mt-0.5 text-sm text-stone-600">
              Connect your IG business account so customer DMs land in the
              responder automatically.
            </p>
          </div>
        </header>

        {connection ? (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <div className="text-sm">
              <span className="font-medium text-emerald-900">Connected:</span>{" "}
              <span className="text-stone-800">@{connection.username}</span>
              <span className="ml-2 text-xs text-stone-500">
                · since {new Date(connection.connectedAt).toLocaleDateString()}
              </span>
            </div>
            <form action={disconnectInstagramAction}>
              <button
                type="submit"
                className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Disconnect
              </button>
            </form>
          </div>
        ) : (
          <a
            href="/api/auth/instagram/start"
            className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-stone-800"
          >
            <InstagramIcon />
            Connect Instagram
          </a>
        )}
      </section>

      {/* ─── Facebook Page connection section ──────────────────────────── */}
      <section className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
        <header className="mb-3">
          <h2 className="text-base font-semibold text-stone-900">
            Facebook Page connection
          </h2>
          <p className="mt-0.5 text-sm text-stone-600">
            Connect a Facebook Page to publish posts.
          </p>
        </header>

        {fbConnection ? (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <div className="text-sm">
              <span className="font-medium text-emerald-900">
                Connected Page:
              </span>{" "}
              <span className="text-stone-800">{fbConnection.pageName}</span>
              <span className="ml-2 text-xs text-stone-500">
                · since{" "}
                {new Date(fbConnection.connectedAt).toLocaleDateString()}
              </span>
            </div>
            <form action={disconnectFacebookAction}>
              <button
                type="submit"
                className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Disconnect
              </button>
            </form>
          </div>
        ) : (
          <a
            href="/api/auth/facebook/start"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1877F2] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#166fdc]"
          >
            <FacebookIcon />
            Connect Facebook
          </a>
        )}
      </section>
    </main>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required,
  help,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-stone-800">
        {label}
        {required && <span className="ml-1 text-stone-400">*</span>}
      </span>
      {help && (
        <span className="mt-0.5 block text-xs text-stone-500">{help}</span>
      )}
      <input
        type="text"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
      />
    </label>
  );
}

function Textarea({
  label,
  name,
  defaultValue,
  placeholder,
  rows = 3,
  required,
  help,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-stone-800">
        {label}
        {required && <span className="ml-1 text-stone-400">*</span>}
      </span>
      {help && (
        <span className="mt-0.5 block text-xs text-stone-500">{help}</span>
      )}
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        rows={rows}
        className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
      />
    </label>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4"
      aria-hidden
    >
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.99 22 12z" />
    </svg>
  );
}
