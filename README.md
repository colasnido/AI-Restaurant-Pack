# AI Restaurant Pack

A vertical SaaS for independent restaurants — a bundled set of "AI employees" that handle recurring digital work. The owner connects their tools, fills in a short config, and the AI staff goes live.

**Two AI employees are live in this MVP:**

- **Social Media Poster** — generates caption drafts in your brand voice and publishes to Instagram + Facebook Page.
- **Customer DM Responder** — receives Instagram and Messenger DMs via webhook, auto-replies to confident factual questions, sends a holding reply to complaints, and defers ambiguous messages to the owner for manual approval.

Four more employees (supplier reminders, sales analytics, inventory alerts, reservation handler) are scoped on the landing page as "coming soon."

---

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19**
- **Tailwind CSS v4** + custom **Fraunces** display font
- **TypeScript** end-to-end
- **Google Gemini API** (`@google/genai`) — `gemini-2.5-flash` for content generation, `gemini-2.5-flash-lite` for the high-frequency auto-reply decision
- **Meta Graph API v22.0** — Instagram Business Login + Facebook Page OAuth, messaging, content publishing, webhook signature verification
- **`sharp`** — server-side image resize/crop to 1080×1080 JPEG for Instagram
- **JSON file persistence** at `data/store.json` and `data/restaurant.json` (prototype-grade; Supabase migration planned)

---

## Prerequisites

- **Node.js 20+** and npm
- **A Google Gemini API key** — free tier works. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
- **ngrok** (or any HTTPS tunnel) — required for OAuth callbacks and webhooks during local dev. Get it at [ngrok.com](https://ngrok.com).
- **A Meta Developer account** with an Instagram App and Facebook App configured. Full external setup walkthrough is in [`docs/meta-setup.md`](docs/meta-setup.md) — budget 30–60 minutes for that the first time.

---

## Quick start (demo only, no Meta integration)

If you just want to see the landing page and the animated demo running locally:

```bash
git clone https://github.com/YOUR-USERNAME/AI-Restaurant-Pack.git
cd AI-Restaurant-Pack
npm install
cp .env.example .env.local
# Open .env.local and set GEMINI_API_KEY=... (others can stay placeholders)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll see the animated demo. Click **Get started** or **See the full pack** to reach the bundle landing.

The `/poster` and `/dm-responder` pages will load but won't have a connected Instagram/Facebook account, so publishing and receiving real DMs won't work without the full setup below.

---

## Full setup (with Instagram + Facebook live)

### 1. Install + env

```bash
git clone https://github.com/YOUR-USERNAME/AI-Restaurant-Pack.git
cd AI-Restaurant-Pack
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where it comes from |
| --- | --- |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| `META_APP_ID` | Meta Developer dashboard → your Instagram app → **Business Login setup** (Instagram-scoped, not the top-level FB App ID) |
| `META_APP_SECRET` | Same screen as above |
| `META_FB_APP_ID` | Meta Developer dashboard → your Facebook app → **App Settings → Basic** |
| `META_FB_APP_SECRET` | Same screen as above |
| `META_WEBHOOK_VERIFY_TOKEN` | Any random string — generate with `openssl rand -hex 32`. Paste the same string into both your IG App and FB App webhook configs in the Meta dashboard. |
| `APP_BASE_URL` | Your ngrok HTTPS URL during dev (e.g. `https://abcd-1234.ngrok-free.app`). In production, your real domain. |

### 2. Start ngrok and the dev server

In two terminals:

```bash
# Terminal 1 — ngrok pointing at the Next.js port
ngrok http 3000
# Copy the https URL it prints — put it in .env.local as APP_BASE_URL
```

```bash
# Terminal 2 — Next.js dev server
npm run dev
```

### 3. Configure the Meta dashboard

Follow [`docs/meta-setup.md`](docs/meta-setup.md). At a high level:

1. Create or open your **Instagram App** in the Meta Developer dashboard.
   - Add the **Instagram Business Login** product.
   - Add **Webhooks** → callback URL `<APP_BASE_URL>/api/webhooks/instagram`, verify token = `META_WEBHOOK_VERIFY_TOKEN`, subscribe to the `messages` field.
   - Add yourself as a Tester under **App roles**.
2. Create or open your **Facebook App** (separate app from the Instagram one).
   - Add **Facebook Login**, **Messenger**, and **Pages** products.
   - Add Webhooks → same callback URL, same verify token, subscribe to the `messages` field at the Page level.
   - Add yourself and any test customer as **Testers**.

### 4. Connect accounts in the app

1. Open [`http://localhost:3000/settings`](http://localhost:3000/settings).
2. Fill in the restaurant config (name, cuisine, city, signature dishes, brand voice, knowledge base — hours, prices, delivery, allergens).
3. Click **Connect Instagram** → finish the OAuth flow → green pill appears.
4. Click **Connect Facebook** → pick your Page → green pill appears.

### 5. Test the flows

- **DM auto-reply:** From a Tester customer account, DM your Instagram or Facebook Page (`"Are you open Sunday?"`). The reply arrives within seconds. The conversation shows up in [`/dm-responder`](http://localhost:3000/dm-responder) marked auto-sent.
- **Publish:** Open [`/poster`](http://localhost:3000/poster). Type a topic, click Generate, upload a photo, pick a draft, click Publish. The post appears on your Instagram and Facebook Page.

---

## Project structure

```
app/
  page.tsx              # Animated demo landing (with Get started / See the full pack CTAs)
  pack/page.tsx         # Editorial bundle landing (all 6 employees)
  poster/page.tsx       # Social Media Poster UI
  dm-responder/page.tsx # Customer DM Responder UI
  settings/page.tsx     # Restaurant config + IG/FB connection management
  privacy/page.tsx      # Privacy Policy (for Meta App Review)
  terms/page.tsx        # Terms of Service (for Meta App Review)
  api/
    auth/instagram/     # IG OAuth start + callback
    auth/facebook/      # FB OAuth start + callback
    webhooks/instagram/ # Meta webhook receiver (handles both IG and FB Page events)
    diagnostics/        # Dev-only debug endpoints

lib/
  generate-drafts.ts    # Gemini → caption drafts
  generate-replies.ts   # Gemini → reply drafts (manual approval flow)
  auto-reply.ts         # Gemini decision: auto-send / holding-reply / defer
  meta-api.ts           # Thin Meta Graph API client (OAuth, messaging, publishing)
  server-store.ts       # JSON file store for IG/FB connections + DMs (3-day expiry)
  restaurant-store.ts   # JSON file store for restaurant config
  types.ts              # Shared types

components/             # Client components (DM app, poster app, settings form, nav)
docs/                   # Setup guides + demo script + validation script
scripts/smoke-test.ts   # Standalone Gemini sanity check
```

---

## Useful scripts

```bash
npm run dev              # Start Next.js dev server (Turbopack)
npm run build            # Production build — type-checks + bundles
npm run start            # Run the production build
npx tsx --env-file=.env.local scripts/smoke-test.ts
                         # Hit the Gemini generators in isolation,
                         # outside the Next.js request cycle
```

---

## Deployment

The app is designed to deploy to **Vercel** with minimal config:

1. Push to GitHub.
2. Import the repo into Vercel.
3. Add all `.env.local` variables to the Vercel project's environment variables.
4. Update `APP_BASE_URL` to your Vercel domain.
5. Update the **Privacy Policy URL** and **Terms of Service URL** in both Meta apps to the Vercel `/privacy` and `/terms` routes.
6. Update the webhook callback URLs in both Meta apps to `https://<your-domain>/api/webhooks/instagram`.

Note: `data/store.json` is local-disk persistence and **does not work on Vercel** (filesystem is read-only). Before deploying to production, swap `lib/server-store.ts` and `lib/restaurant-store.ts` to a real database (Supabase is the planned target — see [CLAUDE.md](CLAUDE.md)).

---

## Going public

The app currently runs in Meta's **Dev Mode**, which means only Testers of your IG/FB apps can:

- Connect their accounts via OAuth
- Send DMs that trigger webhooks

To accept real restaurant customers, you need **Meta App Review** for:

- `instagram_business_manage_messages`
- `instagram_business_content_publish`
- `pages_messaging`
- `pages_manage_posts`

A submission-ready screencast script is in [`docs/demo-script.md`](docs/demo-script.md) (Version B). Allow 2–6 weeks end-to-end for App Review.

---

## Status

Prototype phase, design-partner onboarding underway with restaurants in Angeles City, Philippines. No multi-tenancy, auth, or billing yet — one restaurant per deployment. See [CLAUDE.md](CLAUDE.md) for the full strategy doc and roadmap.

---

## License

Private — not licensed for redistribution yet.
