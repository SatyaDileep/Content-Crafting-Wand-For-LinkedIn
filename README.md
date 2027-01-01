# My LinkedIn Wand

**Format and preview LinkedIn posts — open, intuitive, and free.**

A calm, uncluttered workspace to write LinkedIn posts, see how they look on desktop and mobile, and design clean image posts when you want them — with no login wall or subscription.

[![Live App](https://img.shields.io/badge/try%20it-live%20app-0A66C2?style=flat-square)](https://my-linkedin-wand.vercel.app) [![Deploy with Vercel](https://img.shields.io/badge/deploy-Vercel-111827?style=flat-square&logo=vercel)](https://vercel.com/new/clone?repository-url=https://github.com/SatyaDileep/my-linkedin-wand) [![CI](https://github.com/SatyaDileep/my-linkedin-wand/actions/workflows/ci.yml/badge.svg?style=flat-square)](https://github.com/SatyaDileep/my-linkedin-wand/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

![My LinkedIn Wand — format and preview LinkedIn posts without the clutter](docs/screenshots/landing.png)

---

## Why I Built This

Creating LinkedIn posts is a pain unless you can format quickly and see how your post will actually look. LinkedIn's editor gives you none of that — and while other platforms exist, most force you to sign in or lock basics behind subscriptions.

I wanted something open, intuitive, and built with my own taste. A quiet place to write, visualize, and move on. So I built **My LinkedIn Wand** and put it online for anyone to use.

---

## What It Does

### 1. Write & visualize side by side
Write on the left and see how your post looks on desktop or mobile on the right. Formatting like **bold**, *italic*, and bullets survives paste — with no noisy scores or distracting widgets competing for your attention.

![Studio preview with live formatting and desktop/mobile feed preview](docs/screenshots/hero.png)

### 2. Clean image posts & carousel previews
If you'd rather skip a text-only post altogether, **Image Card** lets you design a crisp **Editorial** or **Window** image to attach straight to LinkedIn. **Document** lets you drop in slides or a PDF to preview how your carousel reads alongside its caption.

![Editorial Image Card Studio with clean typography, theme gradient, and PNG export](docs/screenshots/card.png)

### 3. Quiet optional AI & simple sign-in
| Optional AI (stays off until you want it) | Sign in only for saved drafts & sync |
|---|---|
| ![AI assist dropdown tucked cleanly inside the editor](docs/screenshots/ai-menu.png) | ![Calm sign-in prompt explaining what stays free and what sign-in unlocks](docs/screenshots/signin.png) |

AI stays tucked away unless you add a key (or sign in when hosted AI is enabled). When turned on, nothing overwrites your draft until you approve the before-and-after preview.

---

## What's Free vs. What Needs Sign-In

Everything you need to format, preview, and share works **without creating an account**.

| Feature | Without signing in | With Google Sign-In |
|---|---|---|
| Desktop & mobile preview | Included | Included |
| Bold, italic, bullets & clean formatting | Included | Included |
| Image Card Studio (PNG export) | Included | Included |
| PDF & slide carousel preview | Included | Included |
| Shareable feedback links | Included | Included |
| Reusable snippets & local autosave | Included | Included |
| Bring your own AI key | Included | Included |
| Save drafts & target posting dates (calendar view) | Sign-in prompt | **Synced across devices** |
| Free hosted AI (with fair daily limits) | Sign-in prompt | **Included** |

---

## Privacy, in Plain English

- **Your draft stays in your browser** while you write — no account required.
- **Shareable links don't use a database.** When you send a draft link for feedback, the text travels inside the link itself.
- **If you add your own AI key**, it stays saved only in your browser.
- **If you sign in with Google**, only your saved drafts and a simple daily AI usage count are stored so syncing and fair limits work. Post text and AI prompts are never logged.

---

## What's Next

- [x] Calm landing page + open studio (no login wall for core tools)
- [x] Desktop & mobile preview with clean formatting that survives paste
- [x] Clear button with 1-tap Undo and mobile `Write | Preview` toggle
- [x] Separate Image Card studio + PDF/slide carousel preview
- [x] Quiet optional AI (hidden until configured) + bring-your-own-key support
- [x] Sign-in gated Drafts, Calendar, reminders & CSV posting rhythm
- [ ] Export a Markdown post straight into a multi-slide PDF carousel
- [ ] Draft in your favorite AI editor and open straight in My LinkedIn Wand

---

*Built by [Satya Dileep](https://www.linkedin.com/in/satya-dileep-kumar-thotakura-9b25021b/) · [Portfolio](https://satyadileep.github.io) · Feedback & PRs welcome ([Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md)).*

*Licensed under [MIT](LICENSE). Not affiliated with or endorsed by LinkedIn.*

---

<details>
<summary><strong>For Developers &amp; Self-Hosting</strong> (click to expand)</summary>

### Local development
```bash
git clone https://github.com/SatyaDileep/my-linkedin-wand.git
cd my-linkedin-wand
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

### Salient Technical Features (Recent)
- **iOS-safe PNG export:** Uses the native Share Sheet (`navigator.share({ files })`) on mobile Safari/Android, Blob URL download on desktop, and a press-and-hold **Save image** modal fallback.
- **Intuitive Drafts & Target Dates:** Saving from the editor opens a focused modal (title prepopulated from the first line + optional target date). Drafts are primary, Calendar is secondary, and no images/PDFs are ever uploaded to Supabase.
- **Unified Settings (`Profile` + `AI`):** Preview profile syncs privately to `public.profiles` when signed in (with consent note). All 11 AI prompts (including Image Card quote/title/takeaway) live in `src/lib/prompts.ts` with strict text-retention guardrails and are viewable/tweakable inside **Settings → AI → View & tweak prompts** (saved locally; hosted AI always uses built-in safe server prompts).
- **Privacy-first Funnel Telemetry:** `api/telemetry.ts` persists anonymous event counts (`page_view`, `compose_start`, `preview_click`, `card_tab_open`, `document_tab_open`, `copy_preview`, `copy_caption`, `draft_save`, `export_png_*`, `carousel_upload`, `profile_save`) into `public.events` (admin-only read, no IPs, emails, URLs, or post content).

### Project layout
```text
src/
  App.tsx                  Studio shell, Save draft modal, iOS PNG export & sync
  components/              LandingView, FeedPreview, CardStudio, Carousel, AiBar,
                           EditorToolbar, DraftsPanel, SignInModal, SettingsModal
  lib/                     fold, unicode, prompts, gemini, auth, drafts, cloud,
                           serializer, telemetry, constants, ui
api/
  ai.ts                    JWT-verified, rate-limited hosted AI proxy
  telemetry.ts             Anonymous funnel event writer (Supabase events + fallback)
  linkedin/{token,post}.ts LinkedIn OAuth exchange & /rest/posts publisher
supabase/
  schema.sql               RLS drafts + profiles + ai_usage quota RPC + admin-only events
tests/
  ai-proxy.test.ts         Unit tests for proxy config, auth & daily quotas
```

</details>
