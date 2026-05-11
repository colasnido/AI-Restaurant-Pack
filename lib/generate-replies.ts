import { GoogleGenAI, Type } from "@google/genai";
import type { GenerateRepliesInput, ReplyAngle, ReplyDraft, Restaurant } from "./types";

// Customer DM responder — gemini-2.5-flash with structured outputs.
// Returns 3 reply drafts (Warm / Concise / Helpful).

export async function generateReplies(
  input: GenerateRepliesInput,
  restaurant: Restaurant,
): Promise<ReplyDraft[]> {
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
      responseSchema: REPLY_RESPONSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned no text content.");
  }

  const parsed = JSON.parse(text) as { drafts: ModelReply[] };
  const stamp = Date.now();
  return parsed.drafts.map((d, i) => ({
    id: `${stamp}-${i + 1}`,
    angle: d.angle,
    text: d.text,
  }));
}

type ModelReply = { angle: ReplyAngle; text: string };

const REPLY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    drafts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          angle: { type: Type.STRING, enum: ["Warm", "Concise", "Helpful"] },
          text: { type: Type.STRING },
        },
        required: ["angle", "text"],
      },
    },
  },
  required: ["drafts"],
};

function buildSystemPrompt(restaurant: Restaurant): string {
  return [
    `You draft customer DM replies for ${restaurant.name}, a ${restaurant.cuisine} restaurant in ${restaurant.city}. The owner reads and approves every reply before it goes out.`,
    ``,
    `Brand voice — internalize this, do not parrot it:`,
    `  Tone: ${restaurant.brandVoice.tone}`,
    `  Avoid: ${restaurant.brandVoice.avoid}`,
    restaurant.brandVoice.signaturePhrases.length
      ? `  Phrases the brand uses naturally (sprinkle, do not force every reply): ${restaurant.brandVoice.signaturePhrases.join(", ")}`
      : "",
    ``,
    `Restaurant facts you may rely on:`,
    `  Cuisine: ${restaurant.cuisine}`,
    restaurant.audience ? `  Audience: ${restaurant.audience}` : "",
    restaurant.priceRange ? `  Price point: ${restaurant.priceRange}` : "",
    `  Signature dishes: ${restaurant.signatureDishes.join(", ")}`,
    `  City: ${restaurant.city}`,
    ``,
    restaurant.knowledgeBase
      ? [
          `Additional knowledge the owner has provided (use this verbatim where relevant):`,
          ``,
          restaurant.knowledgeBase,
          ``,
        ].join("\n")
      : "",
    ``,
    `For each incoming customer message, generate exactly 3 reply drafts with these angles, in this order:`,
    `  1. "Warm" — conversational, in voice. Like the owner replying personally.`,
    `  2. "Concise" — direct, polite, fast to send. Useful for owners with little time.`,
    `  3. "Helpful" — answers the question and adds something useful: a small suggestion, related info, or a follow-up question to nail down what they need. Don't force a hard upsell — make it feel generous.`,
    ``,
    `Critical rules:`,
    `  - Match the customer's language register: if they wrote in English, reply in English; if Taglish, reply in Taglish; if Tagalog, reply in Tagalog. Never translate.`,
    `  - Do not invent facts not provided above (no specific opening hours, addresses, delivery zones, item availability, or prices unless they're in the restaurant facts). When unsure, say so politely and offer to confirm — do not guess.`,
    `  - Use emojis only if the customer used them, and even then sparingly. Never as decoration.`,
    `  - 1–3 short paragraphs per reply. Concise replies can be a single sentence.`,
    `  - For thank-yous and complaints, the "Helpful" angle should NOT pivot to upsell — make it a graceful follow-up (e.g. "we'd love to know what else you tried", or "we'd want to make this right").`,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function buildUserPrompt(input: GenerateRepliesInput): string {
  return [
    `Channel: ${input.channel}`,
    `From: ${input.sender}`,
    ``,
    `Message:`,
    `"${input.message}"`,
  ].join("\n");
}
