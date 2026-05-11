import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildOAuthUrl } from "@/lib/meta-api";

const STATE_COOKIE = "ig_oauth_state";

export async function GET() {
  const state = randomBytes(16).toString("hex");
  const store = await cookies();
  store.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600, // 10 min — only valid during the OAuth round-trip
    path: "/",
  });
  try {
    const url = buildOAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to build OAuth URL" },
      { status: 500 },
    );
  }
}
