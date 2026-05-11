// Smoke test for the Gemini-backed generators. Run with:
//   npx tsx --env-file=.env.local scripts/smoke-test.ts

import { generateDrafts } from "../lib/generate-drafts";
import { generateReplies } from "../lib/generate-replies";
import type { Restaurant } from "../lib/types";

// Test-only restaurant config — not used in the runtime app (the app reads
// from the owner's cookie-stored config). Lives here so the smoke test can
// exercise the generators in isolation.
const testRestaurant: Restaurant = {
  name: "Lola Rosa's Kitchen",
  cuisine: "Kapampangan / Filipino comfort food",
  city: "Angeles City",
  priceRange: "₱150–350 per dish",
  signatureDishes: ["Sisig", "Bringhe", "Tibok-tibok", "Crispy pata"],
  brandVoice: {
    tone: "warm, family-style, slightly nostalgic",
    style: "conversational, mostly English with occasional Filipino phrases",
    avoid: "corporate-speak, ALL CAPS, generic foodie hashtags like #foodporn",
    signaturePhrases: ["Lola says…", "ang sarap!", "Kainan na!"],
  },
  audience: "Local families, OFW returnees, Clark expats",
  postingCadence: "3 posts per week — Tue lunch, Fri afternoon, Sun morning",
  knowledgeBase: "",
};

async function main() {
  console.log(`GEMINI_API_KEY loaded: ${process.env.GEMINI_API_KEY ? "yes" : "NO"}`);
  console.log(`Test restaurant: ${testRestaurant.name}`);
  console.log("");

  console.log("──────── generateDrafts ────────");
  const draftsT0 = Date.now();
  const drafts = await generateDrafts(
    { topic: "Weekend special: crispy pata", postType: "Special offer" },
    testRestaurant,
  );
  console.log(`Returned ${drafts.length} drafts in ${Date.now() - draftsT0}ms`);
  for (const d of drafts) {
    console.log("");
    console.log(`  [${d.angle}]  ${d.suggestedTime}`);
    console.log("  " + d.caption.split("\n").join("\n  "));
    console.log("  " + d.hashtags.join(" "));
  }
  console.log("");

  console.log("──────── generateReplies ────────");
  const repliesT0 = Date.now();
  const replies = await generateReplies(
    {
      message: "Hi po! Open ba kayo ngayong Sunday for lunch? Birthday ng nanay ko.",
      channel: "Instagram",
      sender: "Maria Lim",
    },
    testRestaurant,
  );
  console.log(`Returned ${replies.length} replies in ${Date.now() - repliesT0}ms`);
  for (const r of replies) {
    console.log("");
    console.log(`  [${r.angle}]`);
    console.log("  " + r.text.split("\n").join("\n  "));
  }
}

main().catch((e) => {
  console.error("");
  console.error("ERROR:", e instanceof Error ? e.message : e);
  process.exit(1);
});
