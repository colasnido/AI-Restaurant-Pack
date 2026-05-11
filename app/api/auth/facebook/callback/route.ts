import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  exchangeFacebookCodeForUserToken,
  exchangeForLongLivedFacebookUserToken,
  getFacebookPagesAndTokens,
  subscribeFacebookPageToMessages,
} from "@/lib/meta-api";
import { saveFacebookConnection } from "@/lib/server-store";

const STATE_COOKIE = "fb_oauth_state";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return redirectToSettings({
      fb_error: url.searchParams.get("error_description") || error,
    });
  }

  const store = await cookies();
  const expectedState = store.get(STATE_COOKIE)?.value;
  store.delete(STATE_COOKIE);

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectToSettings({ fb_error: "OAuth state mismatch — try connecting again." });
  }

  try {
    const shortToken = await exchangeFacebookCodeForUserToken(code);
    const longToken = await exchangeForLongLivedFacebookUserToken(shortToken);
    const pages = await getFacebookPagesAndTokens(longToken);

    if (pages.length === 0) {
      return redirectToSettings({
        fb_error:
          "No Facebook Pages found for this account. Make sure your Page is owned by the FB account you authorized with.",
      });
    }

    // For the prototype, just use the first Page. Multi-Page selection UI is a
    // later improvement.
    const page = pages[0];

    // Subscribe the Page to messaging webhooks. Best-effort — if this fails
    // (e.g. pages_messaging permission not granted), we still save the
    // connection so publishing keeps working. The owner can re-authorize later
    // to enable messaging.
    let subscriptionError: string | null = null;
    try {
      await subscribeFacebookPageToMessages({
        pageId: page.id,
        pageAccessToken: page.accessToken,
      });
    } catch (e) {
      subscriptionError = e instanceof Error ? e.message : "subscription failed";
      console.warn("[fb-oauth] page messaging subscription failed:", subscriptionError);
    }

    await saveFacebookConnection({
      pageId: page.id,
      pageName: page.name,
      pageAccessToken: page.accessToken,
      connectedAt: new Date().toISOString(),
    });

    if (subscriptionError) {
      return redirectToSettings({
        fb_connected: "1",
        fb_warning: `Page connected but Messenger webhooks couldn't be subscribed: ${subscriptionError}. Publishing still works.`,
      });
    }

    return redirectToSettings({ fb_connected: "1" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Facebook OAuth flow failed.";
    return redirectToSettings({ fb_error: message });
  }
}

function redirectToSettings(params: Record<string, string>): NextResponse {
  const base = (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
  const target = new URL("/settings", base);
  for (const [k, v] of Object.entries(params)) target.searchParams.set(k, v);
  return NextResponse.redirect(target);
}
