import { BrandSummary } from "@/components/brand-summary";
import { PosterApp } from "@/components/poster-app";
import type { ConnectionInfo } from "@/components/poster-app";
import { getConnection, getFacebookConnection } from "@/lib/server-store";

export default async function PosterPage() {
  const ig = await getConnection();
  const fb = await getFacebookConnection();

  const connections: ConnectionInfo = {
    instagram: ig ? { handle: ig.username } : undefined,
    facebook: fb ? { pageName: fb.pageName } : undefined,
  };

  const connectionLine = describeConnections(connections);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Social Media Poster
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          AI captions, your voice
        </h1>
      </header>

      <BrandSummary />

      <div className="mt-8">
        <PosterApp connections={connections} />
      </div>
    </main>
  );
}

function describeConnections(c: ConnectionInfo): string {
  if (c.instagram && c.facebook) {
    return `Instagram (@${c.instagram.handle}) and Facebook (${c.facebook.pageName})`;
  }
  if (c.instagram) return `Instagram (@${c.instagram.handle})`;
  if (c.facebook) return `Facebook (${c.facebook.pageName})`;
  return "Instagram or Facebook — connect first on Settings";
}
