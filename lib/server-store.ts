import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { DMChannel } from "./types";

// Prototype-grade server-side persistence. Single JSON file, atomic writes.
// One owner per deployment for now — replace with Supabase when going multi-tenant.

export type IGConnection = {
  igUserId: string;     // Instagram-scoped user ID
  username: string;     // for display
  accessToken: string;  // long-lived, ~60 days
  pageId?: string;      // FB Page ID the IG account is connected to
  connectedAt: string;  // ISO
};

export type FacebookConnection = {
  pageId: string;
  pageName: string;
  pageAccessToken: string;  // long-lived (derived from long-lived user token)
  connectedAt: string;
};

export type StoredDM = {
  id: string;           // mid (Meta message ID)
  senderId: string;     // IG-scoped sender ID
  senderName: string;   // best-effort display name
  channel: DMChannel;
  receivedAt: string;   // ISO
  message: string;
  status: "pending" | "responded";
  sentReplyText?: string;
  sentReplyAt?: string;
  // True when the AI auto-replied (no owner approval). False/undefined when
  // the owner manually approved + sent.
  autoReplied?: boolean;
  // Set when the AI sent a "holding" acknowledgment because the customer
  // complained or sent sensitive feedback. The DM stays pending so the owner
  // still drafts the real follow-up reply.
  autoHoldingReplyText?: string;
  autoHoldingReplyAt?: string;
};

type Store = {
  connection: IGConnection | null;
  facebookConnection?: FacebookConnection | null;
  dms: StoredDM[];
};

const STORE_PATH = path.join(process.cwd(), "data", "store.json");

// DMs older than this are pruned on every read/write of the store. Both pending
// and responded DMs are subject to expiration — they exist in the customer's
// own Instagram/Messenger inbox forever, so there's no value keeping them
// indefinitely on our side.
const DM_EXPIRY_MS = 3 * 24 * 60 * 60 * 1000;

function pruneExpiredDMs(dms: StoredDM[]): StoredDM[] {
  const cutoff = Date.now() - DM_EXPIRY_MS;
  return dms.filter((dm) => {
    const t = new Date(dm.receivedAt).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });
}

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw) as Store;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { connection: null, dms: [] };
    }
    throw err;
  }
}

async function writeStore(store: Store): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tmp = STORE_PATH + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf-8");
  await fs.rename(tmp, STORE_PATH);
}

// -- Connection ----------------------------------------------------------------

export async function getConnection(): Promise<IGConnection | null> {
  const s = await readStore();
  return s.connection;
}

export async function saveConnection(connection: IGConnection): Promise<void> {
  const s = await readStore();
  s.connection = connection;
  await writeStore(s);
}

export async function clearConnection(): Promise<void> {
  const s = await readStore();
  s.connection = null;
  await writeStore(s);
}

// -- Facebook Page connection -------------------------------------------------

export async function getFacebookConnection(): Promise<FacebookConnection | null> {
  const s = await readStore();
  return s.facebookConnection ?? null;
}

export async function saveFacebookConnection(connection: FacebookConnection): Promise<void> {
  const s = await readStore();
  s.facebookConnection = connection;
  await writeStore(s);
}

export async function clearFacebookConnection(): Promise<void> {
  const s = await readStore();
  s.facebookConnection = null;
  await writeStore(s);
}

// -- DMs -----------------------------------------------------------------------

export async function getDMs(): Promise<StoredDM[]> {
  const s = await readStore();
  const pruned = pruneExpiredDMs(s.dms);
  // If pruning removed anything, persist the change so the file stays clean.
  if (pruned.length !== s.dms.length) {
    s.dms = pruned;
    await writeStore(s);
  }
  return pruned;
}

export async function appendDM(dm: StoredDM): Promise<void> {
  const s = await readStore();
  if (s.dms.some((d) => d.id === dm.id)) return; // idempotent — webhooks retry
  s.dms.unshift(dm);
  s.dms = pruneExpiredDMs(s.dms);
  // Cap stored DMs at 100 to keep the JSON file small
  s.dms = s.dms.slice(0, 100);
  await writeStore(s);
}

export async function markDMResponded(
  id: string,
  replyText: string,
  options: { autoReplied?: boolean } = {},
): Promise<void> {
  const s = await readStore();
  const dm = s.dms.find((d) => d.id === id);
  if (!dm) return;
  dm.status = "responded";
  dm.sentReplyText = replyText;
  dm.sentReplyAt = new Date().toISOString();
  dm.autoReplied = options.autoReplied === true;
  await writeStore(s);
}

// Mark a DM as having received a holding acknowledgment from the AI. The DM
// STAYS PENDING — the owner is still expected to send a real follow-up. Used
// for complaints / sensitive messages.
export async function markDMHoldingReplied(id: string, holdingText: string): Promise<void> {
  const s = await readStore();
  const dm = s.dms.find((d) => d.id === id);
  if (!dm) return;
  dm.autoHoldingReplyText = holdingText;
  dm.autoHoldingReplyAt = new Date().toISOString();
  // Note: leave status = "pending" so the DM stays in the owner's inbox.
  await writeStore(s);
}
