# Content Crafter — Wand for LinkedIn ✨

**A simple, open-source LinkedIn writing studio I built because I didn't want to pay monthly subscriptions just to format a post and see where `…see more` cuts.**

Use my free hosted copy on Vercel, or deploy your own in one click — **with or without AI.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![CI](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml/badge.svg)](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](#license) [![Local-First](https://img.shields.io/badge/local--first-default-blue)](#privacy) [![No PII](https://img.shields.io/badge/telemetry-no%20PII-lightgrey)](#telemetry)

---

## Why I Built This

I post on LinkedIn to share what I learn as a Product Manager. Every time I tried to write a decent post, I hit the same small frustrations:

1. **You can't see the fold** until after you publish (`…see more` cuts your hook differently on desktop and mobile).
2. **LinkedIn strips Markdown**, so `**bold**` and clean bullets disappear unless you use Unicode styling.
3. **Every preview/formatting tool wants a subscription** or asks you to connect your LinkedIn account before you can do the basics.

I'm not claiming to have invented LinkedIn writing tools — plenty of great paid suites exist (and a few open-source ones too; see [`docs/RESEARCH_Competitors.md`](docs/RESEARCH_Competitors.md)). I just wanted a calm, free place to write for myself, so I built one, keep a public copy hosted on Vercel, and open-sourced it under MIT so anyone can use or self-host it.

---

## See It In Action

![Content Crafter — editor beside a fold-accurate LinkedIn feed preview](docs/screenshots/hero.png)

| Image Card studio — Editorial or Window style, export PNG | AI actions menu — free hosted AI or your own key |
|---|---|
| ![Image Card studio with gradient canvas and export actions](docs/screenshots/card.png) | ![AI menu: Format, Improve, Add emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, Pull quote](docs/screenshots/ai-menu.png) |

Drafts, calendar, scheduling — and posting rhythm from a LinkedIn or Shield CSV export:

![Drafts and calendar panel with posting rhythm import](docs/screenshots/drafts.png)

---

## Works Great With *and* Without AI

### Everything included free, with zero setup or keys
- **Fold-accurate LinkedIn preview** — desktop (560px) and mobile (375px), strips Markdown before measuring and uses `Intl.Segmenter` so emojis & combining marks count accurately — and keeps bold/italic formatting intact right above `…see more`
- **URL-safe Unicode formatting** — `**bold**`, `*italic*`, `~~strike~~`, `__underline__`, `` `mono` ``, bullets, and arrows survive paste without mangling `snake_case` or URLs
- **Zero-login review links** — encode a full draft + card settings into a URL hash (`#share=…`) to share with a friend, manager, or cofounder with no account or backend
- **Image Card Studio** — **Editorial** (default) or **Window** style, 20 themes, `Free / 1:1 / 4:5` presets, 2× retina PNG export
- **Document Preview** — drop PNG/JPG/WebP slides or a PDF (`pdfjs-dist`) to preview how your carousel looks with its caption
- **Drafts, Calendar & Reminders** — gated cleanly behind sign-in so saved drafts always sync across devices (while your *current* working post autosaves in this browser)
- **LinkedIn & Shield CSV rhythm** — import your CSV locally to see posting patterns; ranks true **Top performers** when engagement metrics are present, or **Long-form posts worth refreshing** when only text/dates exist
- **Snippets** — save reusable CTAs, sign-offs, and taglines locally

### Two easy ways to use AI (optional)
1. **Free hosted AI (no key needed when enabled on the deployment):** I can ship one server-side API key via `/api/ai` (never exposed to the browser) with a strict action allowlist, input size limit, per-visitor daily quota, and a global daily safety cap. Just click **✨ AI assist** and go.
2. **Bring your own key (BYOK):** Optional for power users or self-hosters who want unlimited, direct browser → provider calls (`Gemini`, `Groq`, `Anthropic`, `OpenRouter`, or any OpenAI-compatible endpoint). Your key stays in `localStorage` only.

---

## Self-Host in 1 Minute

### 1. Run locally
```bash
git clone https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn.git
cd Content-Crafting-Wand-For-LinkedIn
npm install
npm run dev      # → http://localhost:5173
npm run lint     # oxlint
npm test         # vitest unit tests
npm run build    # tsc -b && vite build
```

### 2. Deploy your own copy (Vercel / Netlify / any static host)
Click **Deploy with Vercel** above or import the repo. **No env vars are required** for the core studio.

### 3. Optional environment variables (see [`.env.example`](.env.example))
- **Hosted AI proxy (server-side only — never prefix with `VITE_`):**
  ```env
  GEMINI_API_KEY=your-key        # or GROQ_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY / OPENROUTER_API_KEY
  AI_DAILY_LIMIT=20              # per visitor per UTC day
  AI_GLOBAL_DAILY_LIMIT=500      # hard daily safety cap across everyone
  ```
- **Google sign-in + cloud draft sync (optional, your own Supabase):** see [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).
- **Direct LinkedIn OAuth posting (optional; share intent always works):** uses OpenID Connect scopes (`openid profile email w_member_social`), CSRF `state`, POST-only token exchange, and `/rest/posts`.

---

## Privacy

- **Local-first by default:** drafts, editor autosave, profile settings, snippets, and CSV imports stay in your browser unless you opt into your own Supabase project.
- **No exposed keys:** hosted AI runs through `/api/ai` on the server; BYOK keys stay in `localStorage` and go directly from your browser to the provider.
- **No PII in telemetry:** `/api/telemetry` and `/api/ai` log only anonymous event names / counts (no IP addresses, no User-Agent strings, no post content, no prompts). Do Not Track (`DNT`) is respected. Disable telemetry anytime with `VITE_TELEMETRY_ENABLED=0`.

---

## Architecture

- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`Newsreader` display serif + `Inter` UI sans)
- **Focused modules:**
  - `src/components/FeedPreview.tsx` — calm, fold-accurate preview with formatted text above `…see more`
  - `src/components/CardStudio.tsx` — Editorial & Window card templates
  - `src/components/Carousel.tsx` — client-side PDF/slide document preview
  - `src/components/AiBar.tsx` — unified AI menu, hook/ending pickers, Before/After diff
  - `src/components/DraftsPanel.tsx` — drafts, calendar, and LinkedIn/Shield CSV rhythm (behind sign-in)
  - `src/components/SignInModal.tsx` — calm sign-in prompt for cross-device drafts & calendar
  - `src/lib/prompts.ts` — shared prompt & model definitions used by both browser and `/api/ai`
- **Serverless API (`api/`):**
  - `api/ai.ts` — rate-limited hosted AI proxy (hashed-IP daily bucket, action allowlist, global cap)
  - `api/telemetry.ts` — PII-free anonymous event counts
  - `api/linkedin/{token,post}.ts` — hardened OAuth exchange & `/rest/posts` publishing
- **Quality:** `oxlint` + `vitest` + `tsc -b` via GitHub Actions

---

## Roadmap

- [x] Calm core studio: fold preview (formatted above `…see more`), URL-safe Unicode, snippets
- [x] Zero-login `#share=` review links & autosaved working post/profile
- [x] Editorial & Window image card studio + PDF/slide document preview
- [x] Hosted server-side AI proxy (rate-limited) + optional BYOK + interactive Hook/Ending pickers
- [x] Sign-in gated drafts, calendar, reminders, LinkedIn/Shield CSV rhythm, optional Supabase sync
- [ ] **Next:** Markdown post → multi-slide downloadable PDF carousel export
- [ ] **Next:** Persistent global counter (optional Upstash/Supabase) to track total posts crafted & scale hosted AI safely
- [ ] **Later (after traction):** Optional post feedback/scoring mode & local MCP/CLI bridge

---

## Built By

**Satya Dileep Kumar Thotakura** — Product Manager @ Pegasystems · Hyderabad

Built for myself, shared openly so it can help others too.

- LinkedIn: [satya-dileep-kumar-thotakura-9b25021b](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/) · Portfolio: [satyadileep.github.io](https://satyadileep.github.io)

## Contributing & License

Issues and PRs are welcome! Please run `npm run lint`, `npm test`, and `npm run build` before submitting. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Licensed under [MIT](LICENSE).
