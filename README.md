# My LinkedIn Wand

**Write LinkedIn posts without guessing where `…see more` cuts.**

I built My LinkedIn Wand because I wanted one calm, uncluttered place to write my LinkedIn posts, check how they look on desktop and mobile, and turn ideas into clean image cards — without paying for another monthly subscription.

Use the hosted app for free, or run your own copy in a minute. **Works with or without AI.**

[![Live App](https://img.shields.io/badge/try%20it-live%20app-0A66C2?style=flat-square)](https://content-crafting-wand-for-linked-in.vercel.app) [![Deploy with Vercel](https://img.shields.io/badge/deploy-Vercel-111827?style=flat-square&logo=vercel)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn) [![CI](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml/badge.svg?style=flat-square)](https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

![My LinkedIn Wand landing page — write LinkedIn posts without guessing the fold](docs/screenshots/landing.png)

---

## Why I Built This

I post on LinkedIn as a Product Manager to share what I learn. Every time I sat down to write, the same small frustrations got in the way:

1. **You write blind.** LinkedIn cuts posts behind `…see more` at different spots on desktop and mobile — and you usually notice only after hitting publish.
2. **Formatting disappears on paste.** Bold text, italics, and clean bullets get stripped unless you convert them first.
3. **Simple tools got locked behind subscriptions.** Almost every formatter asks for an account, a LinkedIn login, or a monthly plan before you can do the basics.

Plenty of great paid suites exist, and I'm not trying to replace all of them. I just wanted a quiet, honest workspace for myself — so I built it, put it online, and shared the code publicly so anyone else can use it too.

---

## What It Does

### 1. See the exact fold before you publish
Write on the left, see your LinkedIn post on the right — on both desktop and mobile. Bold and italic text stay intact right above `…see more`. No noisy scores or distracting counters competing for your attention.

![Studio preview showing the exact desktop fold with bold text preserved above see more](docs/screenshots/hero.png)

### 2. Turn posts into clean image cards & carousel previews
Switch to **Image Card** to turn any post into a minimal **Editorial** card or a classic **Window** card, pick a theme and aspect ratio, and export a sharp PNG. Switch to **Document** to drop in slides or a PDF and preview how your carousel reads with its caption.

![Editorial Image Card Studio with clean typography, theme gradient, and PNG export](docs/screenshots/card.png)

### 3. Optional AI help — and an honest sign-in
| AI assist (only when you want it) | Sign in only for saved drafts & sync |
|---|---|
| ![AI assist dropdown with Format, Improve, Add emojis, Professional, Hashtags, Hook lines, Endings, De-fluff, and Pull quote](docs/screenshots/ai-menu.png) | ![Calm sign-in prompt explaining what stays free and what sign-in unlocks](docs/screenshots/signin.png) |

AI stays tucked inside a single menu with 9 practical helpers (`Format`, `Improve`, `Add emojis`, `Professional`, `Hashtags`, `Hook lines`, `Endings`, `De-fluff`, `Pull quote`). Nothing overwrites your draft until you approve the before/after preview.

---

## What's Free vs. What Needs Sign-In

Everything you need to write, format, preview, and share works **without creating an account**.

| Feature | Without signing in | With Google Sign-In |
|---|---|---|
| Desktop & mobile fold preview | Included | Included |
| Bold, italic, bullets & clean formatting | Included | Included |
| Image Card Studio (PNG export) | Included | Included |
| PDF & slide carousel preview | Included | Included |
| Shareable review links for feedback | Included | Included |
| Reusable snippets & local autosave | Included | Included |
| Bring your own AI key | Included | Included |
| Save drafts, monthly calendar & reminders | Sign-in prompt | **Synced across devices** |
| LinkedIn / Shield CSV history import | Sign-in prompt | **Included in Drafts** |
| Free hosted AI (with fair daily limits) | Sign-in prompt | **Included** |

---

## Privacy, in Plain English

- **Your draft stays in your browser** while you write — no account required.
- **Review links don't use a database.** When you share a draft link for feedback, the text travels inside the link itself.
- **If you bring your own AI key**, it stays in your browser and talks directly to your chosen provider.
- **If you sign in with Google**, only your saved drafts and a simple daily AI usage count are stored so syncing and fair limits work. Post text and AI prompts are never logged.

---

## What's Next

- [x] Calm landing page + open writing studio (no login wall for core tools)
- [x] Desktop & mobile fold preview with bold/italic preserved
- [x] Safe formatting, reusable snippets & shareable review links
- [x] Editorial & Window image cards + PDF/slide carousel preview
- [x] Sign-in gated Drafts, Calendar, reminders & CSV posting rhythm
- [x] Protected free hosted AI (with daily limits) + bring-your-own-key support
- [ ] Export a Markdown post straight into a multi-slide PDF carousel
- [ ] Draft in your favorite AI editor and open straight in My LinkedIn Wand

---

## Built By

**Satya Dileep Kumar Thotakura** — Product Manager @ Pegasystems, Hyderabad

Built for myself, shared openly so it can help others too.

- LinkedIn: [satya-dileep-kumar-thotakura-9b25021b](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/)
- Portfolio: [satyadileep.github.io](https://satyadileep.github.io)

Feedback, ideas, and pull requests are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

Licensed under [MIT](LICENSE). Not affiliated with or endorsed by LinkedIn.

---

<details>
<summary><strong>For Developers &amp; Self-Hosting</strong> (click to expand)</summary>

### Local development
```bash
git clone https://github.com/SatyaDileep/Content-Crafting-Wand-For-LinkedIn.git
cd Content-Crafting-Wand-For-LinkedIn
npm install
npm run dev      # http://localhost:5173
```

### Verify before submitting a PR
```bash
npm run lint     # oxlint
npm test         # vitest unit tests (core + AI proxy)
npm run build    # tsc -b && vite build
```

### Optional environment variables (Vercel / Netlify)
The core studio works with **zero environment variables**. To enable Google sign-in, cloud draft sync, or hosted AI, copy [`.env.example`](.env.example):

```env
# Client-safe (Google Sign-In + cloud drafts)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key

# Server-side ONLY — never prefix with VITE_
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GEMINI_API_KEY=your-google-ai-studio-key   # or GROQ_ / ANTHROPIC_ / OPENAI_ / OPENROUTER_
AI_DAILY_LIMIT=20
AI_GLOBAL_DAILY_LIMIT=500
```

Run [`supabase/schema.sql`](supabase/schema.sql) once in the Supabase SQL Editor. Full guide: [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

### Project layout
```text
src/
  App.tsx                  Studio shell & landing routing
  components/              LandingView, FeedPreview, CardStudio, Carousel, AiBar,
                           EditorToolbar, DraftsPanel, SignInModal, SettingsModal
  lib/                     fold, unicode, prompts, gemini, auth, drafts, cloud,
                           history, serializer, constants, ui
api/
  ai.ts                    JWT-verified, rate-limited hosted AI proxy
  telemetry.ts             Anonymous event counter (DNT-aware, no PII)
  linkedin/{token,post}.ts LinkedIn OAuth exchange & /rest/posts publisher
supabase/
  schema.sql               RLS-isolated drafts + ai_usage quota RPC
tests/
  ai-proxy.test.ts         Unit tests for proxy config, auth & daily quotas
```

</details>
