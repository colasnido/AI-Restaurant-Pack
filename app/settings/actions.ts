"use server";

import { redirect } from "next/navigation";
import { saveRestaurant, clearRestaurant } from "@/lib/restaurant-store";
import { clearConnection, clearFacebookConnection } from "@/lib/server-store";

export async function saveRestaurantAction(formData: FormData): Promise<void> {
  const dishesRaw = (formData.get("signatureDishes") as string | null) ?? "";
  const dishes = dishesRaw
    .split(/[\n,]/)
    .map((d) => d.trim())
    .filter((d) => d.length > 0);

  await saveRestaurant({
    name: ((formData.get("name") as string | null) ?? "").trim(),
    cuisine: ((formData.get("cuisine") as string | null) ?? "").trim(),
    city: ((formData.get("city") as string | null) ?? "").trim(),
    signatureDishes: dishes,
    brandVoice: {
      tone: ((formData.get("brandVoiceTone") as string | null) ?? "").trim(),
      style: "",
      avoid: "",
      signaturePhrases: [],
    },
    knowledgeBase: ((formData.get("knowledgeBase") as string | null) ?? "").trim(),
  });

  redirect("/settings?saved=1");
}

export async function resetRestaurantAction(): Promise<void> {
  await clearRestaurant();
  redirect("/settings?reset=1");
}

export async function disconnectInstagramAction(): Promise<void> {
  await clearConnection();
  redirect("/settings?ig_disconnected=1");
}

export async function disconnectFacebookAction(): Promise<void> {
  await clearFacebookConnection();
  redirect("/settings?fb_disconnected=1");
}
