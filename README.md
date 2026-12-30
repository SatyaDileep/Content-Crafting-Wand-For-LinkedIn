# Content Crafter — Private LinkedIn Writing & Review Studio ✨

**Write locally. See the real fold cut. Share a zero-login review link. Export editorial cards — without a subscription or handing over your LinkedIn password.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![CI](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml/badge.svg)](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](#license) [![Local-First](https://img.shields.io/badge/local--first-default-blue)](#the-privacy-promise) [![No PII](https://img.shields.io/badge/telemetry-no%20PII-lightgrey)](#telemetry--what-we-measure) [![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

> Every serious LinkedIn tool gives away a basic text formatter — then locks AI, analytics, and team draft review behind a $20–$99/mo subscription and your LinkedIn account. Content Crafter is the calm, private studio that keeps your drafts, keys, and review links yours.

---

## See It In Action

![Content Crafter — calm editor beside a fold-accurate LinkedIn feed preview](docs/screenshots/hero.png)

| Image Card studio — Editorial or Window style, export PNG | AI actions in one menu — bring your own key |
|---|---|
| ![Image Card studio with gradient canvas and export actions](docs/screenshots/card.png) | ![AI menu: Format, Improve, Add emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, Pull quote](docs/screenshots/ai-menu.png) |

Drafts, calendar, scheduling — and your posting rhythm from a LinkedIn or Shield CSV export:

![Drafts and calendar panel with posting rhythm import](docs/screenshots/drafts.png)

---

## Why Content Crafter?

1. **Zero-login draft review links** — encode a full draft + card title/style into the URL hash (`#share=…`) and send it to a cofounder, manager, or client. No account, no server storage.
2. **Accurate fold intelligence** — measures rendered text (after stripping Markdown syntax) with real grapheme clusters (`Intl.Segmenter`) for desktop (560px) and mobile (375px), flagging early line-break cuts.
3. **Formatting that respects URLs & accessibility** — `**bold**`, `*italic*`, `~~strike~~`, bullets, and arrows survive LinkedIn paste without mangling `snake_case` or URLs, with a live **screen-reader accessibility check** when styled Unicode gets heavy.
4. **Unlimited BYO-key AI** — plug in your own Gemini, Groq, Anthropic, OpenRouter, or OpenAI-compatible key. Interactive hook & ending pickers, plus a Before/After diff before anything changes.
5. **Local-first archive & rhythm** — import your LinkedIn Shares CSV or a Shield CSV export (with engagement metrics when present) without risky cookie scraping or browser extensions.

---

## How It Compares

| | Free preview sites | $20–$99+/mo suites | **Content Crafter** |
|---|---|---|---|
| Fold preview + Unicode formatting | ✅ (basic) | ✅ | ✅ **grapheme-accurate, URL-safe, accessibility check** |
| Zero-login shareable review link | ❌ | ❌ (team seats required) | ✅ **URL-hash link, zero server** |
| AI writing help | ❌ paywalled / metered | ⚠️ credit-metered | ✅ **BYOK (Gemini / Groq / Anthropic / OpenRouter / custom)** |
| Account required | ⚠️ often | ✅ required | ❌ **none by default** — optional Google sign-in for cloud sync |
| Where drafts live | their server / nowhere | their cloud | **your browser; or your own Supabase (RLS)** |
| CSV history (LinkedIn / Shield) | ❌ | ✅ (paid / extension) | ✅ **free, parsed locally; ranks top performers when metrics exist** |
| Self-hostable | ❌ | ❌ | ✅ **MIT open source** |
| Price | free* | $19.95–$199/mo | **$0 core, forever** |

---

## Feature Tour

### 🔍 Feed Preview & Local Post Score
- Pixel-accurate LinkedIn feed mockup with `…see more / Show less`, desktop (560px) and mobile (375px)
- Live fold status based on rendered plain-text graphemes (Markdown syntax excluded)
- Clickable local **Post Score (`0–100 · Grade`)** covering hook, structure, CTA, hashtags, readability, and **Unicode screen-reader accessibility** — 100% deterministic, zero AI cost

### ✍️ Editor & Snippets
- Markdown in, LinkedIn-native Unicode out (`**bold**`, `*italic*`, `~~strike~~`, `__underline__`, `` `mono` ``, bullets, arrows) while keeping URLs and `snake_case` untouched
- Autosaved locally on every edit (plus editable `Profile` identity persisted in `localStorage`)
- Formatting toolbar, collapsible symbol/emoji tray, `Ctrl+B/I/U/S` shortcuts, selection bubble, and reusable **Snippets**

### 🤖 AI That Respects Your Voice (and Wallet)
**BYO key stored in `localStorage`, sent directly from your browser to your provider.**
- Nine actions: **Format**, **Improve** (6 presets + custom), **Add emojis**, **Professional**, **Hashtags**, **Hook lines**, **Endings**, **De-fluff**, **Pull quote**
- **Interactive pickers** for **Hook lines** and **Endings** — click one choice to replace your opening line or append a closer cleanly
- **Before/After diff** for full rewrites, Undo history, and live **Test connection** in Settings
- Current defaults: Gemini (`gemini-3.8-flash`), Anthropic (`claude-sonnet-5-6`), Groq (`llama-3.3-70b-versatile`), OpenRouter, or any OpenAI-compatible endpoint

### 🎨 Image Card Studio & Document Preview
- **Editorial** (default — calm eyebrow pill, hairline rule, serif headline, author attribution) and **Window** (classic macOS chrome for dev/code posts)
- 20 curated themes, `Free / 1:1 / 4:5` aspect presets, safe-zone overlay, 2× retina PNG export
- **Document Preview** tab: drop PNG/JPG/WebP slides or a PDF (`pdfjs-dist`, max 10 slides, 6 MB/file) to preview LinkedIn carousels locally

### 🗂️ Drafts, Calendar, Reminders & CSV Rhythm
- Local drafts (`crypto.randomUUID()` IDs, smart cap eviction that preserves scheduled posts), search, status filters, month calendar with per-day dots, and browser reminders 5 min before scheduled posts
- Import a **LinkedIn Shares CSV** or a **Shield Analytics CSV** locally: weekday/hour rhythm chart, plus **Top performers to reuse** (when engagement columns exist) or **Long-form posts worth refreshing** (when only post text/dates exist)
- Optional Google sign-in + Supabase cloud sync with composite `(user_id, id)` RLS isolation ([setup guide](docs/SUPABASE_SETUP.md))

---

## The Privacy Promise

| We do | We don't |
|---|---|
| Run 100% in your browser by default | Send draft content to a server unless you opt into Supabase sync |
| Keep AI keys in `localStorage` (browser → provider directly) | Proxy, log, or sync your API keys |
| Respect Do Not Track (`DNT`) on optional event counts | Log IP addresses, User-Agent strings, or PII in `/api/telemetry` |
| Keep the entire codebase MIT-licensed and auditable | Require an account, cookie scraping, or your LinkedIn password |

---

## Quick Start

```bash
git clone https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn.git
cd Content-Crafting-Wand-For-LinkedIn
npm install
npm run dev      # → http://localhost:5173
npm run lint     # oxlint
npm test         # vitest unit tests
npm run build    # tsc -b && vite build
```

### Enable AI (30s)
1. Click the **✨ sparkles** button (top-right) to open Settings
2. Pick **Gemini**, **Groq**, **Anthropic**, **OpenRouter**, or **Custom (OpenAI-compatible)**
3. Paste your key → **Test connection** → Done

### Optional — Google Sign-In & Cloud Draft Sync
See **[docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)**. Set:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key   # never service_role
```

### Optional — LinkedIn OAuth & Telemetry
```env
# Client
VITE_LINKEDIN_CLIENT_ID=your-linkedin-client-id
VITE_TELEMETRY_URL=/api/telemetry
VITE_TELEMETRY_ENABLED=1

# Server (Vercel)
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
LINKEDIN_ALLOWED_ORIGINS=https://your-app.vercel.app
LINKEDIN_API_VERSION=202611
```
Uses OpenID Connect scopes (`openid profile email w_member_social`), CSRF `state` verification, POST-only token exchange, and LinkedIn's versioned `/rest/posts` API.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), Newsreader display + Inter UI |
| Export & PDF | `html-to-image` (2× retina) + `pdfjs-dist` (lazy worker) |
| AI | BYO key: Gemini, Groq, Anthropic, OpenRouter, OpenAI-compatible |
| LinkedIn | OAuth 2.0 (OIDC + CSRF state) + `/rest/posts` + share-intent fallback |
| Sync (optional) | Supabase Postgres + Google Auth + RLS (`primary key (user_id, id)`) |
| Quality & CI | `oxlint` + `vitest` + `tsc -b` + GitHub Actions |

---

## Roadmap

- [x] Fold-accurate preview, Unicode formatter (URL/snake_case safe), local post score + accessibility check
- [x] Zero-login `#share=` review links
- [x] BYO multi-provider AI with interactive Hook/Ending pickers & Before/After diff
- [x] Editorial & Window image card studio + PDF/slide document preview
- [x] Drafts, calendar, reminders, LinkedIn/Shield CSV rhythm & optional Supabase sync
- [ ] **Next:** Markdown post → multi-slide downloadable PDF carousel export
- [ ] **Next:** Local MCP / CLI bridge to draft in Claude/Cursor and open straight in Content Crafter
- [ ] **Next:** Cron auto-publish via official LinkedIn API

See [`docs/MLP_ROADMAP.md`](docs/MLP_ROADMAP.md) and [`docs/RESEARCH_Competitors.md`](docs/RESEARCH_Competitors.md) for context.

---

## Telemetry — What We Measure

Optional, DNT-respected, **no IP / no User-Agent / no content**: only event names (e.g. `copy_preview`, `ai_success`, `export_png_success`, `draft_save`, `schedule_save`) and small sanitized scalar props. Disable completely with `VITE_TELEMETRY_ENABLED=0` or by omitting `VITE_TELEMETRY_URL`.

---

## Built By

**Satya Dileep Kumar Thotakura** — Product Manager @ Pegasystems · Hyderabad

- LinkedIn: [satya-dileep-kumar-thotakura-9b25021b](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/) · Portfolio: [satyadileep.github.io](https://satyadileep.github.io)

## Contributing & License

PRs welcome! Please make sure `npm run lint`, `npm test`, and `npm run build` pass before pushing. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Licensed under [MIT](LICENSE).
