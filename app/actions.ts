"use server";

import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { generateDrafts } from "@/lib/generate-drafts";
import { generateReplies } from "@/lib/generate-replies";
import {
  fetchRecentInstagramDMs,
  publishInstagramPost,
  publishToFacebookPage,
  sendFacebookPageMessage,
  sendInstagramMessage,
} from "@/lib/meta-api";
import { getRestaurant } from "@/lib/restaurant-store";
import {
  appendDM,
  getConnection,
  getDMs,
  getFacebookConnection,
  markDMResponded,
} from "@/lib/server-store";
import type { StoredDM } from "@/lib/server-store";
import type {
  Draft,
  GenerateDraftsInput,
  GenerateRepliesInput,
  ReplyDraft,
} from "@/lib/types";

export async function generateDraftsAction(input: GenerateDraftsInput): Promise<Draft[]> {
  const restaurant = await getRestaurant();
  if (!restaurant) {
    throw new Error("Set up your restaurant first — open /settings and save your details.");
  }
  return generateDrafts(input, restaurant);
}

export async function generateRepliesAction(input: GenerateRepliesInput): Promise<ReplyDraft[]> {
  const restaurant = await getRestaurant();
  if (!restaurant) {
    throw new Error("Set up your restaurant first — open /settings and save your details.");
  }
  return generateReplies(input, restaurant);
}

// 8MB on the *upload* side. Server-side processing always re-encodes to a much
// smaller 1080×1080 JPEG before Meta fetches it.
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

// Shared helper: validate, process, save the uploaded image, return the public URL.
async function saveImageForPublishing(file: File): Promise<{ imageUrl: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`File type ${file.type || "unknown"} is not an image.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(`Image is ${(file.size / 1024 / 1024).toFixed(1)}MB — please upload one under 8MB.`);
  }

  const filename = `${randomUUID()}.jpg`;
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  const filepath = path.join(uploadsDir, filename);
  await fs.mkdir(uploadsDir, { recursive: true });

  const inputBuf = Buffer.from(await file.arrayBuffer());
  const processed = await sharp(inputBuf)
    .rotate()
    .resize(1080, 1080, { fit: "cover", position: "center" })
    .jpeg({ quality: 85 })
    .toBuffer();
  await fs.writeFile(filepath, processed);

  const base = (process.env.APP_BASE_URL || "").replace(/\/$/, "");
  if (!base.startsWith("https://")) {
    throw new Error(
      "APP_BASE_URL must be an HTTPS URL (e.g. your ngrok URL) — Meta won't fetch images over HTTP.",
    );
  }
  return { imageUrl: `${base}/uploads/${filename}` };
}

export async function publishToInstagramAction(formData: FormData): Promise<{ postId: string; imageUrl: string }> {
  const connection = await getConnection();
  if (!connection) {
    throw new Error("Instagram not connected. Connect from /settings first.");
  }

  const file = formData.get("image");
  const caption = formData.get("caption");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No image attached.");
  }
  if (typeof caption !== "string" || caption.trim().length === 0) {
    throw new Error("No caption provided.");
  }

  const { imageUrl } = await saveImageForPublishing(file);

  const result = await publishInstagramPost({
    accessToken: connection.accessToken,
    igUserId: connection.igUserId,
    imageUrl,
    caption,
  });

  return { postId: result.id, imageUrl };
}

export async function publishToFacebookAction(formData: FormData): Promise<{ postId: string; imageUrl?: string }> {
  const fbConnection = await getFacebookConnection();
  if (!fbConnection) {
    throw new Error("Facebook not connected. Connect from /settings first.");
  }

  const file = formData.get("image");
  const caption = formData.get("caption");

  if (typeof caption !== "string" || caption.trim().length === 0) {
    throw new Error("No caption provided.");
  }

  // Facebook supports text-only posts. Only process the image if one was attached.
  let imageUrl: string | undefined;
  if (file instanceof File && file.size > 0) {
    const result = await saveImageForPublishing(file);
    imageUrl = result.imageUrl;
  }

  const result = await publishToFacebookPage({
    pageId: fbConnection.pageId,
    pageAccessToken: fbConnection.pageAccessToken,
    imageUrl,
    caption,
  });

  return { postId: result.post_id ?? result.id, imageUrl };
}

// Poll Meta's conversations API for recent inbound DMs and save any new ones to
// the server store. Returns the number of DMs newly added (0 if nothing new).
//
// This is the webhook fallback for Dev Mode — webhooks don't fire for messages
// from non-tester customers, but the API endpoint returns the same data.
export async function pollInstagramDMsAction(): Promise<{ added: number; checked: number }> {
  const connection = await getConnection();
  if (!connection) {
    throw new Error("Instagram not connected. Connect from /settings first.");
  }

  const recent = await fetchRecentInstagramDMs({
    accessToken: connection.accessToken,
    igUserId: connection.igUserId,
    limit: 20,
  });

  let added = 0;
  for (const m of recent) {
    const dm: StoredDM = {
      id: m.messageId,
      senderId: m.senderId,
      senderName: m.senderUsername || m.senderId,
      channel: "Instagram",
      receivedAt: new Date(m.createdAt).toISOString(),
      message: m.text,
      status: "pending",
    };
    const before = (await getDMs()).length;
    await appendDM(dm); // idempotent on message ID
    const after = (await getDMs()).length;
    if (after > before) added++;
  }
  return { added, checked: recent.length };
}

// Reply to an entire conversation (all pending messages from one sender).
// Sends one outbound message, marks every pending DM from that senderId as
// responded. Use this from the grouped DM responder UI.
export async function sendReplyToConversationAction(args: {
  senderId: string;
  replyText: string;
}): Promise<{ messagesMarked: number }> {
  const dms = await getDMs();
  const pendingFromSender = dms.filter(
    (d) => d.senderId === args.senderId && d.status === "pending",
  );
  if (pendingFromSender.length === 0) {
    throw new Error("No pending messages from this sender.");
  }

  // Pick any of the pending messages — they're all from the same sender on the
  // same channel, so the reply destination is the same.
  const reference = pendingFromSender[0];

  if (reference.channel === "Instagram") {
    const connection = await getConnection();
    if (!connection) {
      throw new Error("Instagram not connected. Connect it from /settings first.");
    }
    await sendInstagramMessage({
      accessToken: connection.accessToken,
      igUserId: connection.igUserId,
      recipientId: reference.senderId,
      text: args.replyText,
    });
  } else if (reference.channel === "Messenger") {
    const fbConnection = await getFacebookConnection();
    if (!fbConnection) {
      throw new Error("Facebook Page not connected. Connect it from /settings first.");
    }
    await sendFacebookPageMessage({
      pageId: fbConnection.pageId,
      pageAccessToken: fbConnection.pageAccessToken,
      recipientId: reference.senderId,
      text: args.replyText,
    });
  } else {
    throw new Error(`Sending replies via ${reference.channel} is not implemented yet.`);
  }

  // Mark every pending DM from this sender as responded — we addressed them all
  // with one reply.
  for (const dm of pendingFromSender) {
    await markDMResponded(dm.id, args.replyText);
  }

  return { messagesMarked: pendingFromSender.length };
}

export async function sendReplyAction(args: {
  dmId: string;
  replyText: string;
}): Promise<void> {
  const dms = await getDMs();
  const dm = dms.find((d) => d.id === args.dmId);
  if (!dm) {
    throw new Error("DM not found in server store.");
  }
  if (dm.status === "responded") {
    throw new Error("This DM has already been responded to.");
  }

  // Dispatch by channel — different APIs/tokens for IG vs FB Messenger.
  if (dm.channel === "Instagram") {
    const connection = await getConnection();
    if (!connection) {
      throw new Error("Instagram not connected. Connect it from /settings first.");
    }
    await sendInstagramMessage({
      accessToken: connection.accessToken,
      igUserId: connection.igUserId,
      recipientId: dm.senderId,
      text: args.replyText,
    });
  } else if (dm.channel === "Messenger") {
    const fbConnection = await getFacebookConnection();
    if (!fbConnection) {
      throw new Error("Facebook Page not connected. Connect it from /settings first.");
    }
    await sendFacebookPageMessage({
      pageId: fbConnection.pageId,
      pageAccessToken: fbConnection.pageAccessToken,
      recipientId: dm.senderId,
      text: args.replyText,
    });
  } else {
    throw new Error(`Sending replies via ${dm.channel} is not implemented yet.`);
  }

  await markDMResponded(args.dmId, args.replyText);
}
