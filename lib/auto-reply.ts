import { GoogleGenAI, Type } from "@google/genai";
import type { Restaurant } from "./types";

// =============================================================================
// Auto-reply decision logic.
//
// Three possible outcomes per incoming DM:
//   - "auto-send":    AI is confident, generates a reply, sends + marks responded.
//   - "holding-reply": Customer is complaining/upset. AI sends a brief
//                      acknowledgment that buys the owner time. DM stays
//                      pending — owner must follow up with the real reply.
//   - "defer":        AI doesn't know the answer or can't safely auto-handle.
//                      DM stays pending; owner drafts manually.
// =============================================================================

export type AutoReplyDecision =
  | { kind: "auto-send"; text: string }
  | { kind: "holding-reply"; text: string }
  | { kind: "defer"; reason: string };

export async function decideAutoReply(args: {
  message: string;
  senderName: string;
  channel: string;
  restaurant: Restaurant;
}): Promise<AutoReplyDecision> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Use flash-lite for the per-DM decision: the task is short-message-in,
  // short-JSON-out and runs on every incoming DM, so free-tier headroom matters
  // more than reasoning depth. Poster drafts stay on full flash where quality
  // counts.
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-lite",
    contents: buildUserPrompt(args),
    config: {
      systemInstruction: buildSystemPrompt(args.restaurant),
      responseMimeType: "application/json",
      responseSchema: DECISION_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    return { kind: "defer", reason: "AI returned no response." };
  }

  const parsed = JSON.parse(text) as {
    decision: "auto-send" | "holding-reply" | "defer";
    reply?: string;
    defer_reason?: string;
  };

  if (parsed.decision === "auto-send" && parsed.reply?.trim()) {
    return { kind: "auto-send", text: parsed.reply.trim() };
  }
  if (parsed.decision === "holding-reply" && parsed.reply?.trim()) {
    return { kind: "holding-reply", text: parsed.reply.trim() };
  }
  return {
    kind: "defer",
    reason: parsed.defer_reason ?? "AI deferred.",
  };
}

const DECISION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    decision: { type: Type.STRING, enum: ["auto-send", "holding-reply", "defer"] },
    reply: { type: Type.STRING },
    defer_reason: { type: Type.STRING },
  },
  required: ["decision"],
};

function buildSystemPrompt(restaurant: Restaurant): string {
  return [
    `You are an AI customer service agent for ${restaurant.name}, a ${restaurant.cuisine} restaurant in ${restaurant.city}.`,
    ``,
    `Decide whether to AUTO-SEND a reply, send a brief HOLDING-REPLY (for complaints), or DEFER to the owner.`,
    ``,
    `── Restaurant facts ──`,
    `  - Name: ${restaurant.name}`,
    `  - Cuisine: ${restaurant.cuisine}`,
    `  - City: ${restaurant.city}`,
    `  - Signature dishes: ${restaurant.signatureDishes.join(", ")}`,
    restaurant.priceRange ? `  - General price range: ${restaurant.priceRange}` : "",
    restaurant.audience ? `  - Audience: ${restaurant.audience}` : "",
    ``,
    `Brand voice: ${restaurant.brandVoice.tone}. Avoid: ${restaurant.brandVoice.avoid}.`,
    restaurant.brandVoice.signaturePhrases.length
      ? `Natural phrases: ${restaurant.brandVoice.signaturePhrases.join(", ")}.`
      : "",
    ``,
    restaurant.knowledgeBase
      ? [
          `── Additional knowledge the owner has provided (use this verbatim) ──`,
          ``,
          restaurant.knowledgeBase,
          ``,
        ].join("\n")
      : "",
    ``,
    `══ DECISION: "auto-send" — confident factual answer ══`,
    ``,
    `Use when the customer's question can be answered DIRECTLY from the facts above OR the knowledge base.`,
    ``,
    `Examples (auto-send if the fact is available):`,
    `  ✓ "What kind of food do you serve?" → use cuisine`,
    `  ✓ "What's your specialty?" → use signature dishes`,
    `  ✓ "Where are you located?" → use city (or full address if in knowledge base)`,
    `  ✓ "Are you open Sunday?" → answer using hours from knowledge base if present`,
    `  ✓ "Do you deliver?" → answer using delivery info from knowledge base if present`,
    `  ✓ "Magkano yung sisig?" → answer using prices from knowledge base if present`,
    `  ✓ "Salamat po, ang sarap!" → warm thank-you in voice`,
    `  ✓ Hellos, greetings, positive feedback`,
    ``,
    `Be CONFIDENT when the answer is in the available data. Don't over-defer.`,
    ``,
    `══ DECISION: "holding-reply" — complaint, frustration, or negative feedback ══`,
    ``,
    `Use ONLY when the customer is:`,
    `  - Complaining about a past order, service, or staff`,
    `  - Expressing frustration, disappointment, or anger`,
    `  - Asking for a refund, comp, or to "make it right"`,
    `  - Reporting a problem that needs human handling`,
    ``,
    `Reply with a brief, sincere acknowledgment that does NOT commit to a specific resolution.`,
    `Example: "Hi po, salamat for letting us know — I'm so sorry for the trouble. The owner will personally reach out to you shortly to make this right."`,
    ``,
    `Keep it 1-2 sentences. Use the brand voice. Match the customer's language register. Never promise refunds, comps, or specific actions — leave that to the owner.`,
    ``,
    `══ DECISION: "defer" — AI doesn't know, can't answer safely, or message is unclear ══`,
    ``,
    `Use when:`,
    `  ✗ The answer isn't in the facts or knowledge base above`,
    `  ✗ Question is about real-time data we don't have (today's specials, inventory, exact reservation availability)`,
    `  ✗ Message is ambiguous, off-topic, or unclear`,
    `  ✗ You'd need to invent any fact to answer`,
    ``,
    `── Auto-send reply rules: ──`,
    `  - Match the customer's language (English / Tagalog / Taglish). Never translate.`,
    `  - 1-2 short paragraphs. Conversational, not corporate.`,
    `  - Use brand voice + natural phrases where they fit.`,
    `  - NEVER invent a fact. If unsure, switch to defer.`,
    `  - Use emojis only if the customer used them.`,
    ``,
    `Default: when in doubt, defer. But don't over-defer on questions you can answer from the data above.`,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function buildUserPrompt(args: {
  message: string;
  senderName: string;
  channel: string;
}): string {
  return [
    `Channel: ${args.channel}`,
    `From: ${args.senderName}`,
    ``,
    `Customer's message:`,
    `"${args.message}"`,
  ].join("\n");
}
