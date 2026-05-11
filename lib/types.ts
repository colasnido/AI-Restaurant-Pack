export type Restaurant = {
  name: string;
  cuisine: string;
  city: string;
  priceRange: string;
  signatureDishes: string[];
  brandVoice: {
    tone: string;
    style: string;
    avoid: string;
    signaturePhrases: string[];
  };
  audience: string;
  postingCadence: string;
  // Free-text dump of everything else the AI should know — hours, delivery,
  // allergens, FAQs, policies. Used verbatim in AI prompts so the owner can
  // teach the AI new facts without code changes.
  knowledgeBase: string;
};

// -- Social media poster -------------------------------------------------------

export type DraftAngle = "Formal" | "Casual";

export type Draft = {
  id: string;
  angle: DraftAngle;
  caption: string;
  hashtags: string[];
  suggestedTime: string;
};

export type GenerateDraftsInput = {
  topic: string;
  postType: PostType;
};

export const POST_TYPES = [
  "Daily post",
  "Special offer",
  "New menu item",
  "Behind the scenes",
  "Weekend reminder",
] as const;

export type PostType = (typeof POST_TYPES)[number];

// -- Customer DM responder -----------------------------------------------------

export type DMChannel = "Instagram" | "Messenger" | "WhatsApp";

export type DMStatus = "pending" | "responded" | "ignored";

export type IncomingDM = {
  id: string;
  // Stable identifier for the sender. Used to group multiple messages from the
  // same person into a single conversation.
  senderId: string;
  sender: string;
  channel: DMChannel;
  receivedAt: string;
  // ISO timestamp used for sorting.
  receivedAtIso?: string;
  message: string;
  // True when the DM came from the Meta webhook (real customer message).
  isReal?: boolean;
  // Server-persisted status — included so the client can render previously-
  // responded conversations after a page refresh without losing the sent reply.
  status?: "pending" | "responded";
  sentReplyText?: string;
  sentReplyAt?: string;
  // True when the AI auto-replied without owner approval.
  autoReplied?: boolean;
  // Set when the AI sent a "holding" acknowledgment for a complaint or
  // sensitive message. The DM stays pending — owner still needs to follow up
  // with the real response.
  autoHoldingReplyText?: string;
  autoHoldingReplyAt?: string;
};

export type ReplyAngle = "Warm" | "Concise" | "Helpful";

export type ReplyDraft = {
  id: string;
  angle: ReplyAngle;
  text: string;
};

export type GenerateRepliesInput = {
  message: string;
  channel: DMChannel;
  sender: string;
};
