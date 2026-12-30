# Competitor Research — LinkedIn Content Tools

**Date:** 2026-12-30 · **Method:** direct fetches of competitor home/pricing pages (agent-reach CLI + Exa MCP + built-in search were unavailable; Shield's site returned 402 "deployment paused", so its pricing is unverified below).

## TL;DR

Every serious player now ships the same bundle: **AI writing in your voice + scheduler + analytics + free preview/formatter tools as a funnel + MCP access for Claude/ChatGPT**. Our core (fold preview, unicode formatting, BYOK AI, local drafts/calendar) is validated but commoditized — Taplio, Supergrow, Typegrow and AuthoredUp all give away a post preview + text formatter free. Nobody leads with our actual differentiators: **$0, no signup, API keys never leave the browser, instant shareable links**. The winning move is not more features head-on; it's owning "private, instant, accurate" for creators who distrust automation suites — plus closing the few parity gaps below.

## Landscape

| Product | Positioning | Price (entry) | Our overlap | Their edge we lack |
|---|---|---|---|---|
| **Taplio** | All-in-one AI growth suite ("10 min/day coach") | $39/mo Starter, $69 Growth, $199 Pro (annual ≈ $32/$49/$149) | AI improve, unicode formatting, scheduling, carousel gen | 5M-post viral DB, voice matching, reach prediction, best-time scheduling, engage/CRM/auto-DM, Kanban drafts, Chrome extension, MCP V2, benchmark data (60k posts/mo) |
| **Supergrow** | Teams/brands thought-leadership platform (Verified Partner) | Pro $39/mo ($31 annual), Teams $199/mo | AI writing, carousel maker, scheduler, preview tool | Content DNA voice profile, PostCast AI interviews, Content Radar (Slack/meetings→ideas), Post Score (performance+authenticity), first-comment scheduling, approvals, team analytics, ICP lead scoring, MCP on every plan |
| **Typegrow** | Free-first growth tool (16k creators) | Free today, paid coming | AI writer, scheduler, post preview, text formatter, hook generator, carousel generator | Official-API scheduling, 1M viral library, agency multi-account, free-tool SEO funnel |
| **AuthoredUp** | Editor-first studio + Chrome extension (no cookies, EU-hosted) | Individual $19.95/mo ($16.63 annual), Business ≈ $14.95/profile (min 3) | Editor formatting+preview (incl. fold, light/dark, multi-device), drafts, calendar, AI hooks | Coauthor hooks+endings in your voice, readability grade, snippets, saved-posts library + CSV, post history/analytics from extension, best-time heatmap from own data, reuse suggestions, MCP + API on all plans, in-feed publishing |
| **PostNitro** | Carousel/design-first maker (88k creators) | Free / $15 / $30 / $60 | Document/carousel preview, image cards | Full design editor (100 templates, brand kits, freeform), AI slide generation from topic/link, multi-network scheduling, analytics, MCP/CLI/API, embeds in 200+ platforms |
| **Shield** | Analytics-first incumbent (shut down May 2026) | N/A — wound down | CSV rhythm & analytics | Historical analytics incumbent — **shutdown validates our local-first/CSV-first approach** and leaves displaced creators with CSV exports |

### Open-Source & Free Rivals (also worth tracking)
- **`linkedinpreview.com` (`gatteo/linkedinpreview.com`)** — free open-source LinkedIn post formatter and preview platform.
- **`markrussinovich/Polypost`** — open-source TipTap editor with multi-platform live preview (LinkedIn, X, Bluesky, Threads, Mastodon).
- **`rohit-wadhwa/linkedin-post-studio`** — open-source Chrome extension for in-feed formatting, templates, and preview.

## What the market now expects (table stakes)

1. **MCP/agent access** — Taplio, Supergrow, AuthoredUp and PostNitro all ship MCP so Claude/ChatGPT can draft/schedule. This is the 2026 onboarding wedge.
2. **Voice, not generic AI** — voice profiles learned from your posts (Taplio, Supergrow Content DNA, AuthoredUp Coauthor). Credit-metered AI ($15/200 credits at AuthoredUp; 250 credits/mo Taplio Starter) — our BYOK model is a real counter-position.
3. **Free tools as funnel** — post preview, text formatter, hook/headline/carousel generators (Typegrow, AuthoredUp, Supergrow). Our core features are acquisition content, not moats.
4. **Scheduler with best-time + queue/calendar** — everyone publishes for you via official API or extension; reminders alone feel legacy.
5. **History analytics + reuse** — import past posts, best-time heatmaps from *your* data, "reuse this winner" suggestions (AuthoredUp), benchmarks (Taplio).
6. **Safety positioning** — "Verified Partner / official API / no cookies" (Supergrow, Typegrow, AuthoredUp) vs automation-risk tools (Taplio engage/auto-DM). Shield Analytics' May 2026 shutdown underscored how lethal platform risk is for non-official scraping products.
7. **Teams/agencies** — multi-profile management is where the money is ($15–45/profile/mo).

## Where we already differ (keep & sharpen)

- **Private + instant + $0:** no signup, no server, BYOK keys stored per-provider in localStorage only, everything works offline after load. None of the five lead with this.
- **Zero-login shareable review links** — a draft + card config encoded in the URL hash; no competitor leads with this. It's a built-in multiplayer distribution loop.
- **Fold & accessibility intelligence:** grapheme-accurate fold detection (Markdown-stripped, `Intl.Segmenter`) + explicit Unicode screen-reader warnings.
- **Calm, minimal UI** — suites are feature-dense; our decluttered editor with Editorial cards is a legitimate counter-position for people who just want to write one good post.

## Gaps worth closing (prioritized)

**P0 — cheap, on-position (shipped)**
1. ✅ **Snippets library** (save/reuse signature blocks, CTAs).
2. ✅ **Hooks + endings interactive pickers** — pick one option to replace opening line or append closer.
3. ✅ **Readability grade + Post Score (local, zero AI cost)** — includes Unicode screen-reader accessibility warning.
4. ✅ **LinkedIn & Shield CSV history import** — ranks true top performers when engagement columns exist; honestly labels long-form posts when they don't.
5. ✅ **Promote the review link** — surfaced in header + copy toast as "Copy review link".
6. ✅ **Editorial card style** — clean thought-leadership template alongside classic Window style.

**P1 — bigger wedges (next)**
7. **Markdown post → multi-slide PDF carousel generator** — closes the PostNitro/Taplio gap without a full design tool.
8. **Local MCP / CLI bridge** — draft in Claude/Cursor/Markdown and open straight in My LinkedIn Wand.
9. **True scheduled publishing** via the official `/rest/posts` API (OIDC + CSRF state + versioned endpoint now wired).
10. **Chrome extension companion** — optional in-feed helper (highest maintenance cost; only build after web retention is proven).

**P2 — later / deliberately not**
11. Teams/agency multi-account — only after single-player retention is proven.

## Risks

- **Commoditization:** preview+formatter are free everywhere; don't spend roadmap there beyond accuracy and craft.
- **Platform dependency:** official-API publishing needs LinkedIn product approval; extension automation risks enforcement (as Shield Analytics showed in May 2026). Our local-first core is immune — protect that.
- **AI economics:** competitors meter AI credits; BYOK shifts cost to the user (good) but adds setup friction (mitigated by Test-connection + per-provider keys shipped).

## Sources (updated 2026-12-30)

- taplio.com, taplio.com/pricing
- supergrow.ai
- typegrow.com
- authoredup.com, authoredup.com/pricing
- postnitro.ai
- shieldapp.ai — wound down May 2026 (confirmed via AuthoredUp, Taplio, MagicPost wind-down guides)
- github.com/gatteo/linkedinpreview.com, github.com/markrussinovich/Polypost, github.com/rohit-wadhwa/linkedin-post-studio
