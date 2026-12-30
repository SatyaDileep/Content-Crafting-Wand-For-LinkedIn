# Content Crafter — Wand for LinkedIn ✨

**Stop guessing what your LinkedIn post will look like. See it, polish it, ship it — 100% private, 100% free.**

> I was tired of paying $39/mo for a text formatter that wanted my LinkedIn password. So I built the tool I actually wanted — and open-sourced it.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](#license) [![100% Client-Side](https://img.shields.io/badge/client--side-100%25-blue)](#the-privacy-promise) [![No Tracking](https://img.shields.io/badge/tracking-zero-lightgrey)](#telemetry-privacy-friendly) [![LinkedIn Ready](https://img.shields.io/badge/LinkedIn-Share%20%7C%20Post-blue)](#-linkedin-share--telemetry)

---

## See It In Action

![Content Crafter — calm editor beside a fold-accurate LinkedIn feed preview, with post score in the footer](docs/screenshots/hero.png)

| Image Card studio — compose, style, export PNG | AI actions in one menu — bring your own key |
|---|---|
| ![Image Card studio with gradient canvas and export actions](docs/screenshots/card.png) | ![AI menu: Format, Improve, Emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, Pull quote](docs/screenshots/ai-menu.png) |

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
| AI writing help | ❌ paywalled / credit-metered | ⚠️ credits (250/mo on entry plans) | ✅ **bring your own key** (Gemini/Groq/OpenAI/Anthropic/OpenRouter), unlimited, direct-to-provider |
| Account required | ⚠️ often | ✅ required | ❌ **none by default** — optional Google sign-in only to sync drafts |
| Where your drafts live | their server / nowhere | their cloud | **your browser; or your own Supabase if you sign in** |
| Self-hostable | ❌ | ❌ | ✅ **open source (MIT) — fork it, host it, patch it** |
| Price | free* (*AI isn't) | $39–199/mo | **$0 core, forever** |

> **Hosted or self-hosted — your call.** Use the hosted build and sign in with Google to sync drafts across devices, or clone the repo, run it anywhere (Vercel/Netlify/static), and optionally point it at *your own* Supabase project ([setup guide](docs/SUPABASE_SETUP.md), ~10 min). Same code either way. That's the whole pitch: a studio-grade LinkedIn writer that respects you enough to let you own it.

---

## Why I Built This

I'm a Product Manager who posts on LinkedIn to build in public. I tried Taplio, Typefully, Buffer — great products, but I didn't want a subscription for formatting text, and I didn't want to hand over my LinkedIn account.

I needed one private place where I could **write → see the real feed cut → format with Unicode that survives paste → design a card or visualize my PDF → copy and post.** No servers, no tracking, no account.

So I built it for myself. Then I realized everyone needs this. So I shipped it free and open source.

---

## What It Does — Three Studios, One Flow

### 🔍 Feed Preview — See Exactly What Your Network Will See
- Pixel-accurate LinkedIn feed mockup (560px) with realistic `…see more / Show less` at ~210 chars
- **Copy for LinkedIn** + **↗ Post to LinkedIn** sit beside preview where your eye already is — one click copies Unicode or opens LinkedIn share intent
- Calm, icon-first header — Save (Ctrl+S), Drafts, Share link, AI key, theme. No clutter, no forced account

### 🎨 Image Card Studio — One Container, Not Three
- Single glassmorphic panel with `✎ Compose | 🎨 Style` tabs
  - **Compose:** eyebrow + big title + pull quote + post body (AiBar + toolbar live here)
  - **Style:** width slider (300–700px), text color, **20 curated gradients** — 3 corporate (navy/slate/white) + 17 creator themes, dotted export canvas
- **Export:** `html-to-image` at 2× retina → `linkedin-post.png` (Google Fonts fallback), `Copy caption` + `Post to LinkedIn` inside panel

### 📄 Document Visualizer — The Differentiator
- Drop images (PNG/JPG/WebP) or PDF → `pdfjs-dist` renders swipeable tiles (max 10 slides, 6MB/file)
- Caption + tiles together as LinkedIn renders a document post — pure visualization, no competing export

### 🤖 AI That Respects Your Voice (and Your Wallet)
**BYO key. Stays in `localStorage`. Sent directly to Gemini / Groq / OpenAI / Anthropic / OpenRouter. We never see it.**
- One **✨ AI** button opens the action menu — sparkles key indicator shows your active provider; **Test connection** in Settings verifies your key live with friendly errors
- Eight actions: `Format` (bold/italic emphasis, wording untouched), `Improve` (6 presets + freeform → custom prompt), `Add Emojis` (6–10, never in hashtags, never truncates), `Professional`, `Hashtags` (5–7 tags appended, not replaced), `Hook lines`, `De-fluff`, `Pull quote`
- **Review before you apply** — every AI result opens a Before/After diff; Apply or Discard, with Undo history. Prompt hygiene + `normalizePost` post-processing so AI never bloats preview
- Card AI: `✨ Thought` + `🤖 Title` with glass global loader (`Gemini is working — editing is paused` + shimmer)

### ✍️ Editor — The Bridge
- `**bold** → 𝐛𝐨𝐥𝐝`, `*italic → 𝑖𝑡𝑎𝑙𝑖𝑐*`, `~~strike~~`, bullets → Unicode that survives paste
- Toolbar: `𝐁 Bold | 𝐼 Italic | S̶ Strike | • Bullet | → Arrow | # Tag | 😊 👉 ✨` → telemetry tracks every emoji click
- Tabs: `✎ Post | 👤 Profile` inside editor — profile updates feed preview live, nothing uploaded

### 🔗 LinkedIn Share + Telemetry
- **Share:** `shareOnLinkedIn(unicode)` opens `linkedin.com/feed/?shareActive=true&text=...` — if `VITE_LINKEDIN_CLIENT_ID` set, header shows `Connect LinkedIn` → OAuth → `POST /api/linkedin/post` for true publish; otherwise intent fallback
- **Telemetry (privacy-friendly):** `src/lib/telemetry.ts` tracks `copy_preview, copy_caption, emoji_click, ai_click/success/error, export_png, linkedin_share` via `sendBeacon` to `VITE_TELEMETRY_URL=/api/telemetry`. Respects DNT, no PII, `VITE_TELEMETRY_ENABLED=0` disables. Logs to Vercel/Netlify functions for `DAU, posted, AI refine` metrics

---

## The Privacy Promise

| We do | We don't |
|---|---|
| Run 100% in browser by default | Send content to a server — **unless you sign in**, in which case drafts sync to *your own* Supabase (RLS-isolated per user) |
| Store AI keys in `localStorage` only (never synced) | Send AI keys anywhere — they go browser → provider directly |
| Call *your* provider directly | Track PII or sell data |
| Optional anonymized telemetry (event only) | Require an account to use |
| Open source — audit it |  |

> Keys never leave this browser. Content never leaves this browser unless you explicitly sign in to sync drafts to your own Supabase project (telemetry is event counts only, DNT respected).

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) + glassmorphism, subtle corporate blobs |
| Fonts | Newsreader (display serif) + Inter (UI) |
| PNG Export | `html-to-image` (2× retina, `skipFonts` fallback) |
| PDF Preview | `pdfjs-dist` (worker lazy) |
| AI | Gemini 3.6 Flash/Pro, Groq (Llama 3.3/3.1), any OpenAI-compatible base URL |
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
2. Pick provider: **Gemini** · **Groq** · **OpenAI / Anthropic / OpenRouter** (each keeps its own key + model in your browser)
3. Paste key → **Test connection** → Done. The sparkles button turns green when your provider is active

### Optional — Google sign-in + cloud draft sync (10 min, your own Supabase)
Sign in with Google and your drafts sync across devices (first sign-in migrates your local drafts into your account, merged by newest-wins). No Supabase env? The app stays 100% local — same code, your choice.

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
| **MLP-3** | 3-month history CSV import + frequency viz + projection | Supabase | Later — [PRD](docs/PRD_MLP-3_Visualization.md) |

Full architecture + timeline → [docs/MLP_ROADMAP.md](docs/MLP_ROADMAP.md)

---

## Telemetry — What We Measure

Anonymized, DNT-respected: `copy_preview, copy_caption, emoji_click, ai_click, ai_success, ai_error, export_png_success, linkedin_share_click, linkedin_share_intent`. See `src/lib/telemetry.ts`. Disable with `VITE_TELEMETRY_ENABLED=0`. Server logs at `/api/telemetry` (Vercel logs → metrics).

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
