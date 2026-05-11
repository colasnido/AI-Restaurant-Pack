import { NextResponse } from "next/server";
import { decideAutoReply } from "@/lib/auto-reply";
import {
  lookupFacebookMessengerUser,
  lookupInstagramUser,
  sendFacebookPageMessage,
  sendInstagramMessage,
  verifyWebhookSignature,
} from "@/lib/meta-api";
import { getRestaurant } from "@/lib/restaurant-store";
import {
  appendDM,
  getConnection,
  getDMs,
  getFacebookConnection,
  markDMHoldingReplied,
  markDMResponded,
} from "@/lib/server-store";
import type { StoredDM } from "@/lib/server-store";

// GET — Meta calls this once when you save the webhook URL in the dashboard,
// passing a hub.challenge that we must echo back if the verify token matches.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (mode === "subscribe" && token && token === expectedToken && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

// POST — Meta sends incoming DM events here. We must:
//   1. Read the RAW body (don't let the framework re-serialize it — HMAC needs exact bytes)
//   2. Validate the X-Hub-Signature-256 header against our App Secret
//   3. Parse and persist the DM
//   4. Return 200 fast (Meta retries on non-2xx)
//
// Meta uses TWO different payload shapes for IG webhook events:
//   A) entry[].messaging[]      — Messenger-style; used for read receipts and
//                                  some message events
//   B) entry[].changes[] with   — Page-style; used for primary message events
//      field:"messages"           under Instagram Business Login (the new API)
//
// Both can arrive on the same subscription. We handle both.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return new Response("Invalid signature", { status: 401 });
  }

  // TEMP DEBUG: dump raw payload so we can see Meta's actual event shape.
  // Remove once parsing is working.
  console.log("[ig-webhook] body:", rawBody);

  let parsed: WebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  // Collect new DMs so we can run auto-reply on them after persisting.
  const newDMs: StoredDM[] = [];

  // Meta delivers BOTH Instagram and Page (Messenger) events to the same webhook
  // endpoint if both are subscribed. They have different `object` values but
  // similar entry/messaging structures. Handle both.
  if (parsed.object === "instagram" && Array.isArray(parsed.entry)) {
    const igConnection = await getConnection();
    for (const entry of parsed.entry) {
      for (const event of entry.messaging || []) {
        const dm = await toStoredDM(event, "Instagram", igConnection?.accessToken);
        if (dm) {
          await appendDM(dm);
          newDMs.push(dm);
        }
      }
      for (const change of entry.changes || []) {
        if (change.field !== "messages") continue;
        const dm = await toStoredDM(change.value, "Instagram", igConnection?.accessToken);
        if (dm) {
          await appendDM(dm);
          newDMs.push(dm);
        }
      }
    }
  } else if (parsed.object === "page" && Array.isArray(parsed.entry)) {
    const fbConnection = await getFacebookConnection();
    for (const entry of parsed.entry) {
      for (const event of entry.messaging || []) {
        const dm = await toStoredDM(event, "Messenger", fbConnection?.pageAccessToken);
        if (dm) {
          await appendDM(dm);
          newDMs.push(dm);
        }
      }
    }
  }

  // Run auto-reply on each new DM. Best-effort — failures just leave the DM as
  // pending for manual handling.
  for (const dm of newDMs) {
    await maybeAutoReply(dm);
  }

  return NextResponse.json({ ok: true });
}

// Convert one event payload (from either format) into a StoredDM, or null if
// it's not a savable text message (read receipt, echo, missing text, etc.).
//
// Resolves sender name via Meta's API if we have the access token. Falls back
// gracefully to existing-name-from-store or "Customer XXXX" suffix if lookup
// fails (privacy settings, permission issues, etc.).
async function toStoredDM(
  event: WebhookEvent,
  channel: "Instagram" | "Messenger",
  accessToken: string | undefined,
): Promise<StoredDM | null> {
  if (!event.message?.text) return null;
  if (event.message.is_echo) return null;

  // Meta sometimes sends timestamps as Unix seconds (10 digits), sometimes as
  // milliseconds (13 digits). Normalize to milliseconds.
  const ts = typeof event.timestamp === "string" ? Number(event.timestamp) : event.timestamp;
  const ms = ts < 10_000_000_000 ? ts * 1000 : ts;

  const senderName = await resolveSenderName({
    senderId: event.sender.id,
    senderUsernameFromPayload: event.sender.username,
    channel,
    accessToken,
  });

  return {
    id: event.message.mid,
    senderId: event.sender.id,
    senderName,
    channel,
    receivedAt: new Date(ms).toISOString(),
    message: event.message.text,
    status: "pending",
  };
}

// Try to auto-reply to a new DM. Sends only if the AI is highly confident;
// otherwise leaves the DM pending for owner approval. Best-effort: any failure
// (no restaurant config, no access token, Gemini error, send failure) silently
// leaves the DM as pending. The owner can still handle it manually.
async function maybeAutoReply(dm: StoredDM): Promise<void> {
  const restaurant = await getRestaurant();
  if (!restaurant) {
    console.log("[auto-reply] no restaurant config, skipping");
    return;
  }

  let decision;
  try {
    decision = await decideAutoReply({
      message: dm.message,
      senderName: dm.senderName,
      channel: dm.channel,
      restaurant,
    });
  } catch (e) {
    console.warn("[auto-reply] decision failed:", e);
    return;
  }

  if (decision.kind === "defer") {
    console.log(`[auto-reply] deferring DM ${dm.id}: ${decision.reason}`);
    return;
  }

  // Send the message via the appropriate channel. Same send path for both
  // auto-send (final reply) and holding-reply (acknowledgment).
  try {
    if (dm.channel === "Instagram") {
      const connection = await getConnection();
      if (!connection) {
        console.warn("[auto-reply] IG connection missing, can't send");
        return;
      }
      await sendInstagramMessage({
        accessToken: connection.accessToken,
        igUserId: connection.igUserId,
        recipientId: dm.senderId,
        text: decision.text,
      });
    } else if (dm.channel === "Messenger") {
      const fbConnection = await getFacebookConnection();
      if (!fbConnection) {
        console.warn("[auto-reply] FB Page connection missing, can't send");
        return;
      }
      await sendFacebookPageMessage({
        pageId: fbConnection.pageId,
        pageAccessToken: fbConnection.pageAccessToken,
        recipientId: dm.senderId,
        text: decision.text,
      });
    } else {
      return;
    }

    if (decision.kind === "auto-send") {
      await markDMResponded(dm.id, decision.text, { autoReplied: true });
      console.log(`[auto-reply] auto-sent to DM ${dm.id}`);
    } else {
      // holding-reply: DM stays pending so owner can follow up.
      await markDMHoldingReplied(dm.id, decision.text);
      console.log(`[auto-reply] holding-reply sent for DM ${dm.id} (still pending for owner)`);
    }
  } catch (e) {
    console.warn("[auto-reply] send failed:", e);
    // Leave as pending — owner can retry manually.
  }
}

async function resolveSenderName(args: {
  senderId: string;
  senderUsernameFromPayload?: string;
  channel: "Instagram" | "Messenger";
  accessToken: string | undefined;
}): Promise<string> {
  // 1. Use what came in the payload if it's there.
  if (args.senderUsernameFromPayload) return args.senderUsernameFromPayload;

  // 2. Reuse a name we already resolved for this sender (avoid re-fetching for
  //    repeat customers).
  const existing = (await getDMs()).find(
    (d) => d.senderId === args.senderId && d.senderName !== d.senderId && !d.senderName.startsWith("Customer "),
  );
  if (existing) return existing.senderName;

  // 3. Hit Meta's API to resolve. Best-effort — fail soft.
  if (args.accessToken) {
    if (args.channel === "Messenger") {
      const profile = await lookupFacebookMessengerUser({
        psid: args.senderId,
        pageAccessToken: args.accessToken,
      });
      if (profile?.name) return profile.name;
    } else {
      const profile = await lookupInstagramUser({
        igUserId: args.senderId,
        accessToken: args.accessToken,
      });
      if (profile?.username) return profile.username;
    }
  }

  // 4. Last resort — friendlier fallback than the raw numeric ID.
  return `Customer ${args.senderId.slice(-4)}`;
}

// -- Types --------------------------------------------------------------------

type WebhookPayload = {
  object: string;
  entry?: WebhookEntry[];
};

type WebhookEntry = {
  id: string;
  time: number;
  messaging?: WebhookEvent[];   // Format A
  changes?: WebhookChange[];    // Format B
};

type WebhookChange = {
  field: string;          // e.g. "messages", "message_reactions"
  value: WebhookEvent;
};

// Both formats wrap an event of this shape.
type WebhookEvent = {
  sender: { id: string; username?: string };
  recipient: { id: string };
  timestamp: number | string;
  message?: {
    mid: string;
    text?: string;
    is_echo?: boolean;
  };
  read?: { mid: string };
};
