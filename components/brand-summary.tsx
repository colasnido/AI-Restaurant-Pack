import Link from "next/link";
import { getRestaurant } from "@/lib/restaurant-store";

export async function BrandSummary() {
  const restaurant = await getRestaurant();

  if (!restaurant) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
              Set up required
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-stone-900">
              Tell us about your restaurant
            </h2>
            <p className="mt-1 text-sm text-stone-700">
              The AI needs your brand voice, cuisine, and signature dishes before it can draft.
            </p>
          </div>
          <Link
            href="/settings"
            className="inline-flex items-center justify-center rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
          >
            Open Settings →
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-stone-200 bg-stone-50 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
            Posting for
          </p>
          <h2 className="mt-0.5 text-xl font-semibold text-stone-900">{restaurant.name}</h2>
          <p className="text-sm text-stone-600">
            {restaurant.cuisine}
            {restaurant.city && ` · ${restaurant.city}`}
          </p>
        </div>
        <div className="text-sm text-stone-600 sm:max-w-md sm:text-right">
          {restaurant.brandVoice.tone && (
            <p>
              <span className="font-medium text-stone-700">Voice:</span> {restaurant.brandVoice.tone}
            </p>
          )}
          {restaurant.postingCadence && (
            <p className="mt-1">
              <span className="font-medium text-stone-700">Cadence:</span>{" "}
              {restaurant.postingCadence}
            </p>
          )}
        </div>
      </div>
      {restaurant.signatureDishes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-3">
          {restaurant.signatureDishes.map((d) => (
            <span
              key={d}
              className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-stone-700 shadow-sm ring-1 ring-stone-200"
            >
              {d}
            </span>
          ))}
          <Link
            href="/settings"
            className="ml-auto text-xs font-medium text-amber-700 hover:text-amber-900"
          >
            Edit your brand →
          </Link>
        </div>
      )}
    </section>
  );
}
