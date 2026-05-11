"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { generateRepliesAction, sendReplyToConversationAction } from "@/app/actions";
import type { DMChannel, IncomingDM, ReplyDraft } from "@/lib/types";

const POLL_INTERVAL_MS = 8000; // 8 seconds — fast enough to feel live, slow enough not to hammer the API

type Conversation = {
  senderId: string;
  sender: string;
  channel: DMChannel;
  isReal: boolean;
  messages: IncomingDM[]; // chronological — oldest first
  latestMessage: IncomingDM;
};

type ConversationState = {
  status: "pending" | "responded";
  drafts: ReplyDraft[] | null;
  sentReply: ReplyDraft | null;
  // True when the AI auto-replied (no owner approval). False when owner
  // manually approved + sent. Only meaningful when status === "responded".
  autoReplied: boolean;
  isGenerating: boolean;
  isSending: boolean;
  error: string | null;
};

function emptyConvoState(): ConversationState {
  return {
    status: "pending",
    drafts: null,
    sentReply: null,
    autoReplied: false,
    isGenerating: false,
    isSending: false,
    error: null,
  };
}

// Seed initial state for a conversation based on what's persisted server-side.
// If ALL of the conversation's messages are marked responded, restore the
// conversation as "Sent today" with the last reply text. If any are still
// pending, keep the conversation in the pending list.
function initialConvoStateForMessages(messages: IncomingDM[]): ConversationState {
  const hasPending = messages.some((m) => !m.status || m.status === "pending");
  if (hasPending) return emptyConvoState();

  // Pick the message with the latest sentReplyAt to render in the Sent section.
  const responded = messages.filter((m) => m.status === "responded" && m.sentReplyText);
  if (responded.length === 0) return emptyConvoState();
  const latest = responded.reduce((a, b) =>
    (b.sentReplyAt ?? "").localeCompare(a.sentReplyAt ?? "") > 0 ? b : a,
  );

  return {
    status: "responded",
    drafts: null,
    sentReply: {
      id: `restored-${latest.id}`,
      angle: "Warm", // we don't persist the angle; default for display
      text: latest.sentReplyText ?? "",
    },
    autoReplied: !!latest.autoReplied,
    isGenerating: false,
    isSending: false,
    error: null,
  };
}

function groupByConversation(dms: IncomingDM[]): Conversation[] {
  const buckets = new Map<string, IncomingDM[]>();
  for (const dm of dms) {
    const list = buckets.get(dm.senderId) ?? [];
    list.push(dm);
    buckets.set(dm.senderId, list);
  }

  const conversations: Conversation[] = [];
  for (const [senderId, msgs] of buckets) {
    // Chronological order. If we have ISO timestamps, use them; otherwise keep
    // the input order (samples are pre-ordered).
    const sorted = [...msgs].sort((a, b) => {
      if (a.receivedAtIso && b.receivedAtIso) return a.receivedAtIso.localeCompare(b.receivedAtIso);
      return msgs.indexOf(a) - msgs.indexOf(b);
    });
    const latest = sorted[sorted.length - 1];
    conversations.push({
      senderId,
      sender: latest.sender,
      channel: latest.channel,
      isReal: !!latest.isReal,
      messages: sorted,
      latestMessage: latest,
    });
  }

  // Sort conversations by latest activity (most recent first). Best-effort with
  // ISO timestamps; fall back to original array order.
  conversations.sort((a, b) => {
    const aIso = a.latestMessage.receivedAtIso;
    const bIso = b.latestMessage.receivedAtIso;
    if (aIso && bIso) return bIso.localeCompare(aIso);
    if (aIso) return -1;
    if (bIso) return 1;
    return dms.indexOf(a.latestMessage) - dms.indexOf(b.latestMessage);
  });
  return conversations;
}

function buildMessageContext(messages: IncomingDM[]): string {
  if (messages.length === 1) return messages[0].message;
  return messages
    .map((m, i) => {
      const tag = i === messages.length - 1 ? "Most recent" : `Earlier (${m.receivedAt})`;
      return `${tag}: ${m.message}`;
    })
    .join("\n\n");
}

// =============================================================================

export function DMApp({ dms }: { dms: IncomingDM[] }) {
  const conversations = useMemo(() => groupByConversation(dms), [dms]);

  const [state, setState] = useState<Record<string, ConversationState>>(() =>
    Object.fromEntries(
      conversations.map((c) => [c.senderId, initialConvoStateForMessages(c.messages)]),
    ),
  );
  const [expandedSenderId, setExpandedSenderId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  // Poll for new DMs every 8s. Uses router.refresh() so the server component
  // re-fetches and passes fresh props — local state (drafts, expanded conv) is
  // preserved across refresh. Pauses while the tab is hidden to be respectful.
  useEffect(() => {
    const tick = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      router.refresh();
    };
    const interval = setInterval(tick, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [router]);

  // When new conversations arrive from the server (via polling), seed initial
  // state for them. Existing entries are preserved as-is so in-flight drafts
  // and sent replies aren't clobbered.
  useEffect(() => {
    setState((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const c of conversations) {
        if (!(c.senderId in next)) {
          next[c.senderId] = initialConvoStateForMessages(c.messages);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [conversations]);

  function update(senderId: string, partial: Partial<ConversationState>) {
    setState((prev) => ({ ...prev, [senderId]: { ...prev[senderId], ...partial } }));
  }

  function handleToggle(senderId: string) {
    setExpandedSenderId((cur) => (cur === senderId ? null : senderId));
  }

  function handleGenerate(convo: Conversation) {
    // Only generate based on what's actually pending — earlier responded messages
    // already had replies sent.
    const pending = convo.messages.filter((m) => !m.status || m.status === "pending");
    if (pending.length === 0) return;
    const context = buildMessageContext(pending);
    update(convo.senderId, { isGenerating: true, error: null });
    startTransition(async () => {
      try {
        const result = await generateRepliesAction({
          message: context,
          channel: convo.channel,
          sender: convo.sender,
        });
        update(convo.senderId, { drafts: result, isGenerating: false });
      } catch (e) {
        update(convo.senderId, {
          isGenerating: false,
          error: e instanceof Error ? e.message : "Couldn't generate replies.",
        });
      }
    });
  }

  async function handleSend(convo: Conversation, reply: ReplyDraft) {
    if (convo.isReal) {
      update(convo.senderId, { isSending: true, error: null });
      try {
        await sendReplyToConversationAction({
          senderId: convo.senderId,
          replyText: reply.text,
        });
      } catch (e) {
        update(convo.senderId, {
          isSending: false,
          error: e instanceof Error ? e.message : "Failed to send reply.",
        });
        return;
      }
    }
    update(convo.senderId, {
      status: "responded",
      sentReply: reply,
      drafts: null,
      autoReplied: false, // owner manually approved
      isSending: false,
    });
    setExpandedSenderId(null);
  }

  function handleRejectDraft(senderId: string, replyId: string) {
    const current = state[senderId]?.drafts;
    if (!current) return;
    update(senderId, { drafts: current.filter((r) => r.id !== replyId) });
  }

  function handleEditDraft(senderId: string, replyId: string, newText: string) {
    const current = state[senderId]?.drafts;
    if (!current) return;
    update(senderId, {
      drafts: current.map((r) => (r.id === replyId ? { ...r, text: newText } : r)),
    });
  }

  const pending = conversations.filter((c) => state[c.senderId]?.status === "pending");
  const responded = conversations.filter((c) => state[c.senderId]?.status === "responded");
  const autoReplied = responded.filter((c) => state[c.senderId]?.autoReplied);
  const manualSent = responded.filter((c) => !state[c.senderId]?.autoReplied);

  return (
    <div className="space-y-8">
      <section>
        <header className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-stone-900">Inbox</h2>
          <span className="text-xs text-stone-500">
            {pending.length} {pending.length === 1 ? "conversation" : "conversations"}
          </span>
        </header>

        {pending.length === 0 ? (
          <div className="rounded-lg border border-dashed border-stone-300 bg-white px-4 py-10 text-center text-sm text-stone-500">
            Inbox zero. All handled.
          </div>
        ) : (
          <div className="space-y-2">
            {pending.map((convo) => (
              <ConversationCard
                key={convo.senderId}
                convo={convo}
                state={state[convo.senderId]}
                isExpanded={expandedSenderId === convo.senderId}
                onToggle={() => handleToggle(convo.senderId)}
                onGenerate={() => handleGenerate(convo)}
                onSend={(reply) => handleSend(convo, reply)}
                onRejectDraft={(replyId) => handleRejectDraft(convo.senderId, replyId)}
                onEditDraft={(replyId, text) => handleEditDraft(convo.senderId, replyId, text)}
                onRegenerate={() => handleGenerate(convo)}
              />
            ))}
          </div>
        )}
      </section>

      {autoReplied.length > 0 && (
        <section>
          <header className="mb-3 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
              Auto-sent by AI
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-violet-800">
                AI
              </span>
            </h2>
            <span className="text-xs text-stone-500">{autoReplied.length}</span>
          </header>
          <p className="mb-3 text-xs text-stone-500">
            The AI was confident enough to reply on its own. Review what was sent — if anything
            looks off, you can send a follow-up correction directly from Instagram or Messenger.
          </p>
          <div className="space-y-2">
            {autoReplied.map((convo) => {
              const sent = state[convo.senderId]?.sentReply;
              if (!sent) return null;
              return <SentConversation key={convo.senderId} convo={convo} sent={sent} variant="auto" />;
            })}
          </div>
        </section>
      )}

      {manualSent.length > 0 && (
        <section>
          <header className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Sent (you approved)</h2>
            <span className="text-xs text-stone-500">{manualSent.length}</span>
          </header>
          <div className="space-y-2">
            {manualSent.map((convo) => {
              const sent = state[convo.senderId]?.sentReply;
              if (!sent) return null;
              return <SentConversation key={convo.senderId} convo={convo} sent={sent} variant="manual" />;
            })}
          </div>
        </section>
      )}
    </div>
  );
}

// -- Conversation card --------------------------------------------------------

function ConversationCard({
  convo,
  state,
  isExpanded,
  onToggle,
  onGenerate,
  onSend,
  onRejectDraft,
  onEditDraft,
  onRegenerate,
}: {
  convo: Conversation;
  state: ConversationState;
  isExpanded: boolean;
  onToggle: () => void;
  onGenerate: () => void;
  onSend: (reply: ReplyDraft) => void;
  onRejectDraft: (replyId: string) => void;
  onEditDraft: (replyId: string, text: string) => void;
  onRegenerate: () => void;
}) {
  const hasDrafts = state.drafts !== null && state.drafts.length > 0;
  const pendingMessages = convo.messages.filter((m) => !m.status || m.status === "pending");
  const pendingCount = pendingMessages.length;
  // Show the latest pending message in the collapsed preview — that's the one
  // that needs attention. If somehow everything is responded but the convo is
  // still in pending list (race), fall back to latest message.
  const previewMessage = pendingMessages[pendingMessages.length - 1] ?? convo.latestMessage;

  // -- Collapsed state ------------------------------------------------
  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start gap-3 rounded-xl border border-stone-200 bg-white p-3 text-left shadow-sm transition hover:border-stone-300 hover:shadow"
      >
        <Avatar name={convo.sender} seed={convo.senderId} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-stone-900">{convo.sender}</span>
              {convo.isReal && <RealTag />}
            </div>
            <span className="flex-shrink-0 text-[11px] text-stone-500">
              {previewMessage.receivedAt}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-stone-500">
            <ChannelDot channel={convo.channel} />
            <span>{convo.channel}</span>
            {pendingCount > 1 && (
              <>
                <span>·</span>
                <span className="font-medium text-amber-700">
                  {pendingCount} new messages
                </span>
              </>
            )}
          </p>
          <p className="mt-1 line-clamp-2 text-xs text-stone-700">{previewMessage.message}</p>
        </div>
      </button>
    );
  }

  // -- Expanded state -------------------------------------------------
  return (
    <article className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-md">
      <header className="flex items-start gap-3 border-b border-stone-100 p-4">
        <Avatar name={convo.sender} seed={convo.senderId} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-stone-900">{convo.sender}</h3>
            {convo.isReal && <RealTag />}
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500">
            <ChannelDot channel={convo.channel} />
            <span>{convo.channel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse conversation"
          className="rounded-md px-1.5 py-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
        >
          ✕
        </button>
      </header>

      <div className="space-y-4 px-4 py-4">
        {convo.messages.map((m) => {
          const isResponded = m.status === "responded";
          return (
            <div key={m.id} className="text-sm">
              <p className="text-[11px] text-stone-500">{m.receivedAt}</p>
              <p className="mt-0.5 whitespace-pre-line leading-relaxed text-stone-800">{m.message}</p>

              {isResponded && m.sentReplyText && (
                <div
                  className={
                    "mt-2 rounded-md border-l-2 px-3 py-2 " +
                    (m.autoReplied
                      ? "border-violet-300 bg-violet-50/60"
                      : "border-emerald-300 bg-emerald-50/60")
                  }
                >
                  <p
                    className={
                      "text-[10px] font-medium uppercase tracking-wide " +
                      (m.autoReplied ? "text-violet-800" : "text-emerald-800")
                    }
                  >
                    {m.autoReplied ? "✓ AI auto-replied" : "✓ You replied"}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-xs text-stone-700">
                    {m.sentReplyText}
                  </p>
                </div>
              )}

              {!isResponded && m.autoHoldingReplyText && (
                <div className="mt-2 rounded-md border-l-2 border-amber-400 bg-amber-50 px-3 py-2">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-amber-800">
                    🔔 AI sent a holding reply — still needs your follow-up
                  </p>
                  <p className="mt-1 whitespace-pre-line text-xs text-stone-700">
                    {m.autoHoldingReplyText}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {state.error && (
        <div className="mx-4 mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {state.error}
        </div>
      )}

      {!hasDrafts && pendingCount > 0 && (
        <div className="border-t border-stone-100 bg-stone-50/50 px-4 py-3">
          <button
            type="button"
            onClick={onGenerate}
            disabled={state.isGenerating}
            className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-amber-400"
          >
            {state.isGenerating
              ? "Drafting…"
              : pendingCount > 1
                ? `Draft replies for ${pendingCount} new messages`
                : "Draft 3 replies"}
          </button>
        </div>
      )}

      {hasDrafts && state.drafts && (
        <div className="border-t border-stone-100 bg-stone-50/50 px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Reply drafts
            </p>
            <button
              type="button"
              onClick={onRegenerate}
              disabled={state.isGenerating}
              className="text-[11px] text-stone-500 underline-offset-2 hover:text-stone-800 hover:underline disabled:opacity-50"
            >
              {state.isGenerating ? "Regenerating…" : "Regenerate all"}
            </button>
          </div>
          <div className="space-y-2">
            {state.drafts.map((reply) => (
              <ReplyOption
                key={reply.id}
                reply={reply}
                isSending={state.isSending}
                isReal={convo.isReal}
                onSend={() => onSend(reply)}
                onReject={() => onRejectDraft(reply.id)}
                onEdit={(text) => onEditDraft(reply.id, text)}
              />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

// -- Reply option (single draft) ----------------------------------------------

function ReplyOption({
  reply,
  isSending,
  isReal,
  onSend,
  onReject,
  onEdit,
}: {
  reply: ReplyDraft;
  isSending: boolean;
  isReal: boolean;
  onSend: () => void;
  onReject: () => void;
  onEdit: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(reply.text);

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-3">
      <div className="mb-1.5 flex items-center gap-2">
        <AngleBadge angle={reply.angle} />
      </div>

      {editing ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className="w-full rounded-md border border-stone-300 bg-white p-2 text-sm leading-relaxed text-stone-800 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
        />
      ) : (
        <p className="whitespace-pre-line text-sm leading-relaxed text-stone-800">{reply.text}</p>
      )}

      <div className="mt-2.5 flex items-center gap-2">
        {editing ? (
          <>
            <button
              type="button"
              onClick={() => {
                onEdit(text);
                setEditing(false);
              }}
              className="rounded-md bg-stone-900 px-3 py-1 text-xs font-medium text-white hover:bg-stone-800"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setText(reply.text);
                setEditing(false);
              }}
              className="rounded-md px-3 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSend}
              disabled={isSending}
              className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
            >
              {isSending ? "Sending…" : isReal ? "Send" : "Send (demo)"}
            </button>
            <button
              type="button"
              onClick={() => {
                setText(reply.text);
                setEditing(true);
              }}
              disabled={isSending}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={onReject}
              disabled={isSending}
              aria-label="Discard this draft"
              className="ml-auto rounded-md px-2 py-1 text-xs text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
            >
              ✕
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// -- Sent conversation summary ------------------------------------------------

function SentConversation({
  convo,
  sent,
  variant,
}: {
  convo: Conversation;
  sent: ReplyDraft;
  variant: "auto" | "manual";
}) {
  const isAuto = variant === "auto";
  const surface = isAuto
    ? "border-violet-200 bg-violet-50/40"
    : "border-emerald-200 bg-emerald-50/40";
  const checkColor = isAuto ? "text-violet-700" : "text-emerald-700";

  return (
    <article className={`rounded-lg border p-3 ${surface}`}>
      <header className="flex items-center gap-2 text-xs">
        <span className={checkColor}>✓</span>
        <Avatar name={convo.sender} seed={convo.senderId} size="sm" />
        <span className="font-medium text-stone-900">{convo.sender}</span>
        <ChannelDot channel={convo.channel} />
        <span className="text-stone-500">{convo.channel}</span>
        {isAuto ? (
          <span className="ml-auto rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-violet-800">
            AI
          </span>
        ) : (
          <AngleBadge angle={sent.angle} className="ml-auto" />
        )}
      </header>
      <p className="mt-2 text-xs italic text-stone-600 line-clamp-1">
        &ldquo;{convo.latestMessage.message}&rdquo;
      </p>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-stone-800">
        {sent.text}
      </p>
    </article>
  );
}

// -- Avatar -------------------------------------------------------------------

const AVATAR_COLORS = [
  "bg-stone-500",
  "bg-amber-600",
  "bg-emerald-600",
  "bg-sky-600",
  "bg-rose-500",
  "bg-violet-600",
  "bg-orange-500",
  "bg-teal-600",
];

function colorForSeed(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function initialsFor(name: string): string {
  const cleaned = name.replace(/^Customer\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "?";
  return (parts[0][0]! + parts[parts.length - 1][0]!).toUpperCase();
}

function Avatar({
  name,
  seed,
  size = "md",
}: {
  name: string;
  seed: string;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "sm" ? "h-6 w-6 text-[10px]" : "h-9 w-9 text-xs";
  return (
    <div
      className={`flex flex-shrink-0 items-center justify-center rounded-full font-semibold text-white ${colorForSeed(seed)} ${sizeClass}`}
      aria-hidden
    >
      {initialsFor(name)}
    </div>
  );
}

// -- Small visual elements ----------------------------------------------------

function ChannelDot({ channel }: { channel: DMChannel }) {
  const dotColor: Record<DMChannel, string> = {
    Instagram: "bg-pink-500",
    Messenger: "bg-sky-500",
    WhatsApp: "bg-emerald-500",
  };
  return (
    <span aria-hidden className={`inline-block h-1.5 w-1.5 rounded-full ${dotColor[channel]}`} />
  );
}

function AngleBadge({ angle, className }: { angle: ReplyDraft["angle"]; className?: string }) {
  const styles: Record<ReplyDraft["angle"], string> = {
    Warm: "bg-amber-100 text-amber-900",
    Concise: "bg-stone-200 text-stone-800",
    Helpful: "bg-emerald-100 text-emerald-900",
  };
  return (
    <span
      className={
        "rounded-full px-2 py-0.5 text-[10px] font-medium " + styles[angle] + (className ? " " + className : "")
      }
    >
      {angle}
    </span>
  );
}

function RealTag() {
  return (
    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-700">
      Real
    </span>
  );
}
