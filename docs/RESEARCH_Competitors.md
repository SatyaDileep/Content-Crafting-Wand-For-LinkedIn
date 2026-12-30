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
| **Shield** | Analytics-first incumbent (site down at research time) | unverified | old MLP-3 analytics idea | Deep post/profile analytics history |

## What the market now expects (table stakes)

1. **MCP/agent access** — Taplio, Supergrow, AuthoredUp and PostNitro all ship MCP so Claude/ChatGPT can draft/schedule. This is the 2026 onboarding wedge.
2. **Voice, not generic AI** — voice profiles learned from your posts (Taplio, Supergrow Content DNA, AuthoredUp Coauthor). Credit-metered AI ($15/200 credits at AuthoredUp; 250 credits/mo Taplio Starter) — our BYOK model is a real counter-position.
3. **Free tools as funnel** — post preview, text formatter, hook/headline/carousel generators (Typegrow, AuthoredUp, Supergrow). Our core features are acquisition content, not moats.
4. **Scheduler with best-time + queue/calendar** — everyone publishes for you via official API or extension; reminders alone feel legacy.
5. **History analytics + reuse** — import past posts, best-time heatmaps from *your* data, "reuse this winner" suggestions (AuthoredUp), benchmarks (Taplio).
6. **Safety positioning** — "Verified Partner / official API / no cookies" (Supergrow, Typegrow, AuthoredUp) vs automation-risk tools (Taplio engage/auto-DM).
7. **Teams/agencies** — multi-profile management is where the money is ($15–45/profile/mo).

## Where we already differ (keep & sharpen)

- **Private + instant + $0:** no signup, no server, BYOK keys stored per-provider in localStorage only, everything works offline after load. None of the five lead with this.
- **Shareable hash links** — a draft encoded in the URL; no competitor does this. It's a distribution loop hiding in plain sight.
- **Fold intelligence:** early-fold detection + unicode-width awareness is close to AuthoredUp parity; keep deepening (per-device, dark mode).
- **Calm, minimal UI** — suites are feature-dense; our decluttered editor is a legitimate counter-position for people who just want to write one good post.

## Gaps worth closing (prioritized)

**P0 — cheap, on-position**
1. **Snippets library** (save/reuse signature blocks, CTAs) — AuthoredUp/Taplio staple, trivial locally.
2. **Hooks + endings pair** — we have Hook; add Endings (last-line/CTA suggestions) to match Coauthor.
3. **Readability grade + Post Score (lite, no AI cost)** — grade 1–14 + fold/hook heuristics in the stats line. Supergrow scores drafts; a local, instant score fits our privacy story.
4. **CSV history import → best-time heatmap + reuse suggestions** — this is MLP-3, now justified by AuthoredUp parity. CSV is how LinkedIn exports your data; no scraping needed.
5. **Promote the share link** — it's our only built-in viral loop; surface it in the post-publish moment.

**P1 — bigger wedges**
6. **Carousel generator from post text** — our card renderer already makes slides as PNG; generating a multi-slide PDF/document from the editor closes the PostNitro/Taplio gap without a design tool.
7. **True scheduled publishing** via the official API when the user's LinkedIn client is configured (token flow exists) — replaces reminders and matches every competitor.
8. **Chrome extension companion** — format/preview inside LinkedIn itself (AuthoredUp's entire distribution). Biggest single wedge; also the biggest maintenance cost.

**P2 — later / deliberately not**
9. Teams/agency multi-account — only after single-player retention is proven ($0 product shouldn't chase $199 plans).
10. MCP server — hard for a serverless local-first app; revisit if we grow a backend (MLP-2b question).

## Risks

- **Commoditization:** preview+formatter are free everywhere; don't spend roadmap there beyond accuracy (fold/dark/mobile parity).
- **Platform dependency:** official-API publishing needs LinkedIn partner approval; extension automation risks enforcement. Our local-first core is immune — protect that.
- **AI economics:** competitors meter AI credits; BYOK shifts cost to the user (good) but adds setup friction (mitigated by Test-connection + per-provider keys shipped).

## Sources (fetched 2026-12-30)

- taplio.com, taplio.com/pricing
- supergrow.ai
- typegrow.com
- authoredup.com, authoredup.com/pricing
- postnitro.ai
- shieldapp.ai — HTTP 402 "deployment paused" (pricing unverified)
