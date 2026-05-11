# Demo Screencast Script

This is the shot list for recording a real screencast of AI Restaurant Pack.
Two versions in one file:

- **Version A** — short marketing demo (~90 seconds) for the landing page / social
- **Version B** — App Review submission (~3-4 minutes) for Meta App Review

Record at **1920×1080**, 30fps. Use **Loom** for the marketing one (built-in cam bubble is nice) or **OBS** for the App Review one (cleaner, no cam needed).

---

## Before you start recording

Check these are working so you don't have to re-record:

- [ ] `npm run dev` is running and ngrok is tunneling
- [ ] You're logged into the demo Instagram account in one browser window
- [ ] You're logged into the customer-side Facebook/Instagram account on your phone (or another browser) — this is the "customer" you'll DM from
- [ ] `data/restaurant.json` has a real-feeling restaurant filled in (Lola Rosa's Kitchen + knowledge base with hours, prices, delivery)
- [ ] Both IG and FB are connected on `/settings` (green pill showing username + page name)
- [ ] Browser zoom set to 100%, dev tools closed, no notifications visible
- [ ] Pick a clean browser profile with no other tabs / no bookmarks bar

---

## Version A — 90-second marketing demo

Goal: make a restaurant owner watch the whole thing and want to try it.

### Shot 1 — Hook (0:00–0:08)

**On screen:** open the landing page at `/`.

**Voiceover:**
> "If you run a restaurant, you already know the two things that eat your time:
> answering DMs all day, and posting on social. This is an AI staff that does
> both for you."

### Shot 2 — The DM problem (0:08–0:20)

**On screen:** switch to your phone screen recording. Show your Instagram inbox
with 5–6 pending unread messages. Scroll through them slowly.

**Voiceover:**
> "Sound familiar? Twenty messages a day asking the same things — are you open,
> how much, do you deliver. You either answer all of them, or your customers
> get ghosted."

### Shot 3 — The fix (0:20–0:50)

**On screen:** switch back to laptop, open `/dm-responder`. Show the empty
inbox. Then send a DM from your phone to the connected IG account:
> "Hi! Are you open this Sunday?"

Wait 3–5 seconds. The DM appears in `/dm-responder` and within 2–3 seconds an
auto-reply is shown sent. Show the customer's phone — the reply arrived there.

**Voiceover:**
> "When a customer messages you, the AI answers right away. It uses your hours,
> your menu, your prices — whatever you've told it about your restaurant. In
> their language, in your voice. Twenty-four seven."

### Shot 4 — Brand voice (0:50–1:05)

**On screen:** open `/settings`. Scroll to the Knowledge base field — show
hours, delivery, allergens already filled in. Then scroll to brand voice tone.

**Voiceover:**
> "You set up your restaurant once. The AI uses this as its memory — facts,
> tone, what to avoid. You stay in control."

### Shot 5 — Posting (1:05–1:20)

**On screen:** open `/poster`. Type a topic: "Weekend special: crispy pata".
Click Generate. Two drafts appear. Upload a photo. Click Publish.

**Voiceover:**
> "Social posts work the same way. Tell it the topic, it writes two captions in
> your voice, you pick one and publish to Instagram and Facebook at once."

### Shot 6 — Close (1:20–1:30)

**On screen:** open the published post on Instagram.

**Voiceover:**
> "Two AI employees, working in the background. We're onboarding restaurants in
> Angeles City right now. Link in the description."

---

## Version B — App Review screencast (~3-4 min)

Meta reviewers do not want polish. They want to see EXACTLY how each permission
is used, end-to-end, in the same order. Talk over the screen like you're
explaining it to a coworker.

Cover every permission you've requested. For each, the reviewer must see:
the user action that triggers the API call, the API call itself, and the
result. No skipping ahead, no jump cuts.

### Section 1 — Connect Instagram (instagram_business_basic, instagram_business_manage_messages, instagram_business_content_publish)

1. Open `/settings` while logged out of Instagram in this browser.
2. Click **Connect Instagram**.
3. Meta's OAuth screen appears — narrate: "The owner is asked to grant access
   to manage messages and publish content."
4. Approve. Get redirected back to `/settings`. Green pill appears.
5. **Say out loud**: "instagram_business_basic, instagram_business_manage_messages,
   and instagram_business_content_publish are now granted to the app for this
   restaurant's Instagram Business account."

### Section 2 — Connect Facebook Page (pages_show_list, pages_manage_posts, pages_manage_metadata, pages_messaging)

1. Same `/settings` page. Click **Connect Facebook**.
2. Meta's OAuth screen. Narrate each permission visible: "We request the
   ability to list pages, post on the page, read engagement, and reply to
   messages."
3. Approve. Page list comes back — the first page is auto-selected.
4. **Say out loud**: "pages_show_list, pages_read_engagement, pages_manage_posts,
   pages_manage_metadata, and pages_messaging are now granted."

### Section 3 — Receive and auto-reply to an Instagram DM (instagram_business_manage_messages)

1. From a tester customer account on your phone, DM the connected IG with:
   > "What time do you open on Sunday po?"
2. Switch to the laptop. Show the DM appearing in `/dm-responder` within 5
   seconds.
3. Show the auto-reply being marked sent (violet "Auto-sent by AI" section).
4. Show the customer phone — the reply arrived.
5. **Say out loud**: "The app received a webhook event, used the knowledge
   base to construct a response, and sent the reply via the Instagram Graph
   API messaging endpoint."

### Section 4 — Manually reply to a deferred Instagram DM

1. From the same tester customer, send a more complex DM:
   > "Can I book the whole place for my mom's 60th next month?"
2. The DM stays pending (AI defers). Show 3 drafted reply options.
3. Click one. Click **Send**. Show the customer phone receiving it.

### Section 5 — Publish to Instagram (instagram_business_content_publish)

1. Open `/poster`.
2. Type topic: "Weekend buy-1-take-1 crispy pata".
3. Click Generate. Two drafts appear.
4. Upload an image. Show the preview.
5. Make sure "Instagram" is checked. Click Publish.
6. Show the success state.
7. Switch to Instagram on phone — show the post is live.
8. **Say out loud**: "Used the media container + publish endpoints on
   graph.instagram.com to post on behalf of the connected business account."

### Section 6 — Receive and auto-reply to a Facebook Messenger DM (pages_messaging)

Same as Section 3 but on Facebook Page.

### Section 7 — Publish to Facebook Page (pages_manage_posts)

Same as Section 5 but with Facebook checked. Show the post live on the FB Page.

### Section 8 — Disconnect

1. Open `/settings`. Click **Disconnect Instagram**. Show the pill returns to
   "Not connected."
2. Same for Facebook.
3. **Say out loud**: "The owner can revoke access at any time, which clears
   the stored access tokens and stops all webhooks."

---

## Recording tips

- **Two takes minimum.** Even pros mess up the first one. Watch your first
  take, note 3-5 things to improve, do a second.
- **Cursor highlight on.** Most screen recorders have a "highlight cursor"
  option. Turn it on. Reviewers need to follow your clicks.
- **No music in Version B.** App Review reviewers prefer silence or your voice
  only. Music makes them suspicious.
- **Speak slowly.** Faster than you think feels fast on playback. Pause
  between sentences.
- **Don't edit out mistakes in Version B.** Jump cuts look like you're hiding
  something. Just keep talking and recover.
- **Length.** Version B can be 3–5 minutes. Don't pad it. If you do it in 3,
  leave it at 3.
