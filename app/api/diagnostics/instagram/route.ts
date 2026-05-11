import { NextResponse } from "next/server";
import { getConnection } from "@/lib/server-store";

// Diagnostic endpoint — hit this in your browser to see what Meta thinks about
// the connected Instagram account. Tells us:
//   - Is the app still subscribed to receive messages for this IG account?
//   - Does the access token still work?
//   - What's the app permission state?
//
// Hit at: <your-ngrok>/api/diagnostics/instagram

export async function GET() {
  const connection = await getConnection();
  if (!connection) {
    return NextResponse.json({ error: "No Instagram connection. Connect via /settings first." });
  }

  const out: Record<string, unknown> = {
    storedConnection: {
      igUserId: connection.igUserId,
      username: connection.username,
      connectedAt: connection.connectedAt,
      tokenLength: connection.accessToken.length,
    },
  };

  // 1. Verify the token works by fetching user info
  try {
    const meRes = await fetch(
      `https://graph.instagram.com/v22.0/me?fields=user_id,username,account_type&access_token=${encodeURIComponent(connection.accessToken)}`,
    );
    out.meEndpoint = {
      ok: meRes.ok,
      status: meRes.status,
      body: meRes.ok ? await meRes.json() : await meRes.text(),
    };
  } catch (e) {
    out.meEndpoint = { error: e instanceof Error ? e.message : String(e) };
  }

  // 2. List apps subscribed to webhooks for this IG account
  try {
    const subRes = await fetch(
      `https://graph.instagram.com/v22.0/${encodeURIComponent(connection.igUserId)}/subscribed_apps?access_token=${encodeURIComponent(connection.accessToken)}`,
    );
    out.subscribedApps = {
      ok: subRes.ok,
      status: subRes.status,
      body: subRes.ok ? await subRes.json() : await subRes.text(),
    };
  } catch (e) {
    out.subscribedApps = { error: e instanceof Error ? e.message : String(e) };
  }

  return NextResponse.json(out, { status: 200 });
}
