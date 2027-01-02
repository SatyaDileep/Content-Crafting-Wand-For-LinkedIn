# Creative Director Plan — Mobile Launch Film (2027-01-02)

> If Opencode locks Satya out again: **this file + git are the handoff.**
> Everything needed to finish is committed. Start at "Resume here".

## The idea in one line

A vertical (9:16, 1080×1920), ~2-minute launch film for My LinkedIn Wand:
your real voice, pauses cut, newest screenshots as proof, one job —
**get the community to try the live studio today.**

Verified live on the deployed URL (Satya, 2027-01-02): Google sign-in works, hosted AI works. That makes the film's promise honest: *free core, sign in only for drafts/calendar/free AI.*

## Creative direction (why the film is shaped this way)

1. **Hook first (0–6s):** “Creating LinkedIn posts is a pain…” over struck-through chips (clutter, login walls, subscriptions, no preview). No logo worship, no slow fade-in. Pain, then brand.
2. **Taste = proof (6–24s):** landing page, then the sign-in wall contrast, then the brand beat. Story at stake: *I built this because the tools annoyed me.*
3. **Core loop (24–38s):** hero desktop shot → mobile phone shot. The phone frame is the film's home shape; wide shots are cover-cropped so UI text stays readable on a phone.
4. **Cards & carousels (38–65s):** card studio → theme styles → document/carousel preview. This is the “skip the text post” hill-climb.
5. **Third eye + AI (65–79s):** signed-in mobile screenshot is the hero proof — it literally shows “Free AI” and “Drafts 3”. Narration says *nothing changes until you approve* — the ai-menu zooms land exactly on those words.
6. **Open for everyone (79–102s):** zero-account proof (unsigned mobile shot) → signed-in mobile shot (live proof) → calendar → save-draft. Honesty beat: sign-in exists, and here's exactly what it's for. Note: `signin.png` is deliberately NOT used — its modal says "Account sync is not connected on this copy yet" (captured without env vars) and would contradict the verified live sign-in. QA also switched wide shots from cover-crop to blurred-fill contain after crops clipped headline words.
7. **Close (102–124s):** dark end card. Brand, one line, one action: **“Link in first pinned comment ↓”**. The ask is explicit because the launch post (see `LAUNCH_POST.md`) puts the link in a pinned comment, not the post body (reach).

Continuous devices: sentence-synced burned-in captions (sound-off viewers still get the story), top progress bar, slow Ken Burns zooms so no shot sits dead, scene breaths ~0.7s (long enough to feel human, short enough to hold attention).

## Voice — the decisions already made (don't redo)

- **Original:** `video/script/voice/Voice.mp3` — 229.9s raw, 31 pauses ≥0.7s (longest 2.57s), one retake at ~2:13–2:38. Committed (force-added past the `*.mp3` gitignore) so the source of truth is never lost.
- **Trimmed (canonical):** `video/public/audio/launch-audio-mobile.mp3` — **124.0s voice+music mix**, committed. This is what the composition renders from. Also `launch-audio.mp3` (identical pre-copy).
- **How the trim was made:** `video/script/narration.json` maps all 36 sentences to source windows in the raw take (retake never referenced). `scripts/build_vo.py` trims each window with an RMS gate, compresses internal pauses >0.35s to 0.18s, 0.25s between sentences, then 1.18× pitch-preserving tempo. Result: no silence >0.5s except ~0.7s scene breaths. `scripts/build_mix.py` ducks music under voice, loudnorm −16 LUFS.
- Sentence timings live in `video/src/data/timeline.json` (generated) — captions and shot changes sync from it. Regenerate, don't hand-edit the audio.
- `music.wav` (29MB) is deliberately **not** committed (git-ignored). Regenerate with `py -3 scripts/build_music.py` or re-drop any music bed at `video/public/audio/music.wav` and rerun the mix.

## Resume here (next session, in order)

```bash
git pull
cd video
npm install
npm run typecheck              # must pass clean

# Optional: rebuild audio from the raw take (only if narration.json changes)
py -3 scripts/build_vo.py      # writes public/audio/vo.wav + src/data/timeline.json + out/launch.srt
py -3 scripts/build_mix.py     # writes public/audio/launch-audio.mp3
copy public\audio\launch-audio.mp3 public\audio\launch-audio-mobile.mp3

# QA stills, then the full render
npm run still:mobile           # frame 900 → out/mobile-preview.png
npm run render:mobile          # → out/mobile-launch.mp4 (H.264)
```

QA before posting (non-negotiables):
- [ ] Stills at frames 90 / 450 / 900 / 1500 / 2100 / 2700 / 3450 — headline fits, caption pill doesn't cover the subject, wide-shot crop shows the right UI region
- [ ] `ffprobe` on the MP4: 1080×1920, 30fps, duration ≈124s, audio present
- [ ] Watch the first 6s and the last 10s with sound off — hook and CTA must land silently
- [ ] Post copy: `docs/launch-video/LAUNCH_POST.md` (link goes in pinned comment, not post body)

## What is NOT in git (and why that's OK)

- `video/public/audio/music.wav`, `vo.wav` — regenerable (scripts above), git-ignored by design.
- The old landscape film (`video/src/LaunchFilm.tsx`, scenes, fonts, narration scripts) survives only in local `stash@{0}` on Satya's machine — superseded by this mobile cut + the remote 1920×1080 `LaunchVideo` scaffold. Do not resurrect unless the landscape cut is wanted again; the voice work above replaces it.
- `video/out/*` renders — regenerable, ignored.

## Update 2027-01-02 (later) — horizontal pivot + voice ending fix

- Satya switched the primary cut from vertical to **horizontal 1920×1080**: `HorizontalExplainer` (`npm run render:horizontal` → `video/out/horizontal-launch.mp4`, 156.4s). Vertical `MobileExplainer` remains in the codebase as a secondary cut; both share the same rebuilt timeline/audio.
- Motion-graphics beats added where screenshots couldn't carry the story: messy-editor problem scene with bouncing pain chips + red slash, wand-sweep morph messy→clean window with sparkle bursts (solution), rotating Write⇄Visualize loop, text-lines→image-card morph, blinking third-eye, opening padlock. Every scene also has word-pop headlines and a sentence-synced bullet checklist on the left; screenshots now zoom/pan to focal regions per sentence.
- Voice endings fixed per Satya's note ("notes cut barbarically at sentence endings") — a parallel session landed `b805d49` first and won the merge: 22 cut points snapped to quiet valleys in `narration.json`, gate −44dB (captures quiet word tails), raised-cosine edge fades in `build_vo.py`, gentler pauses (>0.5s → 0.28s, gaps 0.3s), tempo 1.1×. Total 156.4s. An earlier same-session attempt (gate −37dB, tail pad 0.20s, 142.5s) was superseded by `b805d49` during rebase — do not resurrect it. Rebuild: `py -3 scripts/build_vo.py && py -3 scripts/build_mix.py`, then copy `launch-audio.mp3` to both `launch-audio-horizontal.mp3` and `launch-audio-mobile.mp3`.
- QA stills from the encoded MP4 verified: no clipped words, no stage overflow, stale `signin.png` still excluded.

## Launch stack

`MobileExplainer` (this film, primary) · `LaunchVideo` (1920×1080 scaffold, secondary/cross-post) · narration script of record: `video/script/narration.json` · post copy: `LAUNCH_POST.md`.
