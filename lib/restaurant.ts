import type { Restaurant } from "./types";

// Empty placeholder used to render the settings form before the owner has
// saved anything. It is NOT used as a fallback for the agents — the agents
// require a configured restaurant or they throw.
export const EMPTY_RESTAURANT: Restaurant = {
  name: "",
  cuisine: "",
  city: "",
  priceRange: "",
  signatureDishes: [],
  brandVoice: {
    tone: "",
    style: "",
    avoid: "",
    signaturePhrases: [],
  },
  audience: "",
  postingCadence: "",
  knowledgeBase: "",
};
