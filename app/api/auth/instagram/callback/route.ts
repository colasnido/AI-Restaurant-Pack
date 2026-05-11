import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  exchangeCodeForToken,
  exchangeForLongLivedToken,
  getInstagramUserInfo,
  subscribeAppToInstagramMessages,
} from "@/lib/meta-api";
import { saveConnection } from "@/lib/server-store";

const STATE_COOKIE = "ig_oauth_state";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return redirectToSettings({ ig_error: url.searchParams.get("error_description") || error });
  }

  const store = await cookies();
  const expectedState = store.get(STATE_COOKIE)?.value;
  store.delete(STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectToSettings({ ig_error: "OAuth state mismatch — try connecting again." });
  }

  try {
    const { shortLivedToken, igUserId } = await exchangeCodeForToken(code);
    const longLivedToken = await exchangeForLongLivedToken(shortLivedToken);
    const info = await getInstagramUserInfo(longLivedToken);
    const resolvedIgUserId = info.id || igUserId;

    // Subscribe to webhook events. Without this, OAuth succeeds but Meta never
    // delivers DMs to our webhook endpoint.
    await subscribeAppToInstagramMessages({
      accessToken: longLivedToken,
      igUserId: resolvedIgUserId,
    });

    await saveConnection({
      igUserId: resolvedIgUserId,
      username: info.username,
      accessToken: longLivedToken,
      connectedAt: new Date().toISOString(),
    });

    return redirectToSettings({ ig_connected: "1" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "OAuth flow failed.";
    return redirectToSettings({ ig_error: message });
  }
}

function redirectToSettings(params: Record<string, string>): NextResponse {
  const base = (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
  const target = new URL("/settings", base);
  for (const [k, v] of Object.entries(params)) target.searchParams.set(k, v);
  return NextResponse.redirect(target);
}
