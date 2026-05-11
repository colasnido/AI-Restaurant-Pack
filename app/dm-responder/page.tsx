import Link from "next/link";
import { BrandSummary } from "@/components/brand-summary";
import { DMApp } from "@/components/dm-app";
import { RefreshDMsButton } from "@/components/refresh-dms-button";
import { getConnection, getDMs, getFacebookConnection } from "@/lib/server-store";
import type { IncomingDM } from "@/lib/types";

export default async function DMResponderPage() {
  const igConnection = await getConnection();
  const fbConnection = await getFacebookConnection();
  const stored = await getDMs();

  // Pass ALL DMs from the last 3 days (server-pruned). The client component
  // decides which conversations show in "pending" vs "Sent today" based on the
  // per-message status — so refreshing the page preserves the sent state.
  const allDMs: IncomingDM[] = [...stored]
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
    .map((d) => ({
      id: d.id,
      senderId: d.senderId,
      sender: d.senderName,
      channel: d.channel,
      receivedAt: timeAgo(d.receivedAt),
      receivedAtIso: d.receivedAt,
      message: d.message,
      isReal: true,
      status: d.status,
      sentReplyText: d.sentReplyText,
      sentReplyAt: d.sentReplyAt,
      autoReplied: d.autoReplied,
      autoHoldingReplyText: d.autoHoldingReplyText,
      autoHoldingReplyAt: d.autoHoldingReplyAt,
    }));

  const pendingCount = stored.filter((d) => d.status === "pending").length;

  const anyConnected = !!igConnection || !!fbConnection;
  const connectedNames: string[] = [];
  if (igConnection) connectedNames.push(`@${igConnection.username}`);
  if (fbConnection) connectedNames.push(fbConnection.pageName);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Customer DM Responder
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Reply drafts for every incoming message
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          Three reply angles per DM — warm, concise, or helpful. You approve before anything
          gets sent. Messages auto-expire after 3 days.
        </p>
      </header>

      <BrandSummary />

      {!anyConnected && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Link href="/settings" className="font-medium underline hover:text-amber-700">
            Connect Instagram or Facebook
          </Link>{" "}
          to start receiving real customer DMs here.
        </div>
      )}

      {anyConnected && (
        <div className="mt-6 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div>
            Connected: <span className="font-medium">{connectedNames.join(" · ")}</span>
            {pendingCount > 0 ? (
              <>
                . <span className="font-medium">{pendingCount}</span> pending message
                {pendingCount === 1 ? "" : "s"} below.
              </>
            ) : (
              <>. No pending messages right now.</>
            )}
          </div>
          {igConnection && <RefreshDMsButton />}
        </div>
      )}

      <div className="mt-8">
        <DMApp dms={allDMs} />
      </div>
    </main>
  );
}

function timeAgo(iso: string): string {
  const d = new Date(iso);
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
