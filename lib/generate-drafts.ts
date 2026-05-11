import { GoogleGenAI, Type } from "@google/genai";
import type { Draft, DraftAngle, GenerateDraftsInput, Restaurant } from "./types";

// Gemini-backed caption generator. Returns exactly 2 drafts per request:
//   - Formal: polished, mostly English with occasional Filipino accents
//   - Casual: Taglish (natural Tagalog+English mix, the way locals speak)

export async function generateDrafts(
  input: GenerateDraftsInput,
  restaurant: Restaurant,
): Promise<Draft[]> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set. Add it to .env.local and restart the dev server.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: buildUserPrompt(input),
    config: {
      systemInstruction: buildSystemPrompt(restaurant),
      responseMimeType: "application/json",
      responseSchema: DRAFT_RESPONSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned no text content.");
  }

  const parsed = JSON.parse(text) as { drafts: ModelDraft[] };
  const stamp = Date.now();
  return parsed.drafts.map((d, i) => ({
    id: `${stamp}-${i + 1}`,
    angle: d.angle,
    caption: d.caption,
    hashtags: d.hashtags,
    suggestedTime: d.suggestedTime,
  }));
}

type ModelDraft = {
  angle: DraftAngle;
  caption: string;
  hashtags: string[];
  suggestedTime: string;
};

const DRAFT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    drafts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          angle: { type: Type.STRING, enum: ["Formal", "Casual"] },
          caption: { type: Type.STRING },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suggestedTime: { type: Type.STRING },
        },
        required: ["angle", "caption", "hashtags", "suggestedTime"],
      },
    },
  },
  required: ["drafts"],
};

function buildSystemPrompt(restaurant: Restaurant): string {
  return [
    `You draft Instagram and Facebook captions for ${restaurant.name}, a ${restaurant.cuisine} restaurant in ${restaurant.city}.`,
    ``,
    `Brand voice — internalize this, do not parrot it:`,
    `  Tone: ${restaurant.brandVoice.tone}`,
    `  Avoid: ${restaurant.brandVoice.avoid}`,
    restaurant.brandVoice.signaturePhrases.length
      ? `  Phrases the brand uses naturally (sprinkle, do not force every post): ${restaurant.brandVoice.signaturePhrases.join(", ")}`
      : "",
    ``,
    restaurant.audience ? `Audience: ${restaurant.audience}` : "",
    restaurant.priceRange ? `Price point: ${restaurant.priceRange}` : "",
    `Signature dishes: ${restaurant.signatureDishes.join(", ")}`,
    restaurant.postingCadence ? `Posting cadence: ${restaurant.postingCadence}` : "",
    ``,
    restaurant.knowledgeBase
      ? [
          `Additional knowledge the owner has provided (reference relevant details in captions if useful):`,
          ``,
          restaurant.knowledgeBase,
          ``,
        ].join("\n")
      : "",
    ``,
    `For each request, generate EXACTLY 2 draft captions with different registers:`,
    ``,
    `1. "Formal" — polished, mostly English with the occasional Filipino word for warmth.`,
    `   Suitable for broader audience including non-Filipino speakers. Still feels personal`,
    `   and on-brand, just more composed. 2-3 short paragraphs.`,
    ``,
    `2. "Casual" — TAGLISH. A natural mix of Tagalog and English, the way Filipino locals`,
    `   actually speak. Code-switch naturally mid-sentence. Roughly 40-60% Tagalog. Sounds`,
    `   like the owner snapped a photo and wrote a quick caption on their phone. Use real`,
    `   Filipino expressions ("grabe," "sobrang sarap," "kainan na," etc.) where they fit.`,
    `   2-3 short paragraphs.`,
    ``,
    `For each draft also produce:`,
    `  - 5-8 hashtags mixing branded (e.g. #${restaurant.name.replace(/[^a-zA-Z0-9]/g, "")}), local (e.g. #${restaurant.city.replace(/\s+/g, "")}Eats), and food-specific tags. Include the # prefix on each.`,
    `  - A suggested posting time and day that fits the cadence above and the post type.`,
    ``,
    `Critical rules:`,
    `  - The Casual angle MUST use Taglish, not pure English with a Filipino word sprinkled.`,
    `  - Don't make the Formal one stiff or corporate — it should still feel warm, just polished.`,
    `  - Both should sound like the same brand, just at different registers.`,
    `  - Emojis only when they feel natural for the register. Casual can use them more liberally.`,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function buildUserPrompt(input: GenerateDraftsInput): string {
  const lines = [`Post type: ${input.postType}`];
  if (input.topic.trim()) {
    lines.push(`Specific topic: ${input.topic.trim()}`);
  } else {
    lines.push(`No specific topic — pick something that fits the post type and would land with the audience this week.`);
  }
  return lines.join("\n");
}
