"use client";

import { useState, useTransition } from "react";
import { pollInstagramDMsAction } from "@/app/actions";

export function RefreshDMsButton() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: "ok"; text: string } | { kind: "err"; text: string } | null>(null);

  function handleRefresh() {
    setStatus(null);
    startTransition(async () => {
      try {
        const result = await pollInstagramDMsAction();
        if (result.added > 0) {
          setStatus({ kind: "ok", text: `${result.added} new — reloading…` });
          setTimeout(() => window.location.reload(), 600);
        } else {
          setStatus({
            kind: "ok",
            text: result.checked === 0
              ? "No conversations on this account yet."
              : `Up to date (checked ${result.checked} message${result.checked === 1 ? "" : "s"}).`,
          });
        }
      } catch (e) {
        setStatus({ kind: "err", text: e instanceof Error ? e.message : "Refresh failed" });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleRefresh}
        disabled={isPending}
        className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-500"
      >
        {isPending ? "Pulling from Instagram…" : "Pull DMs from Instagram"}
      </button>
      {status && (
        <span
          className={
            "text-xs " + (status.kind === "ok" ? "text-stone-600" : "text-red-700")
          }
        >
          {status.text}
        </span>
      )}
    </div>
  );
}
