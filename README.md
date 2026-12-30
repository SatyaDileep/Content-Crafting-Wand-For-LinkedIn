# Content Crafter — Wand for LinkedIn ✨

**Write it. See the real feed cut. Format it so it survives paste. Post it — without an account, a subscription, or your LinkedIn password.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](#license) [![100% Client-Side](https://img.shields.io/badge/client--side-100%25-blue)](#the-privacy-promise) [![No Tracking](https://img.shields.io/badge/tracking-zero-lightgrey)](#telemetry--what-we-measure) [![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

> I was tired of paying $39/mo for a text formatter that wanted my LinkedIn password. So I built the tool I actually wanted — and open-sourced it.

---

## See It In Action

![Content Crafter — calm editor beside a fold-accurate LinkedIn feed preview, with post score in the footer](docs/screenshots/hero.png)

| Image Card studio — compose, style, export PNG | AI actions in one menu — bring your own key |
|---|---|
| ![Image Card studio with gradient canvas and export actions](docs/screenshots/card.png) | ![AI menu: Format, Improve, Add emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, Pull quote](docs/screenshots/ai-menu.png) |

Drafts, calendar, scheduling — and your posting rhythm from your LinkedIn CSV export:

![Drafts and calendar panel with posting rhythm import](docs/screenshots/drafts.png)

---

## The Problem — LinkedIn Makes You Fly Blind

1. **The 210-char cliff** — your hook vanishes behind `…see more` if the first 3 lines don't grab. You never know where the cut is until you've posted.
2. **Formatting is stripped** — LinkedIn kills Markdown. `**bold**`, bullets, italics? Gone unless you know the Unicode hack.
3. **No true preview** — not for feed posts, not for document PDFs. You hit Publish and *hope*.
4. **AI is paywalled** — every "LinkedIn AI writer" wants a subscription before you type one word.
5. **Document posts are a gamble** — upload a 10-page PDF and pray the carousel looks right.

**Content Crafter fixes all five. Free, open-source, and your words never leave your browser unless you opt into sync.**

---

## Why Not the Other Tools?

I looked at every option out there. The free preview sites (linkedinpostpreview-style tools) let you format and copy a post — then put AI behind a paywall. The growth suites (Taplio and friends) are powerful, but they're $39–199/mo, want your LinkedIn connected, and your drafts live on *their* servers. Somewhere in every tool I tried, one thing was off: the pricing, the privacy, the clutter, or the generic AI voice.

So here's the deal with this one:

| | Typical free preview sites | $39+/mo growth suites | **Content Crafter** |
|---|---|---|---|
| Preview + fold + unicode formatting | ✅ (basic) | ✅ | ✅ **accurate fold, desktop + mobile** |
| AI writing help | ❌ paywalled / credit-metered | ⚠️ credits (250/mo on entry plans) | ✅ **bring your own key** (Gemini / Groq / Anthropic / OpenRouter / OpenAI-compatible), unlimited, direct-to-provider |
| Account required | ⚠️ often | ✅ required | ❌ **none by default** — optional Google sign-in only to sync drafts |
| Where your drafts live | their server / nowhere | their cloud | **your browser; or your own Supabase if you sign in** |
| Posting rhythm + reuse ideas | ❌ | ✅ | ✅ **free, from your own LinkedIn CSV, parsed locally** |
| Self-hostable | ❌ | ❌ | ✅ **open source (MIT) — fork it, host it, patch it** |
| Price | free* (*AI isn't) | $39–199/mo | **$0 core, forever** |

> **Hosted or self-hosted — your call.** Use the hosted build and sign in with Google to sync drafts across devices, or clone the repo, run it anywhere (Vercel/Netlify/static), and optionally point it at *your own* Supabase project ([setup guide](docs/SUPABASE_SETUP.md), ~10 min). Same code either way. That's the whole pitch: a studio-grade LinkedIn writer that respects you enough to let you own it.

---

## Why I Built This

I'm a Product Manager who posts on LinkedIn to build in public. I tried Taplio, Typefully, Buffer — great products, but I didn't want a subscription for formatting text, and I didn't want to hand over my LinkedIn account.

I needed one private place where I could **write → see the real feed cut → format with Unicode that survives paste → design a card or visualize my PDF → copy and post.** No servers, no tracking, no account.

So I built it for myself. Then I realized everyone needs this. So I shipped it free and open source.

---

## Feature Tour

### 🔍 Feed Preview — See Exactly What Your Network Will See
- Pixel-accurate LinkedIn feed mockup with realistic `…see more / Show less`, desktop (560px) and mobile (375px)
- Live fold status: whether the whole post stays visible, where `…see more` lands, or whether a line break cuts it early
- **Copy** + **Post to LinkedIn** sit beside the preview where your eye already is — one click copies Unicode or opens the LinkedIn share intent

### 💯 Post Score — Free, Local, No AI Call
- Live 0–100 score in the editor footer with a readability grade and concrete tips
- Heuristic and deterministic: hook, structure, CTA, hashtags, readability grade, unicode penalty — computed in your browser, zero API cost

### ✍️ Editor — The Bridge
- Markdown in, LinkedIn-native Unicode out: `**bold** → 𝐛𝐨𝐥𝐝`, `*italic → 𝑖𝑡𝑎𝑙𝑖𝑐*`, `~~strike~~`, bullets and arrows that survive paste
- Formatting toolbar with a collapsible emoji/symbol tray, `Ctrl+B/I/U/S` shortcuts, and a selection bubble for quick formatting or "Make Quote Card"
- **Snippets** — save any selection or line as a reusable chip (sign-offs, CTAs, taglines) and insert it with one click. Stored locally
- `Post | Profile` tabs — your name, headline, avatar and URL update the previews live, nothing uploaded

### 🤖 AI That Respects Your Voice (and Your Wallet)
**BYO key. Stays in `localStorage`. Sent directly to Gemini / Groq / Anthropic / OpenRouter / any OpenAI-compatible endpoint. We never see it.**
- One **✨ AI** button opens the action menu — the provider dot shows your active provider; **Test connection** in Settings verifies your key live with friendly errors
- Nine actions: **Format** (bold/italic emphasis, wording untouched), **Improve** (6 presets + freeform), **Add emojis**, **Professional**, **Hashtags** (5–7 appended, not replaced), **Hook lines**, **Endings** (5 closers appended), **De-fluff**, **Pull quote**
- **Review before you apply** — every AI result opens a Before/After diff; Apply or Discard, with Undo history
- Card AI: **✨ Thought** + **🤖 Title** with a calm global loader
- Each provider keeps its own key and model in this browser — switch providers without re-entering anything

### 🎨 Image Card Studio
- One panel, two tabs — **Compose** (eyebrow, title, pull quote, post body) and **Style** (width, text color, 20 curated gradients, aspect presets, 80px safe zone, attribution toggle)
- Export at 2× retina → `linkedin-post.png` (with Google Fonts fallback), **Copy caption**, or **Post to LinkedIn**
- Send your hook straight to the card with **To card ↗**

### 📄 Document Preview — The Differentiator
- Drop images (PNG/JPG/WebP) or a PDF → `pdfjs-dist` renders swipeable tiles (max 10 slides, 6 MB/file)
- Caption + tiles together exactly as LinkedIn renders a document post — pure visualization, local only

### 🗂️ Drafts, Calendar & Reminders
- Save drafts (or `Ctrl+S`), search and filter by Draft / Scheduled / Posted; rename, duplicate, mark posted, reopen
- Month calendar with per-day dots, schedule picker with quick presets, and browser reminders 5 minutes before a scheduled post (while a tab is open)

### 📊 Posting Rhythm — Your LinkedIn History, Locally
- Import your LinkedIn **Posts CSV** (Settings → Data Privacy → Get a copy of your data) — tolerant parser handles quoted fields and header aliases
- See your most active weekday and time, weekday bar chart, and **reuse candidates** — one click loads a past winner back into the editor
- Parsed and stored only in your browser; never uploaded

### 🔗 Shareable Draft Links + Cloud Sync (Optional)
- Copy a share link that encodes the whole draft in the URL hash (`#share=…`) — no server involved
- Publishing toast offers the share link at the moment you copy your post
- **Sign in with Google** (your own Supabase project) to sync drafts across devices: first sign-in merges local + cloud drafts newest-wins, migrates local drafts to your account, then syncs debounced. Powered by Postgres RLS — rows are only ever visible to their owner. No env vars? The app stays 100% local

---

## The Privacy Promise

| We do | We don't |
|---|---|
| Run 100% in browser by default | Send content to a server — **unless you sign in**, in which case drafts sync to *your own* Supabase (RLS-isolated per user) |
| Store AI keys in `localStorage` only (never synced) | Send AI keys anywhere — they go browser → provider directly |
| Call *your* provider directly | Track PII or sell data |
| Optional anonymized telemetry (event only) | Require an account to use |
| Open source — audit it | |

> Keys never leave this browser. Content never leaves this browser unless you explicitly sign in to sync drafts to your own Supabase project (telemetry is event counts only, DNT respected).

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), calm light/dark themes |
| Fonts | Newsreader everywhere in the app; Inter only inside LinkedIn previews |
| PNG Export | `html-to-image` (2× retina, `skipFonts` fallback) |
| PDF Preview | `pdfjs-dist` (lazy worker) |
| AI | Gemini, Groq, Anthropic, OpenRouter, or any OpenAI-compatible endpoint — BYO key |
| LinkedIn | OAuth 2.0 (`VITE_LINKEDIN_CLIENT_ID`) + share intent fallback, `/api/linkedin/*` (Vercel) |
| Telemetry | `src/lib/telemetry.ts` → `POST /api/telemetry` (sendBeacon), Vercel/Netlify logs |
| Sync (optional) | Supabase Postgres + Google Auth + RLS — local-first merge, see `docs/SUPABASE_SETUP.md` |
| Quality | `oxlint` + `tsc -b` |

---

## Quick Start

```bash
git clone https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn.git
cd Content-Crafting-Wand-For-LinkedIn
npm install
npm run dev      # → http://localhost:5173
npm run build    # → dist/
npm run preview  # preview build
npm run lint     # oxlint
```

### Enable AI (30s)
1. App → **✨ sparkles button** (top-right) opens Settings
2. Pick a provider: **Gemini** · **Groq** · **Anthropic** · **OpenRouter** · **Custom (OpenAI-compatible)**
3. Paste key → **Test connection** → Done. The sparkles button turns green when a provider is active

### Optional — Google sign-in + cloud draft sync (10 min, your own Supabase)
Sign in with Google and your drafts sync across devices. No Supabase env? The app stays 100% local — same code, your choice.

→ **[Full step-by-step: docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)** (create project → run `supabase/schema.sql` → Google OAuth client → env vars → verify)

```env
# .env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key   # never the service_role key!
```

### Optional — LinkedIn + Telemetry
```env
# .env
VITE_LINKEDIN_CLIENT_ID=your-linkedin-client-id
VITE_TELEMETRY_URL=/api/telemetry
VITE_TELEMETRY_ENABLED=1
# Server (Vercel dashboard):
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
RESEND_API_KEY=... # for MLP-2a email reminders
```

---

## Deploy — Free Forever

**Vercel (recommended):** Push to GitHub → vercel.com → Add Project → import repo → Build `npm run build`, Output `dist` (`vercel.json` handles SPA + `/api/*`) → Deploy. Set env vars in dashboard.

**Netlify:** Fork → Add site → Import → `npm run build` → `dist` → Deploy (`netlify.toml` preconfigured).

Also: Cloudflare Pages, GitHub Pages (static only, `/api` needs Vercel/Netlify).

---

## Roadmap — MLP

| Phase | Scope | Store | Status |
|-------|-------|-------|--------|
| **MLP-1 ✅** | Studio + preview + Unicode + 20 themes + BYO AI + LinkedIn intent + telemetry | localStorage | Shipped |
| **MLP-2a ✅** | Drafts + Calendar + scheduled reminders (browser notification; email deferred) | localStorage | Shipped — [PRD](docs/PRD_MLP-2a_Drafts-Calendar.md) |
| **MLP-2b 🚧** | Google Sign-In + Supabase draft sync (shipped); cron auto-publish pending | Supabase (RLS) | Sync shipped — [PRD](docs/PRD_MLP-2b_Sync-Cron.md) · [Setup](docs/SUPABASE_SETUP.md) |
| **P0 ✅** | Snippets, AI Endings, local Post Score, LinkedIn CSV posting rhythm + reuse candidates, share links | localStorage | Shipped |
| **MLP-3 🚧** | 3-month history CSV import + frequency viz + projection (import + rhythm shipped) | localStorage | Partial — [PRD](docs/PRD_MLP-3_Visualization.md) |

Full architecture + timeline → [docs/MLP_ROADMAP.md](docs/MLP_ROADMAP.md)

---

## Telemetry — What We Measure

Anonymized, DNT-respected: `copy_preview, copy_caption, emoji_click, ai_click, ai_success, ai_error, export_png_success, linkedin_share_click, linkedin_share_intent`, plus draft/schedule events. See `src/lib/telemetry.ts`. Disable with `VITE_TELEMETRY_ENABLED=0`. Server logs at `/api/telemetry` (Vercel logs → metrics).

---

## An Initiative By

**Satya Dileep Kumar Thotakura** — Product Manager @ Pegasystems · Hyderabad — obsessed with great products, great taste.

Private by design — your content never leaves your browser · MIT Open Source

- LinkedIn: [satya-dileep-kumar-thotakura-9b25021b](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/) · Portfolio: [satyadileep.github.io](https://satyadileep.github.io)

---

## Contributing

PRs welcome. Keep it surgical and private-by-default.

```bash
npm run lint
npm run build   # must pass before push
```

Don't commit `.env` or keys. See [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md).

---

## License

[MIT](LICENSE) — use it, ship it, brag about it.

*Built in public by [Satya Dileep](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/) — #ContentCrafter #BuildInPublic*
