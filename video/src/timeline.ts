/**
 * Single source of truth for My LinkedIn Wand launch video timing.
 *
 * When you record your voiceover later:
 * 1. Save it as `video/public/voiceover.mp3` (or `.wav` / `.m4a`).
 * 2. Set `VOICEOVER_FILE = "voiceover.mp3"` below.
 * 3. Adjust each act's `durationSec` to match your natural pauses, then run `npm run render`.
 */
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const VOICEOVER_FILE: string | null = null;

export const COLORS = {
  canvas: "#F4F5F7",
  surface: "#FFFFFF",
  line: "#E2E6EC",
  ink: "#111827",
  muted: "#526071",
  subtle: "#8B95A5",
  accent: "#0A66C2",
  accentSoft: "#EBF4FF",
  darkBg: "#0D0F12",
};

export interface ActTiming {
  id: string;
  label: string;
  durationSec: number;
  caption: string;
  subcaption?: string;
}

export const ACTS: readonly ActTiming[] = [
  {
    id: "gap",
    label: "1. The Gap",
    durationSec: 11,
    caption: "Simple writing shouldn't feel cluttered.",
    subcaption: "Paywalls · Login walls · Guesswork",
  },
  {
    id: "taste",
    label: "2. Why I Built It",
    durationSec: 12,
    caption: "Open. Intuitive. Built with taste.",
    subcaption: "Meet My LinkedIn Wand",
  },
  {
    id: "preview",
    label: "3. Hill-Climb 1: Write & Visualize",
    durationSec: 15,
    caption: "Write on the left. Visualize the feed on the right.",
    subcaption: "Desktop & mobile preview · Formatting that survives paste",
  },
  {
    id: "cards",
    label: "4. Hill-Climb 2: Cards & Carousels",
    durationSec: 13,
    caption: "Turn words into sharp editorial cards in one click.",
    subcaption: "20 themes · PNG export · Carousel preview",
  },
  {
    id: "ai",
    label: "5. Hill-Climb 3: Review & Optional AI",
    durationSec: 13,
    caption: "Share a review link or tap 9 optional AI helpers.",
    subcaption: "Nothing changes until you approve the before/after",
  },
  {
    id: "open",
    label: "6. Open & Honest Sign-In",
    durationSec: 13,
    caption: "Free without login. Sign in only to sync.",
    subcaption: "Saved drafts · Calendar · Fair daily AI",
  },
  {
    id: "close",
    label: "7. Close",
    durationSec: 13,
    caption: "Public code. Calm craft. Open to anyone.",
    subcaption: "Try My LinkedIn Wand · Link in comments",
  },
] as const;

export const secToFrames = (sec: number) => Math.round(sec * FPS);

export const TOTAL_DURATION_FRAMES = ACTS.reduce(
  (sum, act) => sum + secToFrames(act.durationSec),
  0,
);
