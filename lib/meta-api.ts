import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Thin Meta / Instagram Graph API client. Only the calls this app needs:
//   - OAuth (Instagram Login API) → access token + ig_user_id
//   - Long-lived token exchange   → ~60 days TTL
//   - User info lookup            → display name
//   - Send message                → reply on owner's behalf
//   - Webhook signature verify    → HMAC-SHA256 against App Secret
//
// Meta versioning: graph endpoints use v22.0 (current as of early 2026).
// Bump GRAPH_VERSION when you upgrade.

const GRAPH_VERSION = "v22.0";

const SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_messages",
  "instagram_business_content_publish",
].join(",");

// Scopes requested when the owner connects Facebook to enable Page posting and
// Page Messenger handling.
const FB_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "pages_manage_metadata",
  "pages_messaging",
].join(",");

// -- OAuth ---------------------------------------------------------------------

export function buildOAuthUrl(state: string): string {
  const appId = requireEnv("META_APP_ID");
  const redirectUri = buildRedirectUri();
  const params = new URLSearchParams({
    enable_fb_login: "0",
    force_authentication: "1",
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES,
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
}

export async function exchangeCodeForToken(code: string): Promise<{
  shortLivedToken: string;
  igUserId: string;
}> {
  const appId = requireEnv("META_APP_ID");
  const appSecret = requireEnv("META_APP_SECRET");
  const redirectUri = buildRedirectUri();

  const body = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    code,
  });

  const res = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { access_token: string; user_id: string | number };
  return {
    shortLivedToken: data.access_token,
    igUserId: String(data.user_id),
  };
}

export async function exchangeForLongLivedToken(shortLivedToken: string): Promise<string> {
  const appSecret = requireEnv("META_APP_SECRET");
  const url = new URL("https://graph.instagram.com/access_token");
  url.searchParams.set("grant_type", "ig_exchange_token");
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("access_token", shortLivedToken);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`Long-lived token exchange failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function getInstagramUserInfo(
  accessToken: string,
): Promise<{ id: string; username: string }> {
  const url = new URL(`https://graph.instagram.com/${GRAPH_VERSION}/me`);
  url.searchParams.set("fields", "user_id,username");
  url.searchParams.set("access_token", accessToken);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`User info lookup failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { user_id?: string; id?: string; username: string };
  return { id: String(data.user_id ?? data.id ?? ""), username: data.username };
}

// Fetch recent conversations + messages for the connected IG account by polling
// Meta's API directly. Useful as a webhook fallback when Dev Mode blocks
// webhook delivery — pulling data via API doesn't have the same restriction.
//
// Returns one entry per inbound message we can find. Caller is responsible for
// deduping against what's already stored.
export async function fetchRecentInstagramDMs(args: {
  accessToken: string;
  igUserId: string;
  // How many conversations to scan (most recent first). 20 is plenty for a
  // small restaurant inbox.
  limit?: number;
}): Promise<
  Array<{
    messageId: string;
    senderId: string;
    senderUsername: string | null;
    text: string;
    createdAt: string;
  }>
> {
  const limit = args.limit ?? 20;

  // Step 1: list recent conversations the IG account is part of.
  const convoUrl = new URL(
    `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}/conversations`,
  );
  convoUrl.searchParams.set("fields", "id,updated_time");
  convoUrl.searchParams.set("limit", String(limit));
  convoUrl.searchParams.set("access_token", args.accessToken);

  const convoRes = await fetch(convoUrl, { method: "GET" });
  if (!convoRes.ok) {
    throw new Error(`List conversations failed: ${convoRes.status} ${await convoRes.text()}`);
  }
  const convoData = (await convoRes.json()) as {
    data?: Array<{ id: string; updated_time: string }>;
  };
  const conversations = convoData.data ?? [];

  // Step 2: for each conversation, fetch the messages with sender info.
  const out: Array<{
    messageId: string;
    senderId: string;
    senderUsername: string | null;
    text: string;
    createdAt: string;
  }> = [];

  for (const convo of conversations) {
    const msgUrl = new URL(`https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(convo.id)}`);
    msgUrl.searchParams.set("fields", "messages{id,message,from,created_time}");
    msgUrl.searchParams.set("access_token", args.accessToken);

    const msgRes = await fetch(msgUrl, { method: "GET" });
    if (!msgRes.ok) {
      // One bad conversation shouldn't break the whole poll
      console.warn(`[fetchRecentInstagramDMs] conversation ${convo.id} fetch failed: ${msgRes.status}`);
      continue;
    }
    const msgData = (await msgRes.json()) as {
      messages?: {
        data?: Array<{
          id: string;
          message?: string;
          from?: { id: string; username?: string };
          created_time: string;
        }>;
      };
    };
    const messages = msgData.messages?.data ?? [];

    for (const m of messages) {
      // Skip our own outbound messages
      if (m.from?.id === args.igUserId) continue;
      // Skip non-text messages (image-only, reactions, etc.)
      if (!m.message) continue;
      out.push({
        messageId: m.id,
        senderId: m.from?.id ?? "unknown",
        senderUsername: m.from?.username ?? null,
        text: m.message,
        createdAt: m.created_time,
      });
    }
  }

  return out;
}

// Subscribe the app to receive webhook events (specifically `messages`) for this
// Instagram account. Without this, Meta accepts the OAuth + token but never
// delivers webhooks — they silently go nowhere.
export async function subscribeAppToInstagramMessages(args: {
  accessToken: string;
  igUserId: string;
}): Promise<void> {
  const url = new URL(
    `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}/subscribed_apps`,
  );
  url.searchParams.set("subscribed_fields", "messages");
  url.searchParams.set("access_token", args.accessToken);

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    throw new Error(`Webhook subscription failed: ${res.status} ${await res.text()}`);
  }
}

// -- Messaging -----------------------------------------------------------------

// Publish a single image post (image + caption) to the connected Instagram
// account. Two-step Meta API: create a media container, then publish it.
//
// `imageUrl` MUST be a publicly fetchable HTTPS URL — Instagram fetches the
// image from this URL on its servers (it does not accept direct uploads).
// Use the ngrok-tunneled `/uploads/<file>` URL during dev.
export async function publishInstagramPost(args: {
  accessToken: string;
  igUserId: string;
  imageUrl: string;
  caption: string;
}): Promise<{ id: string }> {
  // Step 1: create the media container
  const containerUrl = new URL(
    `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}/media`,
  );
  containerUrl.searchParams.set("image_url", args.imageUrl);
  containerUrl.searchParams.set("caption", args.caption);
  containerUrl.searchParams.set("access_token", args.accessToken);

  const containerRes = await fetch(containerUrl, { method: "POST" });
  if (!containerRes.ok) {
    throw new Error(`Container creation failed: ${containerRes.status} ${await containerRes.text()}`);
  }
  const container = (await containerRes.json()) as { id: string };

  // Step 1.5: poll the container's status until Meta finishes processing.
  // Calling /media_publish too soon returns "Media ID is not available".
  await waitForContainerReady(container.id, args.accessToken);

  // Step 2: publish the container
  const publishUrl = new URL(
    `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}/media_publish`,
  );
  publishUrl.searchParams.set("creation_id", container.id);
  publishUrl.searchParams.set("access_token", args.accessToken);

  const publishRes = await fetch(publishUrl, { method: "POST" });
  if (!publishRes.ok) {
    throw new Error(`Publish failed: ${publishRes.status} ${await publishRes.text()}`);
  }
  return (await publishRes.json()) as { id: string };
}

async function waitForContainerReady(containerId: string, accessToken: string): Promise<void> {
  const startMs = Date.now();
  const timeoutMs = 30_000;
  const pollIntervalMs = 1500;

  while (Date.now() - startMs < timeoutMs) {
    const url = new URL(
      `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(containerId)}`,
    );
    url.searchParams.set("fields", "status_code");
    url.searchParams.set("access_token", accessToken);

    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      throw new Error(`Container status check failed: ${res.status} ${await res.text()}`);
    }
    const data = (await res.json()) as { status_code?: string };

    if (data.status_code === "FINISHED") return;
    if (data.status_code === "ERROR") {
      throw new Error("Meta could not process the media (container ERROR).");
    }
    if (data.status_code === "EXPIRED") {
      throw new Error("Container expired before it finished processing.");
    }
    // IN_PROGRESS or unknown — keep polling
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }
  throw new Error("Container did not finish processing within 30 seconds.");
}

export async function sendInstagramMessage(args: {
  accessToken: string;
  igUserId: string;
  recipientId: string;
  text: string;
}): Promise<void> {
  const url = `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${args.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      recipient: { id: args.recipientId },
      message: { text: args.text },
    }),
  });

  if (!res.ok) {
    throw new Error(`Send message failed: ${res.status} ${await res.text()}`);
  }
}

// -- Webhook signature verification --------------------------------------------

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const provided = signatureHeader.slice("sha256=".length);

  // Meta signs Instagram webhooks with the Instagram App Secret and Page
  // webhooks with the Facebook App Secret. We accept either — whichever matches,
  // the payload is authentic from Meta.
  const secrets = [
    process.env.META_APP_SECRET,
    process.env.META_FB_APP_SECRET,
  ].filter((s): s is string => !!s && s.length > 0);

  if (secrets.length === 0) {
    throw new Error("No app secret configured (META_APP_SECRET or META_FB_APP_SECRET).");
  }

  for (const secret of secrets) {
    const expected = createHmac("sha256", secret).update(rawBody, "utf-8").digest("hex");
    if (expected.length !== provided.length) continue;
    try {
      if (timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"))) {
        return true;
      }
    } catch {
      // length mismatch caught here too, try next secret
      continue;
    }
  }

  return false;
}

// -- Helpers -------------------------------------------------------------------

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function buildRedirectUri(): string {
  const base = requireEnv("APP_BASE_URL").replace(/\/$/, "");
  return `${base}/api/auth/instagram/callback`;
}

// =============================================================================
// Facebook Page posting — separate OAuth flow + separate App ID/Secret.
// Uses graph.facebook.com (not graph.instagram.com).
// =============================================================================

export function buildFacebookOAuthUrl(state: string): string {
  const appId = requireEnv("META_FB_APP_ID");
  const redirectUri = buildFacebookRedirectUri();
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    state,
    scope: FB_SCOPES,
    response_type: "code",
  });
  return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
}

export async function exchangeFacebookCodeForUserToken(code: string): Promise<string> {
  const appId = requireEnv("META_FB_APP_ID");
  const appSecret = requireEnv("META_FB_APP_SECRET");
  const redirectUri = buildFacebookRedirectUri();

  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("code", code);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`FB token exchange failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

// Exchange the short-lived User Access Token for a long-lived one (~60 days).
// Long-lived user tokens are what we use to derive Page tokens that never expire.
export async function exchangeForLongLivedFacebookUserToken(shortToken: string): Promise<string> {
  const appId = requireEnv("META_FB_APP_ID");
  const appSecret = requireEnv("META_FB_APP_SECRET");

  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
  url.searchParams.set("grant_type", "fb_exchange_token");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("fb_exchange_token", shortToken);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`FB long-lived token exchange failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

// List Pages the user manages, each with its own Page Access Token. Page tokens
// derived from a long-lived user token are themselves long-lived (often "never
// expire" depending on permission stability).
export async function getFacebookPagesAndTokens(userAccessToken: string): Promise<
  Array<{ id: string; name: string; accessToken: string }>
> {
  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me/accounts`);
  url.searchParams.set("fields", "id,name,access_token");
  url.searchParams.set("access_token", userAccessToken);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`Page list fetch failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as {
    data?: Array<{ id: string; name: string; access_token: string }>;
  };
  return (data.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    accessToken: p.access_token,
  }));
}

// Publish to a Facebook Page. If `imageUrl` is provided, posts as a photo via
// /{page-id}/photos. Otherwise posts as a text-only update via /{page-id}/feed.
// One-step API either way — unlike Instagram, no container + publish dance.
export async function publishToFacebookPage(args: {
  pageId: string;
  pageAccessToken: string;
  imageUrl?: string; // optional — text-only posts allowed on Facebook
  caption: string;
}): Promise<{ id: string; post_id?: string }> {
  let url: URL;

  if (args.imageUrl) {
    // Photo post: /{page-id}/photos with `url` (image) + `caption` (text)
    url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(args.pageId)}/photos`);
    url.searchParams.set("url", args.imageUrl);
    url.searchParams.set("caption", args.caption);
  } else {
    // Text-only post: /{page-id}/feed with `message` (text body)
    url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(args.pageId)}/feed`);
    url.searchParams.set("message", args.caption);
  }
  url.searchParams.set("access_token", args.pageAccessToken);

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    throw new Error(`FB Page publish failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as { id: string; post_id?: string };
}

function buildFacebookRedirectUri(): string {
  const base = requireEnv("APP_BASE_URL").replace(/\/$/, "");
  return `${base}/api/auth/facebook/callback`;
}

// Subscribe the app to receive `messages` webhook events for this Page.
// Equivalent to the Instagram subscribed_apps call — without it, OAuth succeeds
// but Messenger DMs never reach the webhook.
export async function subscribeFacebookPageToMessages(args: {
  pageId: string;
  pageAccessToken: string;
}): Promise<void> {
  const url = new URL(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(args.pageId)}/subscribed_apps`,
  );
  url.searchParams.set("subscribed_fields", "messages,messaging_postbacks");
  url.searchParams.set("access_token", args.pageAccessToken);

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    throw new Error(`FB Page webhook subscription failed: ${res.status} ${await res.text()}`);
  }
}

// Look up a Messenger user's name from their Page-Scoped ID. Returns null if
// the API call fails or the user has privacy settings restricting access.
// Requires pages_messaging permission on the Page Access Token.
export async function lookupFacebookMessengerUser(args: {
  psid: string;
  pageAccessToken: string;
}): Promise<{ name: string } | null> {
  try {
    const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(args.psid)}`);
    url.searchParams.set("fields", "first_name,last_name,name");
    url.searchParams.set("access_token", args.pageAccessToken);

    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      const body = await res.text();
      console.warn(
        `[lookupFacebookMessengerUser] PSID ${args.psid} lookup failed: ${res.status} ${body}`,
      );
      return null;
    }

    const data = (await res.json()) as {
      first_name?: string;
      last_name?: string;
      name?: string;
    };
    const fromParts = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
    const fullName = fromParts || (data.name?.trim() ?? "");
    if (!fullName) {
      console.warn(
        `[lookupFacebookMessengerUser] PSID ${args.psid} returned empty name. Raw: ${JSON.stringify(data)}`,
      );
      return null;
    }
    return { name: fullName };
  } catch (e) {
    console.warn(`[lookupFacebookMessengerUser] PSID ${args.psid} threw:`, e);
    return null;
  }
}

// Look up an Instagram user by their IG-scoped ID. Returns null on permission
// errors or private profiles.
export async function lookupInstagramUser(args: {
  igUserId: string;
  accessToken: string;
}): Promise<{ username: string; name?: string } | null> {
  try {
    const url = new URL(`https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(args.igUserId)}`);
    url.searchParams.set("fields", "username,name");
    url.searchParams.set("access_token", args.accessToken);

    const res = await fetch(url, { method: "GET" });
    if (!res.ok) return null;

    const data = (await res.json()) as { username?: string; name?: string };
    if (!data.username) return null;
    return { username: data.username, name: data.name };
  } catch {
    return null;
  }
}

// Send a message from a Page to a Messenger user. Uses the Page Access Token —
// the Page is the sender, the customer is the recipient.
export async function sendFacebookPageMessage(args: {
  pageId: string;
  pageAccessToken: string;
  recipientId: string;
  text: string;
}): Promise<void> {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(args.pageId)}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      recipient: { id: args.recipientId },
      message: { text: args.text },
      access_token: args.pageAccessToken,
      // messaging_type: "RESPONSE" is the default for replies within 24h window.
      // For outside-window we'd need MESSAGE_TAG with a valid tag — out of scope.
      messaging_type: "RESPONSE",
    }),
  });

  if (!res.ok) {
    throw new Error(`FB Page send message failed: ${res.status} ${await res.text()}`);
  }
}
