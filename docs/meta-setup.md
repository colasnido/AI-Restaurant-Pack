# Meta / Instagram Setup Guide

End-to-end walkthrough to wire the DM Responder to a real Instagram business account using Meta's tester mode (no app review required).

> **Time budget**: 30-60 min if everything goes smoothly. **Plan for 1-2 hours** because Meta's dashboard is finicky and your IG account may need to be converted to a Business account.

## Prerequisites — fix these first or steps later will fail

1. **Instagram account is a Business or Creator account** (not Personal). Convert in IG app: Settings → Account → Switch to Professional Account.
2. **Instagram account is connected to a Facebook Page.** This is non-negotiable for Meta's messaging APIs. If you don't have one, create a Page at [facebook.com/pages/create](https://www.facebook.com/pages/create), then in the IG app: Settings → Account → Linked accounts → Facebook → connect to that Page.
3. **You're an admin of both** the Facebook Page and the Meta developer account you're about to create.

## 1. Create the Meta app (5 min)

1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps) and click **Create App**.
2. Use case: **Other** → app type: **Business**. (The "Business" type is what unlocks Instagram messaging.)
3. Name: anything. Contact email: yours.
4. Once created, you land on the App Dashboard.

## 2. Add the Instagram Messaging use case (5 min)

1. In the left sidebar, click **Use Cases**.
2. Click **Add Use Case** → search for **Instagram** → pick the **"Manage messaging on Instagram"** (or similarly-named) use case.
3. Once added, click into it. You'll see the required permissions:
   - `instagram_business_basic`
   - `instagram_business_manage_messages`
4. Both will show as "Available" for tester accounts (no review needed).

## 3. Configure OAuth redirect URI (2 min)

In the use case settings, find **OAuth Redirect URIs** and add:

```
http://localhost:3000/api/auth/instagram/callback
```

If you're tunneling through ngrok (next step), also add the ngrok HTTPS URL version:

```
https://YOUR-NGROK-SUBDOMAIN.ngrok-free.app/api/auth/instagram/callback
```

## 4. Run ngrok so Meta can reach your localhost (5 min)

Meta delivers webhook events via HTTP POST to a public URL. `localhost:3000` won't work. Use ngrok (free tier is fine):

```sh
# install ngrok if you don't have it: https://ngrok.com/download
ngrok http 3000
```

Copy the HTTPS forwarding URL (something like `https://abc-123.ngrok-free.app`). You'll use it for:
- The OAuth redirect URI (step 3, the second variant)
- The webhook callback URL (step 5)
- The `APP_BASE_URL` env var (step 7)

> **Note**: ngrok URLs change every time you restart it on the free tier. You'll need to update Meta's dashboard each time. Cloudflare Tunnel gives stable URLs free if this becomes annoying.

## 5. Configure the webhook (5 min)

1. In your Meta app dashboard, find **Webhooks** in the sidebar.
2. Click **Add subscription** → pick the **Instagram** object.
3. **Callback URL**: `https://YOUR-NGROK-SUBDOMAIN.ngrok-free.app/api/webhooks/instagram`
4. **Verify Token**: pick a random string (e.g. run `openssl rand -hex 32`). You'll put this same string in `.env.local`.
5. Click **Verify and Save**. Meta hits your webhook with a GET; the route handler echoes the challenge if the verify token matches. If you see "Verification failed," check that:
   - The dev server is running and accessible via your ngrok URL
   - `META_WEBHOOK_VERIFY_TOKEN` in `.env.local` matches what you typed in the dashboard
6. After verification, subscribe to the **`messages`** field. (Other fields like `message_reactions`, `message_postbacks` aren't used yet.)

## 6. Add yourself as a Tester (3 min)

Tester mode lets you skip app review entirely for accounts you control:

1. In the app dashboard, **Roles** → **Roles** → **Add People** → **Tester**.
2. Add your Facebook account.
3. Accept the tester invite at [developers.facebook.com/settings/developer/requests](https://developers.facebook.com/settings/developer/requests).
4. Connect your IG business account: in the use case settings, find **Test users** or **Connected accounts**, and add your IG handle.

> **Limit**: tester mode supports up to ~25 connected accounts. Plenty for design partners. You only need full app review when going public.

## 7. Drop credentials into `.env.local` (1 min)

In your project root, edit `.env.local` and add:

```
META_APP_ID=<from your app dashboard, top of the page>
META_APP_SECRET=<from app dashboard → Settings → Basic → "Show" next to App Secret>
META_WEBHOOK_VERIFY_TOKEN=<the same random string you put in step 5>
APP_BASE_URL=https://YOUR-NGROK-SUBDOMAIN.ngrok-free.app
```

> **Security note**: never commit `.env.local`. The App Secret is as sensitive as a password.

## 8. Restart the dev server (1 min)

Env vars only load on boot:

```sh
# Stop your running dev server (Ctrl+C)
npm run dev
```

## 9. Connect your Instagram (1 min)

1. Open `https://YOUR-NGROK-SUBDOMAIN.ngrok-free.app/settings` in a browser.
2. Scroll to **Instagram connection** → click **Connect Instagram**.
3. Approve the OAuth dialog on Instagram.
4. You'll land back on `/settings` with a **Connected as @yourhandle** badge.

## 10. Test the full loop (5 min)

1. From a different IG account (a friend's, a second account), DM your business account a question like "Are you open today?"
2. Within ~10 seconds, the DM should appear in `/dm-responder` with a **Real** tag.
3. Click **Draft 3 replies** → pick one → **Approve & send**.
4. Switch to the customer account on Instagram. The reply should be in their inbox.

If you hit an issue at any step, check the dev server logs and the **Webhook → Activity** tab in the Meta dashboard.

---

## Common gotchas

- **"OAuth state mismatch"** on callback → the `ig_oauth_state` cookie expired. Try the Connect flow again.
- **Webhook says "Verification failed"** → mismatch between `META_WEBHOOK_VERIFY_TOKEN` env var and what you typed in Meta's dashboard. Restart dev server after editing `.env.local`.
- **DM arrives but doesn't appear in /dm-responder** → check Meta's **Webhooks → Activity** logs. If Meta got a 401, your `META_APP_SECRET` is wrong (signature verification fails). If Meta got a 5xx, check your dev server logs.
- **"Send message failed: 400"** when approving → most common cause is the IG account is not properly connected to a Facebook Page (see Prerequisite #2). Less commonly, the customer is outside the [24-hour message window](https://developers.facebook.com/docs/messenger-platform/instagram/features/standard-messaging) — Meta restricts when businesses can initiate messages. Replies to recent customer DMs are always fine.
- **ngrok URL changed** → you have to update three places: OAuth redirect URI, webhook callback URL, `APP_BASE_URL` env var. Restart dev server.

## When to graduate from tester mode

You only need to submit for App Review when you want a restaurant other than your testers to install this. That's a separate multi-week process — start early but don't block design-partner work on it. See the previous chat for the full app-review playbook.
