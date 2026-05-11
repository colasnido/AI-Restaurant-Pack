import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { EMPTY_RESTAURANT } from "./restaurant";
import type { Restaurant } from "./types";

// Restaurant config now lives in a server-side JSON file (not a browser cookie)
// so webhook handlers — which run with no browser cookies — can read it too.
// Same single-owner-per-deployment model as before.

const RESTAURANT_PATH = path.join(process.cwd(), "data", "restaurant.json");

async function readRestaurantFile(): Promise<Restaurant | null> {
  try {
    const raw = await fs.readFile(RESTAURANT_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<Restaurant>;
    return mergeWithEmpty(parsed);
  } catch (err) {
    // ENOENT = not yet saved; treat as not configured.
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    return null;
  }
}

async function writeRestaurantFile(restaurant: Restaurant): Promise<void> {
  const dir = path.dirname(RESTAURANT_PATH);
  await fs.mkdir(dir, { recursive: true });
  const tmp = RESTAURANT_PATH + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(restaurant, null, 2), "utf-8");
  await fs.rename(tmp, RESTAURANT_PATH);
}

async function deleteRestaurantFile(): Promise<void> {
  try {
    await fs.unlink(RESTAURANT_PATH);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}

export async function getRestaurant(): Promise<Restaurant | null> {
  return await readRestaurantFile();
}

export async function isConfigured(): Promise<boolean> {
  return (await getRestaurant()) !== null;
}

export async function saveRestaurant(input: Partial<Restaurant>): Promise<void> {
  await writeRestaurantFile(mergeWithEmpty(input));
}

export async function clearRestaurant(): Promise<void> {
  await deleteRestaurantFile();
}

function mergeWithEmpty(partial: Partial<Restaurant>): Restaurant {
  const dishes = partial.signatureDishes?.filter((d) => d.trim().length > 0) ?? [];
  return {
    name: partial.name?.trim() || EMPTY_RESTAURANT.name,
    cuisine: partial.cuisine?.trim() || EMPTY_RESTAURANT.cuisine,
    city: partial.city?.trim() || EMPTY_RESTAURANT.city,
    priceRange: partial.priceRange?.trim() || EMPTY_RESTAURANT.priceRange,
    signatureDishes: dishes,
    audience: partial.audience?.trim() || EMPTY_RESTAURANT.audience,
    postingCadence: partial.postingCadence?.trim() || EMPTY_RESTAURANT.postingCadence,
    brandVoice: {
      tone: partial.brandVoice?.tone?.trim() || EMPTY_RESTAURANT.brandVoice.tone,
      style: partial.brandVoice?.style?.trim() || EMPTY_RESTAURANT.brandVoice.style,
      avoid: partial.brandVoice?.avoid?.trim() || EMPTY_RESTAURANT.brandVoice.avoid,
      signaturePhrases: partial.brandVoice?.signaturePhrases ?? [],
    },
    knowledgeBase: partial.knowledgeBase?.trim() || EMPTY_RESTAURANT.knowledgeBase,
  };
}
