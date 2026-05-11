"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/poster", label: "Social Poster" },
  { href: "/dm-responder", label: "DM Responder" },
  { href: "/settings", label: "Settings" },
] as const;

export function Nav() {
  const pathname = usePathname();
  // The landing page is a demo-only entry point — no nav, just the two CTAs.
  if (pathname === "/") return null;
  return (
    <nav className="border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-stone-900">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-600" aria-hidden />
          AI Restaurant Pack
        </Link>
        <div className="flex gap-5 text-sm">
          {links.map((l) => {
            const isActive = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  "transition-colors " +
                  (isActive
                    ? "font-medium text-stone-900"
                    : "text-stone-500 hover:text-stone-800")
                }
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
