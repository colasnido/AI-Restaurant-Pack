# AI Restaurant Operations Pack

## Project overview

A vertical SaaS for restaurants: a bundled set of "AI employees" that handle the recurring digital work most restaurants either do badly or skip entirely. Restaurant owner signs up, connects their tools, fills in a short config wizard, and the AI staff goes live.

Positioned as a product (a fixed bundle), with marketplace architecture underneath so we can open it up to third-party "AI employees" later. We are NOT building a generic marketplace right now — that comes after we have proof of demand and retention.

## Target customer

- Independent restaurants and small chains (1–5 locations)
- Owner/manager is technically light, time-poor, lives on Instagram/WhatsApp
- Initial geographic focus: Angeles City / Central Luzon, Philippines (founder is local). Expand from there.
- Pricing hypothesis: ~₱5,000–15,000/month (≈$99–299 USD), per location, with a discounted first location

## The 6 AI employees (full vision)

1. Social media poster — generates and schedules posts
2. AI customer support — answers DMs/emails about hours, menu, allergens, bookings
3. Supplier reminders — schedule-based agent that nudges suppliers based on order patterns
4. Sales analytics — POS-connected dashboard with insights
5. Inventory alerts — low-stock warnings tied to POS/inventory system
6. Automated reservation handling — voice/SMS/web booking agent

## MVP scope (build this first, in order)

**Tier 1 — Build now:**
1. Social media poster (start here, this is the prototype)
2. AI customer support
3. Supplier reminders

**Tier 2 — Build after Tier 1 is in paying hands:**
4. Sales analytics (requires POS integration — hardest part)
5. Inventory alerts

**Tier 3 — Defer to v2:**
6. Reservation handling (voice AI is its own product, too risky for MVP)

Do NOT build all six at once. Tier 1 must be in the hands of 3–5 design partners and proving value before Tier 2 starts.

## Tech stack (decided)

- **Frontend**: Next.js (App Router) + Tailwind + shadcn/ui
- **Backend**: Next.js API routes (start), separate service later if needed
- **Database**: Supabase (Postgres + Auth + RLS)
- **Auth**: Clerk OR Supabase Auth (decide on first auth task — Supabase Auth is simpler if we're already using Supabase)
- **Job queue / scheduling**: Inngest (built for AI agent workflows, handles retries)
- **Agent layer**: Google Gemini API via `@google/genai` (gemini-2.5-flash for both generators). Switched from Anthropic Claude on 2026-05-10 — founder's call, primarily on cost/availability for PH market. Code is provider-isolated to `lib/generate-drafts.ts` and `lib/generate-replies.ts`, swappable in ~30 LOC each if we ever flip back.
- **OAuth integrations**: Nango or Pipedream Connect (avoid building Instagram/Gmail OAuth from scratch)
- **Billing**: Stripe (subscriptions, with PHP currency support — verify available payment methods for PH market)
- **Hosting**: Vercel (frontend + API), Supabase (DB), Inngest Cloud (jobs)
- **Monitoring**: Sentry for errors, PostHog for product analytics

## Architecture principles

- **Multi-tenant from day one.** Every table that holds restaurant data must have `tenant_id` (or `restaurant_id`) and Supabase RLS policies enforcing isolation. This is non-negotiable — fix security before features.
- **Marketplace-ready schema.** Even though we're shipping a bundle, model the data as: `Restaurants` → install → `Employees` (where `Employees` is a typed entity). This way, adding a 7th employee later is a config change, not a refactor.
- **Approval queue for first 2 weeks.** Every AI action (post, reply, email) generates a draft that the restaurant approves before it goes live. After 14 days of approvals or X successful posts, optional auto-pilot mode unlocks. This builds trust and protects the brand.
- **Run history is a first-class feature.** Every agent execution is logged with input, output, tools called, cost, and duration. Restaurant owner can see exactly what happened.
- **Time-saved digest.** Weekly email summarizing what each AI employee did and estimated hours saved. This is the retention weapon — restaurants cancel what they can't see value in.

## Data model (starting sketch)

- `restaurants` — tenant root (id, name, cuisine, hours, brand voice, etc.)
- `users` — owners/staff with role per restaurant
- `integrations` — connected tools per restaurant (instagram, gmail, supplier_emails, etc.)
- `employees` — installed AI employees per restaurant (type: social_poster | support | supplier, status, config_json)
- `runs` — every agent execution (employee_id, started_at, status, input, output, cost_usd, tools_used)
- `drafts` — pending content awaiting approval (run_id, type, content, status: pending | approved | rejected | sent)
- `events` — append-only log for analytics

## Build order (90 days)

**Weeks 1–2 — Validation, no code yet**
- Talk to 15 restaurants in Angeles City. Script lives in `/docs/validation-script.md` (to be written).
- Get 3 verbal commitments to be design partners.
- If can't get 3, reshape product before writing code.

**Weeks 3–5 — Hardcoded prototype for ONE restaurant**
- Build social media poster + customer support agent for one real design partner.
- No multi-tenancy yet, no dashboard, no auth. Just prove the AI quality.
- Hand-onboard the customer over Zoom.

**Weeks 6–8 — Wrap in real product**
- Multi-tenant schema, signup, basic dashboard, onboarding wizard.
- Add supplier reminder agent.
- Onboard design partners 2 and 3.

**Weeks 9–10 — Billing + polish**
- Stripe subscriptions.
- Time-saved digest email.
- Approval queue UX.

**Weeks 11–12 — Soft launch**
- Local restaurant FB groups, restaurant associations, ProductHunt.
- Begin Tier 2 (analytics, inventory).

## Strategic decisions already made (don't relitigate without reason)

- **Vertical, not horizontal.** Restaurants only. Don't be tempted by "this could work for salons too" until restaurants are working.
- **Product first, marketplace later.** Schema is marketplace-ready, but UX is a fixed bundle until we earn the right.
- **POS-agnostic to start.** Toast/Square/Clover integrations are gated and slow. Don't block MVP on them. Tier 2 picks one POS to integrate first.
- **Approval-first AI.** Auto-pilot is a graduation, not a default.
- **Bootstrap mindset.** Cheapest path to 5 paying restaurants beats best architecture.

## Things we are NOT doing in MVP

- Voice/phone AI for reservations (defer to v2)
- POS integrations (defer to Tier 2)
- Third-party AI employee creators (after product-market fit)
- Mobile native apps (web-responsive is enough)
- Multi-language UI (English only at first; restaurant-facing content can be Tagalog/Filipino since the AI generates it)
- Custom AI training/fine-tuning (a frontier model with good prompts + retrieval is enough)

## Coding standards

- TypeScript everywhere. No `any` unless commented why.
- Server Components by default in Next.js; Client Components only when needed.
- Every database query in a server function with auth check on top.
- Every external API call (Gemini, Instagram, Gmail) wrapped in a retry-able job (Inngest), never fired from a request handler directly.
- Secrets in env vars, never committed. `.env.example` always up to date.
- Prefer boring, well-documented libraries over clever ones.

## How to work with the founder

- Founder is vibe-coding solo, technical level: learning. Explain non-obvious decisions briefly.
- Prefer fewer files, simpler structure, over "best practice" sprawl. We can refactor at 10 customers, not at 0.
- When uncertain about a product decision, ASK before building. Don't assume.
- When you change something significant, update this CLAUDE.md so the next session is briefed.

## Current status

- Strategy: locked
- Validation calls: **4 verbal yeses** secured from Angeles City restaurants (2026-05-09). Founder reports 3-4 of them hit ≥2 strong-commitment signals per [docs/validation-script.md](docs/validation-script.md). Hot problems that resonated: customer DMs + social posting (both Tier 1).
- Code: **two Tier 1 agents wired to Gemini** (gemini-2.5-flash via `@google/genai`, structured outputs via `responseSchema`) + **per-browser owner config** + **real Instagram DM integration** (skeleton). Stack: Next.js 16 + React 19 + Tailwind v4 + TypeScript (App Router, Turbopack). Landing page uses Fraunces serif (next/font) for editorial hospitality feel.
  - **Restaurant config persistence**: cookie-backed via [lib/restaurant-store.ts](lib/restaurant-store.ts) (`restaurant_config` cookie, 1yr TTL, httpOnly). Owner edits at `/settings` with a 5-field form (name, cuisine, city, signature dishes, voice). Falls back to [lib/restaurant.ts](lib/restaurant.ts) `defaultRestaurant` (Lola Rosa's) when no cookie. **Single owner per browser, no signup, no DB**. Ready to swap to Supabase/auth in Weeks 6-8 (per build plan above) without touching the agent code.
  - **Instagram integration** (path B, code complete, requires external Meta dashboard config): OAuth via Instagram Login API, webhook receiver with HMAC-SHA256 verify, send-reply via Graph API v22.0. Code: [lib/meta-api.ts](lib/meta-api.ts), [app/api/auth/instagram/start/route.ts](app/api/auth/instagram/start/route.ts), [app/api/auth/instagram/callback/route.ts](app/api/auth/instagram/callback/route.ts), [app/api/webhooks/instagram/route.ts](app/api/webhooks/instagram/route.ts). Server store (tokens + DM queue): [lib/server-store.ts](lib/server-store.ts) — JSON file at `data/store.json` (gitignored). **External setup walkthrough lives in [docs/meta-setup.md](docs/meta-setup.md)** — 30-60 min of Meta dashboard work + ngrok required to activate; until then, the DM responder shows hardcoded sample DMs. Built on the founder's request despite earlier advice to validate paste-in workflow first.
  - **Social Media Poster** at `/poster` — generates 3 caption drafts (Story / Direct offer / Engagement question) per request. **Direct publish to Instagram works end-to-end** (image upload → server-side resize+crop to 1080×1080 JPEG via `sharp` → ngrok-served → Meta container API → status polling → publish). Generator: [lib/generate-drafts.ts](lib/generate-drafts.ts). UI: [components/poster-app.tsx](components/poster-app.tsx). Publish API: [lib/meta-api.ts](lib/meta-api.ts) `publishInstagramPost`. Server action: [app/actions.ts](app/actions.ts) `publishToInstagramAction`. Requires `instagram_business_content_publish` scope (Standard Access auto-granted to testers as of 2026-05-10).
  - **Customer DM Responder** at `/dm-responder` — reads sample inbox of 6 hardcoded DMs ([lib/dm-samples.ts](lib/dm-samples.ts)), generates 3 reply drafts (Warm / Concise / Helpful) per message. Generator: [lib/generate-replies.ts](lib/generate-replies.ts). UI: [components/dm-app.tsx](components/dm-app.tsx).
  - **Landing page** at `/` — bundle view of all 6 AI employees (2 active, 4 "coming soon").
  - Both generators auto-fall back to in-voice mocks when `ANTHROPIC_API_KEY` is unset, so the demo works without a key.
  - Hardcoded restaurant config (Lola Rosa's Kitchen) in [lib/restaurant.ts](lib/restaurant.ts) — swap this single object to demo a different brand.
  - No DB, no auth, no multi-tenancy yet (per prototype phase).
- Next concrete steps:
  1. **Pick ONE** of the 4 to be design partner #1. Other 3 go on waitlist with a warm weekly update — do not onboard in parallel.
  2. Run a 60-90 min brand discovery + access call with the chosen partner. Collect: brand voice in their words, 20+ past IG posts, 30+ recent customer DMs with the replies they sent, IG/Messenger access, hours/menu/allergens.
  3. Replace [lib/restaurant.ts](lib/restaurant.ts) with their real config; add `GEMINI_API_KEY` to `.env.local` (key from aistudio.google.com/apikey); the generator switches to live Gemini automatically.
  4. Build the customer DM responder (Tier 1 #2) — same pattern: drafts only, owner approves, hardcoded for this one restaurant.
  5. After 2 weeks of partner #1 actively using both, onboard partner #2.

---

*Last updated: 2026-05-09. Update this file whenever a major decision changes.*
