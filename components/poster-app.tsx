"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { generateDraftsAction, publishToFacebookAction, publishToInstagramAction } from "@/app/actions";
import { POST_TYPES, type Draft, type DraftAngle, type PostType } from "@/lib/types";

const STORAGE_KEY = "poster_session_v1";

type StoredSession = {
  topic: string;
  postType: PostType;
  drafts: Draft[] | null;
};

function loadSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

function saveSession(session: StoredSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Quota errors, private mode, etc. — non-fatal.
  }
}

type Platform = "instagram" | "facebook";

export type ConnectionInfo = {
  instagram?: { handle: string };
  facebook?: { pageName: string };
};

export function PosterApp({ connections }: { connections: ConnectionInfo }) {
  const [topic, setTopic] = useState("");
  const [postType, setPostType] = useState<PostType>("Daily post");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [regeneratingAngle, setRegeneratingAngle] = useState<DraftAngle | null>(null);

  // Hydrate from localStorage after mount (SSR-safe — initial render uses defaults).
  useEffect(() => {
    const session = loadSession();
    if (!session) return;
    setTopic(session.topic);
    setPostType(session.postType);
    setDrafts(session.drafts);
  }, []);

  // Persist whenever topic / postType / drafts change.
  useEffect(() => {
    saveSession({ topic, postType, drafts });
  }, [topic, postType, drafts]);

  const hasAnyConnection = !!connections.instagram || !!connections.facebook;

  function handleGenerate() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await generateDraftsAction({ topic, postType });
        setDrafts(result);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong generating drafts.");
      }
    });
  }

  async function handleRegenerateOne(angle: DraftAngle) {
    if (!drafts) return;
    setRegeneratingAngle(angle);
    setError(null);
    try {
      const result = await generateDraftsAction({ topic, postType });
      const replacement = result.find((d) => d.angle === angle);
      if (replacement) {
        setDrafts(drafts.map((d) => (d.angle === angle ? replacement : d)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setRegeneratingAngle(null);
    }
  }

  function handleDiscard(draftId: string) {
    setDrafts((prev) => (prev ? prev.filter((d) => d.id !== draftId) : prev));
  }

  function handleEdit(draftId: string, newCaption: string) {
    setDrafts((prev) => (prev ? prev.map((d) => (d.id === draftId ? { ...d, caption: newCaption } : d)) : prev));
  }

  return (
    <div className="space-y-8">
      <GeneratorForm
        topic={topic}
        postType={postType}
        onTopicChange={setTopic}
        onPostTypeChange={setPostType}
        onGenerate={handleGenerate}
        isPending={isPending}
      />

      {!hasAnyConnection && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You can draft captions now, but to publish you&apos;ll need to{" "}
          <Link href="/settings" className="font-medium underline hover:text-amber-700">
            connect Instagram or Facebook
          </Link>
          .
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {drafts && drafts.length > 0 && (
        <section>
          <header className="mb-4 flex items-end justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Drafts</h2>
            <p className="text-xs text-stone-500">Pick one — formal or casual.</p>
          </header>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {drafts.map((d) => (
              <DraftCard
                key={d.id}
                draft={d}
                connections={connections}
                onEdit={(caption) => handleEdit(d.id, caption)}
                onRegenerate={() => handleRegenerateOne(d.angle)}
                onDiscard={() => handleDiscard(d.id)}
                onPublished={() => handleDiscard(d.id)}
                isRegenerating={regeneratingAngle === d.angle}
              />
            ))}
          </div>
        </section>
      )}

      {drafts && drafts.length === 0 && (
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-6 text-center text-sm text-stone-600">
          All drafts handled. Generate again for a fresh pair.
        </div>
      )}
    </div>
  );
}

// -- Generator form -----------------------------------------------------------

function GeneratorForm({
  topic,
  postType,
  onTopicChange,
  onPostTypeChange,
  onGenerate,
  isPending,
}: {
  topic: string;
  postType: PostType;
  onTopicChange: (v: string) => void;
  onPostTypeChange: (v: PostType) => void;
  onGenerate: () => void;
  isPending: boolean;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-stone-900">What should we post about?</h2>

      <div className="space-y-4">
        <div>
          <label htmlFor="topic" className="mb-1 block text-sm font-medium text-stone-700">
            Topic{" "}
            <span className="font-normal text-stone-500">(optional — leave blank and we&apos;ll pick one)</span>
          </label>
          <textarea
            id="topic"
            rows={2}
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="e.g. New batch of crispy pata, weekend family dinner promo, sisig of the week…"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-stone-700">Post type</label>
          <div className="flex flex-wrap gap-2">
            {POST_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onPostTypeChange(t)}
                className={
                  "rounded-full border px-3 py-1.5 text-sm transition " +
                  (postType === t
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-stone-400")
                }
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isPending}
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-amber-400"
          >
            {isPending ? "Generating…" : "Generate drafts"}
          </button>
        </div>
      </div>
    </section>
  );
}

// -- Draft card ---------------------------------------------------------------

function DraftCard({
  draft,
  connections,
  onEdit,
  onRegenerate,
  onDiscard,
  onPublished,
  isRegenerating,
}: {
  draft: Draft;
  connections: ConnectionInfo;
  onEdit: (caption: string) => void;
  onRegenerate: () => void;
  onDiscard: () => void;
  onPublished: () => void;
  isRegenerating: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(draft.caption);
  const [publishOpen, setPublishOpen] = useState(false);

  const canPublish = !!connections.instagram || !!connections.facebook;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:shadow">
      <div className="flex-1 p-5">
        <header className="mb-3 flex items-center justify-between">
          <AngleBadge angle={draft.angle} />
          <span className="text-xs text-stone-500">{draft.suggestedTime}</span>
        </header>

        {editing ? (
          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            rows={8}
            className="w-full rounded-md border border-stone-300 bg-white p-2 text-sm leading-relaxed text-stone-800 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed text-stone-800">
            {draft.caption}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1">
          {draft.hashtags.map((h) => (
            <span key={h} className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-500">
              {h}
            </span>
          ))}
        </div>
      </div>

      {publishOpen && !editing && (
        <PublishForm
          caption={draft.caption}
          hashtags={draft.hashtags}
          connections={connections}
          onClose={() => setPublishOpen(false)}
          onPublished={onPublished}
        />
      )}

      <footer className="flex items-center gap-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3">
        {editing ? (
          <>
            <button
              type="button"
              onClick={() => {
                onEdit(draftText);
                setEditing(false);
              }}
              className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftText(draft.caption);
                setEditing(false);
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            {canPublish && !publishOpen && (
              <button
                type="button"
                onClick={() => setPublishOpen(true)}
                className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-700"
              >
                Publish
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setDraftText(draft.caption);
                setEditing(true);
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRegenerating ? "Regenerating…" : "Regenerate"}
            </button>
            <button
              type="button"
              onClick={onDiscard}
              aria-label="Discard"
              className="ml-auto rounded-md px-2 py-1.5 text-xs text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            >
              ✕
            </button>
          </>
        )}
      </footer>
    </article>
  );
}

// -- Publish form -------------------------------------------------------------

type PublishResult = {
  platform: Platform;
  success: boolean;
  postId?: string;
  error?: string;
};

type PublishStatus =
  | { kind: "idle" }
  | { kind: "publishing" }
  | { kind: "done"; results: PublishResult[] };

function PublishForm({
  caption,
  hashtags,
  connections,
  onClose,
  onPublished,
}: {
  caption: string;
  hashtags: string[];
  connections: ConnectionInfo;
  onClose: () => void;
  onPublished: () => void;
}) {
  const [selected, setSelected] = useState<Platform[]>(() => {
    const init: Platform[] = [];
    if (connections.instagram) init.push("instagram");
    if (connections.facebook) init.push("facebook");
    return init;
  });
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<PublishStatus>({ kind: "idle" });

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function togglePlatform(p: Platform) {
    setSelected((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (next) {
      setFile(next);
      setPreviewUrl(URL.createObjectURL(next));
    } else {
      setFile(null);
      setPreviewUrl(null);
    }
  }

  const igSelected = selected.includes("instagram");
  const fbSelected = selected.includes("facebook");
  const imageRequired = igSelected;
  const nothingSelected = selected.length === 0;
  const blockedByMissingImage = imageRequired && !file;
  const publishing = status.kind === "publishing";

  async function handlePublish() {
    if (nothingSelected || blockedByMissingImage || publishing) return;

    const fullCaption = `${caption}\n\n${hashtags.join(" ")}`.trim();

    setStatus({ kind: "publishing" });

    const results: PublishResult[] = await Promise.all(
      selected.map(async (platform): Promise<PublishResult> => {
        try {
          const fd = new FormData();
          if (file) fd.append("image", file);
          fd.append("caption", fullCaption);
          const action = platform === "instagram" ? publishToInstagramAction : publishToFacebookAction;
          const result = await action(fd);
          return { platform, success: true, postId: result.postId };
        } catch (e) {
          return { platform, success: false, error: e instanceof Error ? e.message : "Failed" };
        }
      }),
    );

    setStatus({ kind: "done", results });

    if (results.every((r) => r.success)) {
      setTimeout(onPublished, 2200);
    }
  }

  // -- Done state ----------------------------------------------------
  if (status.kind === "done") {
    const allSuccess = status.results.every((r) => r.success);
    return (
      <div className="border-t border-stone-100 bg-stone-50/60 p-5">
        <div className="space-y-2">
          {status.results.map((r) => (
            <div
              key={r.platform}
              className={
                "rounded-md border px-3 py-2 text-xs " +
                (r.success
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-300 bg-red-50 text-red-900")
              }
            >
              <span className="font-medium">
                {r.success ? "✓ Posted to" : "✗ Failed on"} {platformLabel(r.platform)}
              </span>
              {r.error && <span className="ml-2 text-red-700">— {r.error}</span>}
            </div>
          ))}
        </div>
        {!allSuccess && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setStatus({ kind: "idle" })}
              className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              Close
            </button>
          </div>
        )}
      </div>
    );
  }

  // -- Form state ----------------------------------------------------
  return (
    <div className="space-y-4 border-t border-stone-100 bg-stone-50/60 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium uppercase tracking-wide text-stone-600">
          Publish
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-md px-1.5 py-0.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
        >
          ✕
        </button>
      </div>

      <fieldset>
        <legend className="mb-2 block text-xs font-medium text-stone-700">Where</legend>
        <div className="space-y-1.5">
          {connections.instagram && (
            <Checkbox
              label={`Instagram · @${connections.instagram.handle}`}
              checked={igSelected}
              onChange={() => togglePlatform("instagram")}
            />
          )}
          {connections.facebook && (
            <Checkbox
              label={`Facebook · ${connections.facebook.pageName}`}
              checked={fbSelected}
              onChange={() => togglePlatform("facebook")}
            />
          )}
        </div>
      </fieldset>

      <div>
        <label className="block text-xs font-medium text-stone-700">
          Image{" "}
          {imageRequired ? (
            <span className="text-red-500">*</span>
          ) : (
            <span className="ml-1 text-[10px] text-stone-400">
              {fbSelected ? "(optional — Facebook supports text-only)" : "(optional)"}
            </span>
          )}
        </label>
        <p className="mt-0.5 text-[11px] text-stone-500">
          Auto-cropped to 1080×1080 square. Up to 8MB.
        </p>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={publishing}
          className="mt-2 block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-stone-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-stone-800 disabled:opacity-50"
        />
        {previewUrl && (
          <div className="mt-2 overflow-hidden rounded-md border border-stone-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Preview" className="block max-h-40 w-full object-contain" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePublish}
          disabled={nothingSelected || blockedByMissingImage || publishing}
          className="rounded-md bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-amber-400"
        >
          {publishing
            ? "Publishing…"
            : selected.length === 0
              ? "Pick at least one platform"
              : `Publish to ${selected.length === 1 ? platformLabel(selected[0]) : `${selected.length} platforms`}`}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={publishing}
          className="rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// -- Small helpers ------------------------------------------------------------

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 text-sm text-stone-800 hover:bg-stone-100">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
      />
      {label}
    </label>
  );
}

function AngleBadge({ angle }: { angle: DraftAngle }) {
  const styles: Record<DraftAngle, string> = {
    Formal: "bg-stone-200 text-stone-800",
    Casual: "bg-amber-100 text-amber-900",
  };
  return (
    <span className={"rounded-full px-2.5 py-0.5 text-xs font-medium " + styles[angle]}>
      {angle}
    </span>
  );
}

function platformLabel(p: Platform): string {
  return p === "instagram" ? "Instagram" : "Facebook";
}
