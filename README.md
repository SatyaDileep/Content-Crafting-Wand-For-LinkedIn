# My LinkedIn Wand

**Write LinkedIn posts without guessing where `…see more` cuts.**

A calm, open-source LinkedIn writing studio I built for myself because I didn't want to pay monthly subscriptions just to format text, check the fold, and export clean cards.

Use the hosted version on Vercel or self-host your own copy in a minute — **free with or without AI.**

[![Live Demo](https://img.shields.io/badge/demo-live%20on%20Vercel-0A66C2?style=flat-square)](https://content-crafting-wand-for-linked-in.vercel.app) [![Deploy with Vercel](https://img.shields.io/badge/deploy-Vercel-111827?style=flat-square&logo=vercel)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![CI](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml/badge.svg?style=flat-square)](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

![My LinkedIn Wand landing page — write LinkedIn posts without guessing the fold](docs/screenshots/landing.png)

---

## Why I Built This

I post on LinkedIn as a Product Manager to share what I learn. Every time I sat down to write, I kept running into the same small frustrations:

1. **You write blind.** LinkedIn cuts posts behind `…see more` at different spots on desktop and mobile, and you only see where after publishing.
2. **Markdown disappears on paste.** `**bold**`, `*italic*`, and clean bullets get stripped unless you convert them to Unicode.
3. **Simple tools got locked behind subscriptions.** Almost every formatter asks for an account, a LinkedIn connection, or a monthly plan before you can do the basics.

I'm not pretending to have invented LinkedIn writing tools — plenty of great paid suites exist (and a few open-source ones too; see [`docs/RESEARCH_Competitors.md`](docs/RESEARCH_Competitors.md)). I just wanted one calm, uncluttered place to write for myself, so I built it, put a copy on Vercel, and open-sourced it under MIT.

---

## Inside the Studio

### Preview — Exact Fold & Formatting
Write in Markdown on the left. See the desktop or mobile LinkedIn card on the right — with **bold and italic formatting preserved right above `…see more`**. No noisy readability scores or anxiety-inducing counters in your face.

![Studio preview with bold text preserved above see more](docs/screenshots/hero.png)

### Image Card Studio & Document Preview
Turn a post into a clean **Editorial** thought-leadership card (default) or a classic **Window** card with 20 curated themes, `Auto / 1:1 / 4:5` ratios, optional attribution, and 2× retina PNG export. Switch to **Document** to drop images or a PDF and preview how your carousel looks with its caption.

![Editorial Image Card Studio with gradient canvas and PNG export](docs/screenshots/card.png)

### Optional AI & Honest Sign-In
| AI assist — free hosted AI (with sign-in) or your own key | Save, Drafts & Calendar — synced behind sign-in |
|---|---|
| ![AI assist menu with Format, Improve, Emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, Pull quote](docs/screenshots/ai-menu.png) | ![Calm sign-in dialog explaining what stays free and what sign-in unlocks](docs/screenshots/signin.png) |

---

## What's Free vs. What Sign-In Unlocks

| Feature | No account needed | With Google Sign-In (Supabase) |
|---|---|---|
| Live desktop & mobile fold preview | Yes | Yes |
| URL-safe Markdown → Unicode formatting | Yes | Yes |
| Editorial & Window image card studio (PNG export) | Yes | Yes |
| PDF / image carousel document preview | Yes | Yes |
| Zero-login shareable review links (`#share=…`) | Yes | Yes |
| Reusable snippets & local working-post autosave | Yes | Yes |
| Bring your own AI API key (`localStorage` only) | Yes | Yes |
| **Save drafts, monthly calendar & posting reminders** | Opens sign-in prompt | **Synced across devices** |
| **LinkedIn / Shield CSV rhythm import** | Opens sign-in prompt | **Available in Drafts** |
| **Free hosted AI (when enabled on the server)** | Opens sign-in prompt | **Verified JWT + fair daily quota** |

Everything you need to write and post works in seconds without creating an account. Sign-in only unlocks features that genuinely need a database or a protected server quota.

---

## Feature Highlights

- **Accurate fold preview:** strips Markdown syntax before measuring with `Intl.Segmenter` so emojis and combining marks count accurately, then slices the original Markdown to keep bold/italic intact above `…see more`.
- **URL- and code-safe Unicode:** `**bold**`, `*italic*`, `~~strike~~`, `__underline__`, `` `mono` ``, bullets, and arrows survive paste without mangling `snake_case` identifiers or URLs.
- **Zero-login review links:** encode a draft and card style into the URL hash (`#share=…`) and send it to a colleague or manager for feedback with zero server storage.
- **AI assist with guardrails:** 9 focused actions (`Format`, `Improve`, `Add emojis`, `Professional`, `Hashtags`, `Hook lines`, `Endings`, `De-fluff`, `Pull quote`), interactive pickers for hooks & endings, and a Before/After diff before anything changes.
- **Two AI modes:**
  1. **Free hosted AI** via `/api/ai` (server-side key, never shipped to the browser, Supabase JWT-verified when configured, strict action allowlist, per-user and global daily quotas).
  2. **Bring your own key (BYOK)** for Gemini (`gemini-3.8-flash`), Anthropic (`claude-sonnet-5-6`), Groq (`llama-3.3-70b-versatile`), OpenRouter, or any OpenAI-compatible endpoint — stored only in `localStorage`.
- **Calm Editorial cards:** clean serif title, subtle hairline divider, optional pull quote, `Auto / 1:1 / 4:5` presets, and 2× retina PNG export.
- **Local-first CSV history:** import a LinkedIn Shares CSV or Shield Analytics CSV to view your posting rhythm and reuse candidates (ranks top performers when engagement columns exist, or long-form posts worth refreshing when they don't).

---

## Privacy

- **Working draft stays local:** your current post, profile preview identity, and snippets stay in your browser by default.
- **No exposed API keys:** hosted AI runs strictly server-side in `api/ai.ts`; BYOK keys stay in `localStorage` and go directly from your browser to your provider.
- **Honest data storage:** if you sign in with Google, Supabase stores only your saved drafts (isolated via Row Level Security) and anonymous daily AI usage counts (`user_id`, `day`, `count`). We never log post content, AI prompts, emails, IP addresses, or User-Agent strings.
- **Telemetry:** optional event names only, respects Do Not Track (`DNT`). Disable completely with `VITE_TELEMETRY_ENABLED=0`.

---

## Self-Host in 1 Minute

### Local development
```bash
git clone https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn.git
cd Content-Crafting-Wand-For-LinkedIn
npm install
npm run dev      # http://localhost:5173
```

### Verify before pushing
```bash
npm run lint     # oxlint
npm test         # vitest unit tests (core + AI proxy)
npm run build    # tsc -b && vite build
```

### Deploy on Vercel / Netlify
1. Click **Deploy with Vercel** above (or import the repo in Netlify).
2. **No environment variables are required** for the core writing studio.
3. Optional server-side and Supabase env vars are documented in [`.env.example`](.env.example):

```env
# Optional: Google Sign-In + cloud drafts (client-safe)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key

# Optional: Server-side ONLY — NEVER prefix with VITE_!
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # enables persistent ai_usage quota RPC
GEMINI_API_KEY=your-google-ai-studio-key          # or GROQ_ / ANTHROPIC_ / OPENAI_ / OPENROUTER_
AI_DAILY_LIMIT=20                                 # per signed-in user per UTC day
AI_GLOBAL_DAILY_LIMIT=500                         # hard daily cap across all users
```

Run [`supabase/schema.sql`](supabase/schema.sql) once in your Supabase SQL Editor to create `public.drafts`, `public.ai_usage`, and the atomic `public.consume_ai_quota` function. Full walkthrough: [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

---

## Architecture

```text
src/
  App.tsx                  Studio orchestrator & smart landing routing
  components/
    LandingView.tsx        Calm overview hero + direct entry into Studio
    FeedPreview.tsx        Desktop/mobile LinkedIn card with fold-accurate formatting
    CardStudio.tsx         Editorial & Window PNG card templates
    Carousel.tsx           Client-side PDF/slide document preview (pdfjs-dist)
    AiBar.tsx              Unified AI menu, hook/ending pickers, Before/After diff
    EditorToolbar.tsx      Flat formatting bar + collapsible symbols & snippets
    DraftsPanel.tsx        Saved drafts, monthly calendar, LinkedIn/Shield CSV rhythm
    SignInModal.tsx        Honest sign-in prompt for drafts & hosted AI
    SettingsModal.tsx      Optional BYOK provider & key settings + live test
  lib/
    fold.ts                Intl.Segmenter grapheme fold & Markdown-preserving slicer
    unicode.ts             URL/code-safe Markdown → Unicode & XSS-safe HTML converter
    prompts.ts             Shared AI prompt & model definitions (browser + server)
    gemini.ts              Smart dispatcher (BYOK direct or /api/ai proxy)
    auth.tsx               Supabase session, access token, per-provider key store
    drafts.ts / cloud.ts   UUID draft store, safe eviction & composite-PK sync
    history.ts             LinkedIn Shares & Shield CSV parser + rhythm stats
    serializer.ts          UTF-8 base64url #share= review link encoder/decoder
api/
  ai.ts                    JWT-verified, rate-limited hosted AI proxy
  telemetry.ts             PII-free anonymous event counts
  linkedin/{token,post}.ts Hardened OAuth exchange (OIDC + CSRF) & /rest/posts API
supabase/
  schema.sql               RLS-isolated drafts + ai_usage + consume_ai_quota RPC
tests/
  ai-proxy.test.ts         Unit tests for proxy config, JWT verification & quotas
```

---

## Roadmap

- [x] Calm landing view + direct open studio (no mandatory wall for core tools)
- [x] Fold-accurate preview with bold/italic preserved above `…see more`
- [x] URL-safe Unicode formatting, snippets & zero-login `#share=` review links
- [x] Editorial & Window image card studio + client-side PDF/slide preview
- [x] Sign-in gated Drafts, Calendar, Reminders & LinkedIn/Shield CSV rhythm
- [x] JWT-verified Free Hosted AI proxy + persistent `ai_usage` quota RPC + BYOK
- [ ] **Next:** Markdown post → multi-slide downloadable PDF carousel export
- [ ] **Next:** Local MCP / CLI bridge to draft in Claude or Cursor and open straight in My LinkedIn Wand

---

## Built By

**Satya Dileep Kumar Thotakura** — Product Manager @ Pegasystems, Hyderabad

Built for myself, shared openly so it can help others too.

- LinkedIn: [satya-dileep-kumar-thotakura-9b25021b](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/)
- Portfolio: [satyadileep.github.io](https://satyadileep.github.io)

## Contributing & License

Issues and PRs are welcome! Please run `npm run lint`, `npm test`, and `npm run build` before submitting. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

Licensed under [MIT](LICENSE). Not affiliated with or endorsed by LinkedIn.
