import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Series,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadNewsreader } from "@remotion/google-fonts/Newsreader";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { BrandMark } from "./BrandMark";
import timelineJson from "./data/timeline.json";

/* Timing comes from scripts/build_vo.py (valley-snapped voice recording cuts).
 * Rebuild audio first if narration.json changes:
 *   python3 scripts/build_vo.py && python3 scripts/build_music.py && python3 scripts/build_mix.py
 *   cp public/audio/launch-audio.mp3 public/audio/launch-audio-mobile.mp3
 */
interface SentenceTiming {
  i: number;
  text: string;
  start: number;
  end: number;
}
interface SceneTiming {
  id: string;
  index: number;
  start: number;
  duration: number;
  end: number;
  sentences: SentenceTiming[];
}
interface TimelineData {
  fps: number;
  sampleRate: number;
  total: number;
  scenes: SceneTiming[];
}

const TIMELINE = timelineJson as unknown as TimelineData;
export const MOBILE_FPS = 30;
export const MOBILE_WIDTH = 1080;
export const MOBILE_HEIGHT = 1920;
export const MOBILE_DURATION_FRAMES = Math.round(TIMELINE.total * MOBILE_FPS);

const newsreader = loadNewsreader();
const inter = loadInter();

const C = {
  canvas: "#F4F5F7",
  surface: "#FFFFFF",
  line: "#E2E6EC",
  ink: "#111827",
  muted: "#526071",
  subtle: "#8B95A5",
  accent: "#0A66C2",
  accentSoft: "#EBF4FF",
  darkBg: "#0D0F12",
  red: "#DC2626",
  redBg: "#FEF2F2",
  redBorder: "#FECACA",
  amber: "#B45309",
  amberBg: "#FFFBEB",
  amberBorder: "#FDE68A",
  emerald: "#047857",
  emeraldBg: "#ECFDF5",
  emeraldBorder: "#A7F3D0",
};

/* ── Distinct animation & transition styles per scene ───────────────────── */
type TextAnim = "rise" | "slideLeft" | "slideRight" | "blurIn" | "splitLines" | "scalePop";
type SceneTransition = "crossfade" | "slideX" | "wipeUp" | "iris" | "whipLeft";

const SCENE_STYLE: Record<string, { textAnim: TextAnim; transition: SceneTransition }> = {
  gap: { textAnim: "rise", transition: "crossfade" },
  taste: { textAnim: "splitLines", transition: "slideX" },
  write: { textAnim: "slideLeft", transition: "wipeUp" },
  cards: { textAnim: "blurIn", transition: "iris" },
  feedback: { textAnim: "slideRight", transition: "whipLeft" },
  open: { textAnim: "scalePop", transition: "slideX" },
  close: { textAnim: "rise", transition: "crossfade" },
};

/* ── Camera ROI (Region of Interest) for zoomed desktop screenshots ─────── */
interface CameraTarget {
  /** Center X in % of full screenshot width (0-100) */
  cx: number;
  /** Center Y in % of full screenshot height (0-100) */
  cy: number;
  /** Percentage of full screenshot width visible inside the frame (smaller = more zoomed in) */
  viewW: number;
}

interface Shot {
  src?: string;
  variant: "phone" | "focus" | "brand";
  /** Natural image aspect ratio for focus shots (default 1.6 = 1440x900) */
  imgAspect?: number;
  from?: CameraTarget;
  to?: CameraTarget;
  /** Optional small contextual badge shown ABOVE the frame (never covering UI text) */
  tag?: string;
}

/* App screenshots ONLY start at `write` (once narration finishes the problem statement & brand reveal). */
const SHOTS: Record<string, Shot[]> = {
  write: [
    // "It starts with a core loop."
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      from: { cx: 50, cy: 50, viewW: 100 },
      to: { cx: 50, cy: 48, viewW: 94 },
      tag: "Calm, focused mobile view",
    },
    // "Write naturally on the left, and instantly visualize how your post lives in the feed on the right-hand side."
    {
      src: "screenshots/hero.png",
      variant: "focus",
      from: { cx: 22.5, cy: 33, viewW: 36 },
      to: { cx: 64, cy: 29, viewW: 58 },
      tag: "Write left  →  Live feed preview right",
    },
    // "You can switch between desktop or mobile for visualization."
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      from: { cx: 50, cy: 48, viewW: 94 },
      to: { cx: 50, cy: 42, viewW: 88 },
      tag: "Write | Preview on mobile",
    },
    // "Clean formatting that actually survives paste, with zero distractions."
    {
      src: "screenshots/hero.png",
      variant: "focus",
      from: { cx: 22.5, cy: 27, viewW: 34 },
      to: { cx: 22.5, cy: 38, viewW: 38 },
      tag: "Formatting toolbar · Survives paste",
    },
  ],
  cards: [
    // "And if you'd rather skip a long text post altogether, there is an image card studio..."
    {
      src: "screenshots/card.png",
      variant: "focus",
      from: { cx: 65, cy: 40, viewW: 48 },
      to: { cx: 65, cy: 38, viewW: 42 },
      tag: "Image Card Studio",
    },
    // "The formatting is seamless over there."
    {
      src: "screenshots/card.png",
      variant: "focus",
      from: { cx: 22.5, cy: 42, viewW: 35 },
      to: { cx: 22.5, cy: 46, viewW: 37 },
      tag: "Compose · Title · Pull quote",
    },
    // "You can quickly change the themes, format the text, and visualize the image."
    {
      src: "screenshots/card-style.png",
      variant: "focus",
      from: { cx: 22.5, cy: 34, viewW: 35 },
      to: { cx: 22.5, cy: 66, viewW: 35 },
      tag: "Style · Ratio · Color themes",
    },
    // "Additionally, I built a document tab to preview your carousel slides alongside your caption."
    {
      src: "screenshots/document.png",
      variant: "focus",
      from: { cx: 64, cy: 30, viewW: 54 },
      to: { cx: 64, cy: 46, viewW: 52 },
      tag: "Document & Carousel preview",
    },
    // "So whenever we attach PDFs or a set of images, LinkedIn converts them into a carousel view."
    {
      src: "screenshots/document.png",
      variant: "focus",
      from: { cx: 64, cy: 20, viewW: 54 },
      to: { cx: 64, cy: 56, viewW: 50 },
      tag: "Drop PDFs or images to preview",
    },
    // "So before you post, you can actually visualize how it looks with this capability."
    {
      src: "screenshots/document.png",
      variant: "focus",
      from: { cx: 64, cy: 44, viewW: 52 },
      to: { cx: 64, cy: 38, viewW: 60 },
      tag: "Preview every slide before posting",
    },
  ],
  feedback: [
    // "Want feedback before posting, as a third eye?"
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      from: { cx: 50, cy: 48, viewW: 100 },
      to: { cx: 50, cy: 44, viewW: 92 },
      tag: "Get a third eye before posting",
    },
    // "Share a quick preview link with a friend."
    {
      src: "screenshots/hero.png",
      variant: "focus",
      from: { cx: 78, cy: 10, viewW: 38 },
      to: { cx: 65.5, cy: 28, viewW: 52 },
      tag: "One-click shareable link",
    },
    // "No login is needed for them."
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      from: { cx: 50, cy: 42, viewW: 92 },
      to: { cx: 50, cy: 50, viewW: 100 },
      tag: "Zero login for your friend",
    },
    // "Or do you want a creative nudge?"
    {
      src: "screenshots/ai-menu.png",
      variant: "focus",
      from: { cx: 20, cy: 26, viewW: 32 },
      to: { cx: 20, cy: 36, viewW: 32 },
      tag: "AI Assist menu",
    },
    // "Then we have AI helpers all through."
    {
      src: "screenshots/ai-menu.png",
      variant: "focus",
      from: { cx: 20, cy: 32, viewW: 31 },
      to: { cx: 20, cy: 44, viewW: 31 },
      tag: "Format · Improve · Hook · De-fluff",
    },
    // "Nothing changes until you approve the before and after."
    {
      src: "screenshots/ai-menu.png",
      variant: "focus",
      from: { cx: 20, cy: 42, viewW: 33 },
      to: { cx: 24, cy: 38, viewW: 38 },
      tag: "You always approve before & after",
    },
  ],
  open: [
    // "And here is what makes it open for everyone."
    {
      src: "screenshots/landing.png",
      variant: "focus",
      from: { cx: 50, cy: 32, viewW: 68 },
      to: { cx: 50, cy: 54, viewW: 64 },
      tag: "Open for everyone",
    },
    // "Writing, previewing, image cards, and sharing links need zero account."
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      from: { cx: 50, cy: 50, viewW: 100 },
      to: { cx: 50, cy: 45, viewW: 94 },
      tag: "Core studio · Zero account",
    },
    // "Sign in with Google only when you want saved drafts, a calendar, or free daily AI."
    {
      src: "screenshots/mobile-signed-in.png",
      variant: "phone",
      from: { cx: 50, cy: 50, viewW: 100 },
      to: { cx: 50, cy: 36, viewW: 90 },
      tag: "Signed in: Drafts 3 · Free AI",
    },
    // "The draft functionality and calendar gives you a visualization of how you want to position some of your upcoming posts."
    {
      src: "screenshots/calendar.png",
      variant: "focus",
      from: { cx: 85.5, cy: 32, viewW: 30 },
      to: { cx: 85.5, cy: 54, viewW: 30 },
      tag: "Calendar · Target post dates",
    },
    // "Save them as drafts, use AI to perfect them, and then go live."
    {
      src: "screenshots/save-draft.png",
      variant: "focus",
      from: { cx: 50, cy: 50, viewW: 38 },
      to: { cx: 50, cy: 50, viewW: 33 },
      tag: "Save draft · Auto-filled title",
    },
    {
      src: "screenshots/drafts.png",
      variant: "focus",
      from: { cx: 85.5, cy: 30, viewW: 30 },
      to: { cx: 85.5, cy: 44, viewW: 30 },
      tag: "Draft · Polish · Go live",
    },
  ],
};

const HEADLINES: Record<string, { kicker: string; title: string; sub?: string }> = {
  write: {
    kicker: "The core loop",
    title: "Write. Visualize.\nPost with confidence.",
    sub: "Desktop or mobile — formatting that survives paste.",
  },
  cards: {
    kicker: "Image cards & carousels",
    title: "Skip the long\ntext post entirely.",
    sub: "Design a clean image, or preview your carousel.",
  },
  feedback: {
    kicker: "Feedback & AI",
    title: "A third eye,\nbefore you post.",
    sub: "Share a link. Get a nudge. You approve every edit.",
  },
  open: {
    kicker: "Open for everyone",
    title: "Free core.\nHonest sign-in.",
    sub: "Zero account to write, preview, and share.",
  },
};

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const useSentence = (scene: SceneTiming) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let idx = scene.sentences.length - 1;
  for (let i = 0; i < scene.sentences.length; i++) {
    if (t < scene.sentences[i].end) {
      idx = i;
      break;
    }
  }
  const sent = scene.sentences[idx];
  const localFrame = frame - Math.round(sent.start * fps);
  const durFrames = Math.max(1, Math.round((sent.end - sent.start) * fps));
  return { idx, sent, localFrame, durFrames };
};

/* Unique scene-to-scene transition wrapper */
const SceneShell: React.FC<{
  transition: SceneTransition;
  bg: string;
  children: React.ReactNode;
}> = ({ transition, bg, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const inDur = 14;
  const outDur = 12;
  const pIn = interpolate(frame, [0, inDur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pOut = interpolate(frame, [Math.max(0, durationInFrames - outDur), durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const easeIn = 1 - Math.pow(1 - pIn, 3);

  let style: React.CSSProperties = { background: bg, opacity: Math.min(easeIn, pOut), overflow: "hidden" };
  if (transition === "slideX") {
    const tx = interpolate(easeIn, [0, 1], [110, 0]);
    style = { ...style, transform: `translateX(${tx}px)` };
  } else if (transition === "wipeUp") {
    const insetTop = interpolate(easeIn, [0, 1], [12, 0]);
    const ty = interpolate(easeIn, [0, 1], [60, 0]);
    style = {
      ...style,
      clipPath: `inset(${insetTop}% 0% 0% 0%)`,
      transform: `translateY(${ty}px)`,
    };
  } else if (transition === "iris") {
    const rad = interpolate(easeIn, [0, 1], [32, 110]);
    style = {
      ...style,
      clipPath: `circle(${rad}% at 50% 50%)`,
    };
  } else if (transition === "whipLeft") {
    const tx = interpolate(easeIn, [0, 1], [-120, 0]);
    const rot = interpolate(easeIn, [0, 1], [-1.5, 0]);
    style = {
      ...style,
      transform: `translateX(${tx}px) rotate(${rot}deg)`,
    };
  }

  return <AbsoluteFill style={{ ...style, fontFamily: inter.fontFamily }}>{children}</AbsoluteFill>;
};

const ProgressBar: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalSec = scene.start + frame / fps;
  const pct = Math.min(1, globalSec / TIMELINE.total);
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 10, background: "rgba(17,24,39,0.08)", zIndex: 40 }}>
      <div style={{ width: `${pct * 100}%`, height: "100%", background: C.accent }} />
    </div>
  );
};

/* Distinct kinetic text animation per scene */
const AnimatedHeadline: React.FC<{
  kicker: string;
  title: string;
  sub?: string;
  anim: TextAnim;
  dark?: boolean;
}> = ({ kicker, title, sub, anim, dark }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });
  const lines = title.split("\n");

  const kickerStyle: React.CSSProperties = {
    fontFamily: inter.fontFamily,
    fontSize: 25,
    fontWeight: 700,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    color: dark ? "#60A5FA" : C.accent,
    marginBottom: 18,
    opacity: p,
    transform:
      anim === "slideLeft"
        ? `translateX(${interpolate(p, [0, 1], [-40, 0])}px)`
        : anim === "slideRight"
          ? `translateX(${interpolate(p, [0, 1], [40, 0])}px)`
          : `translateY(${interpolate(p, [0, 1], [16, 0])}px)`,
  };

  const titleTransform = (lineIdx: number): React.CSSProperties => {
    const lp = spring({ frame: Math.max(0, frame - lineIdx * 6), fps, config: { damping: 17, stiffness: 105 } });
    switch (anim) {
      case "slideLeft":
        return { opacity: lp, transform: `translateX(${interpolate(lp, [0, 1], [-90, 0])}px)` };
      case "slideRight":
        return { opacity: lp, transform: `translateX(${interpolate(lp, [0, 1], [90, 0])}px)` };
      case "splitLines":
        return {
          opacity: lp,
          transform: `translateX(${interpolate(lp, [0, 1], [lineIdx % 2 === 0 ? -70 : 70, 0])}px)`,
        };
      case "blurIn":
        return {
          opacity: lp,
          filter: `blur(${interpolate(lp, [0, 1], [14, 0])}px)`,
          transform: `translateY(${interpolate(lp, [0, 1], [18, 0])}px)`,
        };
      case "scalePop":
        return {
          opacity: lp,
          transform: `scale(${interpolate(lp, [0, 1], [1.18, 1])})`,
        };
      default:
        return { opacity: lp, transform: `translateY(${interpolate(lp, [0, 1], [30, 0])}px)` };
    }
  };

  const subP = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 20, stiffness: 100 } });

  return (
    <div style={{ textAlign: "center", padding: "86px 68px 0" }}>
      <div style={kickerStyle}>{kicker}</div>
      <div
        style={{
          fontFamily: newsreader.fontFamily,
          fontSize: 68,
          fontWeight: 600,
          lineHeight: 1.09,
          letterSpacing: "-0.025em",
          color: dark ? "#FFFFFF" : C.ink,
        }}
      >
        {lines.map((line, i) => (
          <div key={line + i} style={titleTransform(i)}>
            {line}
          </div>
        ))}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: inter.fontFamily,
            fontSize: 29,
            color: dark ? "rgba(255,255,255,0.72)" : C.muted,
            marginTop: 18,
            lineHeight: 1.35,
            opacity: subP,
            transform: `translateY(${interpolate(subP, [0, 1], [14, 0])}px)`,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};

/* Rotating caption animation style per sentence so it feels lively */
const SentenceCaption: React.FC<{
  text: string;
  dark?: boolean;
  localFrame: number;
  variantIdx?: number;
}> = ({ text, dark, localFrame, variantIdx = 0 }) => {
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, localFrame - 2), fps, config: { damping: 20, stiffness: 135 } });
  const mode = variantIdx % 3;
  const transform =
    mode === 1
      ? `translateX(${interpolate(enter, [0, 1], [-26, 0])}px)`
      : mode === 2
        ? `scale(${interpolate(enter, [0, 1], [0.92, 1])})`
        : `translateY(${interpolate(enter, [0, 1], [22, 0])}px)`;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 118,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        padding: "0 56px",
        opacity: enter,
        transform,
        zIndex: 30,
      }}
    >
      <div
        style={{
          background: dark ? "rgba(255,255,255,0.96)" : "rgba(17,24,39,0.92)",
          backdropFilter: "blur(12px)",
          color: dark ? C.ink : "#FFFFFF",
          padding: "22px 36px",
          borderRadius: 34,
          fontFamily: inter.fontFamily,
          fontSize: 33,
          fontWeight: 600,
          letterSpacing: "-0.015em",
          lineHeight: 1.28,
          textAlign: "center",
          maxWidth: 960,
          boxShadow: "0 20px 44px -14px rgba(17,24,39,0.4)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/* ── Real Region-of-Interest (ROI) camera crop for desktop screenshots ───── */
const FocusShot: React.FC<{ shot: Shot; progress: number }> = ({ shot, progress }) => {
  const frameW = 972;
  const frameH = 1040;
  const aspect = shot.imgAspect ?? 1.6; // 1440x900 (2880x1800)
  const from = shot.from ?? { cx: 50, cy: 50, viewW: 55 };
  const to = shot.to ?? from;

  // Smooth ease-in-out camera motion
  const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
  const cx = interpolate(eased, [0, 1], [from.cx, to.cx]);
  const cy = interpolate(eased, [0, 1], [from.cy, to.cy]);
  const viewW = interpolate(eased, [0, 1], [from.viewW, to.viewW]);

  const imgW = frameW * (100 / viewW);
  const imgH = imgW / aspect;

  let left = frameW / 2 - (cx / 100) * imgW;
  let top = frameH / 2 - (cy / 100) * imgH;
  // Clamp so we never expose blank canvas around screenshot edges
  left = Math.min(0, Math.max(frameW - imgW, left));
  top = Math.min(0, Math.max(frameH - imgH, top));

  return (
    <div
      style={{
        width: frameW,
        height: frameH,
        borderRadius: 44,
        overflow: "hidden",
        background: C.surface,
        border: `2.5px solid ${C.line}`,
        boxShadow: "0 44px 90px -28px rgba(17,24,39,0.28)",
        position: "relative",
      }}
    >
      <Img
        src={staticFile(shot.src!)}
        style={{
          position: "absolute",
          left,
          top,
          width: imgW,
          height: imgH,
          maxWidth: "none",
          maxHeight: "none",
          display: "block",
        }}
      />
    </div>
  );
};

const PhoneShot: React.FC<{ shot: Shot; progress: number }> = ({ shot, progress }) => {
  const from = shot.from ?? { cx: 50, cy: 50, viewW: 100 };
  const to = shot.to ?? from;
  const scale = interpolate(progress, [0, 1], [100 / from.viewW, 100 / to.viewW]);
  const cy = interpolate(progress, [0, 1], [from.cy, to.cy]);
  return (
    <div
      style={{
        width: 580,
        height: 1120,
        borderRadius: 72,
        overflow: "hidden",
        background: C.surface,
        border: "4px solid #111827",
        boxShadow: "0 44px 90px -28px rgba(17,24,39,0.35)",
        position: "relative",
      }}
    >
      <Img
        src={staticFile(shot.src!)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: `center ${cy}%`,
          transform: `scale(${scale})`,
          transformOrigin: `center ${cy}%`,
          display: "block",
        }}
      />
    </div>
  );
};

const ShotTag: React.FC<{ label: string; localFrame: number }> = ({ label, localFrame }) => {
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, localFrame - 4), fps, config: { damping: 18, stiffness: 120 } });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 26px",
        borderRadius: 999,
        background: C.accentSoft,
        border: "1.5px solid #BFDBFE",
        color: C.accent,
        fontFamily: inter.fontFamily,
        fontSize: 25,
        fontWeight: 700,
        marginBottom: 22,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [14, 0])}px)`,
      }}
    >
      <span style={{ width: 10, height: 10, borderRadius: "50%", background: C.accent }} />
      {label}
    </div>
  );
};

/* ── Opening Scene: 100% Motion Graphics (zero screenshots!) ────────────── */
const GapScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { idx, sent, localFrame } = useSentence(scene);
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 85 } });
  const cardEnter = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 18, stiffness: 100 } });

  const sampleText =
    "Sharing a **big idea** today...\n\n• Wait — where's bold?\n• Where will '...see more' cut?\n• Why does paste break spacing?";
  const typedLen = Math.floor(
    interpolate(frame, [16, Math.min(durationInFrames - 24, 150)], [0, sampleText.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const visibleText = sampleText.slice(0, typedLen);
  const showCursor = Math.floor(frame / 10) % 2 === 0;

  const chips = [
    { label: "No live preview", color: C.red, bg: C.redBg, border: C.redBorder },
    { label: "Login walls", color: C.amber, bg: C.amberBg, border: C.amberBorder },
    { label: "$$ Subscriptions", color: "#6D28D9", bg: "#F5F3FF", border: "#DDD6FE" },
    { label: "Cluttered UI", color: "#475569", bg: "#F8FAFC", border: "#CBD5E1" },
  ];

  return (
    <SceneShell transition="crossfade" bg={C.canvas}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(rgba(17,24,39,0.09) 2px, transparent 2px)",
          backgroundSize: "44px 44px",
          opacity: 0.55,
          transform: `translateY(${interpolate(frame, [0, durationInFrames], [0, -28])}px)`,
        }}
      />
      <ProgressBar scene={scene} />

      <div
        style={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 72px 140px",
        }}
      >
        <div
          style={{
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <div style={{ marginBottom: 34 }}>
            <BrandMark size={92} />
          </div>
          <div
            style={{
              fontFamily: newsreader.fontFamily,
              fontSize: 82,
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
              color: C.ink,
            }}
          >
            Creating LinkedIn posts
            <br />
            <span style={{ color: C.accent }}>is a pain…</span>
          </div>
        </div>

        {/* Animated raw editor illustration */}
        <div
          style={{
            marginTop: 56,
            width: 900,
            borderRadius: 36,
            background: C.surface,
            border: `2px solid ${C.line}`,
            boxShadow: "0 36px 80px -28px rgba(17,24,39,0.22)",
            overflow: "hidden",
            opacity: cardEnter,
            transform: `translateY(${interpolate(cardEnter, [0, 1], [38, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.95, 1])})`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "20px 30px",
              borderBottom: `1.5px solid ${C.line}`,
              background: "#F9FAFB",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#FCA5A5" }} />
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#FCD34D" }} />
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#86EFAC" }} />
              <span style={{ marginLeft: 14, fontSize: 24, fontWeight: 600, color: C.muted }}>
                Default post editor
              </span>
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: C.red,
                background: C.redBg,
                border: `1.5px solid ${C.redBorder}`,
                padding: "6px 16px",
                borderRadius: 999,
              }}
            >
              No preview
            </div>
          </div>

          <div
            style={{
              padding: "36px 38px",
              minHeight: 330,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 31,
              lineHeight: 1.55,
              color: "#1F2937",
              whiteSpace: "pre-wrap",
              textAlign: "left",
            }}
          >
            {visibleText}
            <span
              style={{
                display: "inline-block",
                width: 4,
                height: 36,
                background: C.accent,
                marginLeft: 3,
                verticalAlign: "middle",
                opacity: showCursor ? 1 : 0,
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 18,
            marginTop: 44,
            maxWidth: 920,
          }}
        >
          {chips.map((chip, i) => {
            const p = spring({ frame: Math.max(0, frame - 20 - i * 11), fps, config: { damping: 16, stiffness: 95 } });
            const bob = Math.sin((frame / fps) * 2.1 + i * 1.4) * 5;
            return (
              <div
                key={chip.label}
                style={{
                  opacity: p,
                  transform: `translateY(${interpolate(p, [0, 1], [18, 0]) + bob}px) scale(${interpolate(p, [0, 1], [0.86, 1])})`,
                  padding: "14px 28px",
                  borderRadius: 999,
                  background: chip.bg,
                  border: `2px solid ${chip.border}`,
                  color: chip.color,
                  fontSize: 27,
                  fontWeight: 700,
                  textDecoration: "line-through",
                  boxShadow: "0 10px 24px -12px rgba(17,24,39,0.18)",
                }}
              >
                {chip.label}
              </div>
            );
          })}
        </div>
      </div>

      <SentenceCaption text={sent.text} localFrame={localFrame} variantIdx={idx} />
    </SceneShell>
  );
};

/* ── Taste Scene: 100% Motion Graphics Story -> Brand Reveal! ───────────── */
const TasteScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const { idx, sent, localFrame } = useSentence(scene);
  const { fps } = useVideoConfig();
  const isReveal = idx >= 4;

  const beatEnter = spring({ frame: Math.max(0, localFrame), fps, config: { damping: 17, stiffness: 100 } });

  return (
    <SceneShell transition={isReveal ? "iris" : "slideX"} bg={isReveal ? C.darkBg : C.canvas}>
      <ProgressBar scene={scene} />

      {/* Beat 0: LinkedIn editor vs other platforms (NO screenshots yet!) */}
      {idx === 0 && (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 72px 160px",
            gap: 44,
          }}
        >
          <AnimatedHeadline
            kicker="The problem"
            title={"Two frustrating\nchoices."}
            anim="splitLines"
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 28, width: "100%", maxWidth: 880 }}>
            {[
              {
                title: "LinkedIn's built-in editor",
                badge: "Too basic",
                badgeBg: C.amberBg,
                badgeColor: C.amber,
                badgeBorder: C.amberBorder,
                items: ["✕  No formatting toolbar", "✕  No desktop / mobile preview", "✕  Guessing where “…see more” cuts"],
                dir: -80,
              },
              {
                title: "Existing writing platforms",
                badge: "Too bloated",
                badgeBg: C.redBg,
                badgeColor: C.red,
                badgeBorder: C.redBorder,
                items: ["✕  Mandatory sign-in walls", "✕  Cluttered dashboards & pop-ups", "✕  Paid monthly subscriptions"],
                dir: 80,
              },
            ].map((card, i) => {
              const p = spring({ frame: Math.max(0, localFrame - i * 12), fps, config: { damping: 18, stiffness: 95 } });
              return (
                <div
                  key={card.title}
                  style={{
                    background: C.surface,
                    border: `2px solid ${C.line}`,
                    borderRadius: 34,
                    padding: "36px 40px",
                    boxShadow: "0 24px 60px -24px rgba(17,24,39,0.16)",
                    opacity: p,
                    transform: `translateX(${interpolate(p, [0, 1], [card.dir, 0])}px)`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
                    <div style={{ fontSize: 34, fontWeight: 700, color: C.ink }}>{card.title}</div>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        padding: "6px 18px",
                        borderRadius: 999,
                        background: card.badgeBg,
                        color: card.badgeColor,
                        border: `1.5px solid ${card.badgeBorder}`,
                      }}
                    >
                      {card.badge}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {card.items.map((item) => (
                      <div key={item} style={{ fontSize: 28, color: C.muted, fontWeight: 500 }}>
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Beat 1: Locked paywall / sign-in wall animation */}
      {idx === 1 && (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 72px 160px",
            gap: 48,
          }}
        >
          <AnimatedHeadline kicker="The barrier" title={"Locked behind\nwalls & fees."} anim="blurIn" />
          <div
            style={{
              width: 820,
              background: C.surface,
              borderRadius: 40,
              border: `2.5px solid ${C.redBorder}`,
              padding: "56px 48px",
              textAlign: "center",
              boxShadow: "0 36px 80px -24px rgba(220,38,38,0.18)",
              opacity: beatEnter,
              transform: `scale(${interpolate(beatEnter, [0, 1], [1.12, 1])}) rotate(${Math.sin(localFrame * 0.45) * Math.max(0, 1 - localFrame / 28) * 2.2}deg)`,
            }}
          >
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: "50%",
                background: C.redBg,
                border: `2px solid ${C.redBorder}`,
                display: "grid",
                placeItems: "center",
                margin: "0 auto 28px",
                fontSize: 52,
              }}
            >
              🔒
            </div>
            <div style={{ fontFamily: newsreader.fontFamily, fontSize: 54, fontWeight: 600, color: C.ink }}>
              Sign in to continue
            </div>
            <div style={{ fontSize: 28, color: C.muted, marginTop: 14 }}>
              Upgrade to Pro to unlock formatting &amp; preview.
            </div>
            <div
              style={{
                marginTop: 34,
                display: "inline-block",
                padding: "16px 42px",
                borderRadius: 999,
                background: C.ink,
                color: "#FFFFFF",
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              $29 / month
            </div>
          </div>
        </div>
      )}

      {/* Beat 2: Open, intuitive, built with my own taste */}
      {idx === 2 && (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 72px 160px",
            gap: 44,
          }}
        >
          <AnimatedHeadline kicker="A better approach" title={"Built with\nmy own taste."} anim="slideLeft" />
          <div style={{ display: "flex", flexDirection: "column", gap: 26, width: "100%", maxWidth: 860 }}>
            {[
              { num: "01", title: "Open", desc: "Public code. No sneaky lock-in." },
              { num: "02", title: "Intuitive", desc: "Zero clutter. Start writing in 1 second." },
              { num: "03", title: "Built with taste", desc: "Only what genuinely helps a great post." },
            ].map((pItem, i) => {
              const p = spring({ frame: Math.max(0, localFrame - i * 11), fps, config: { damping: 16, stiffness: 105 } });
              return (
                <div
                  key={pItem.num}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 30,
                    background: C.surface,
                    border: `2px solid ${C.line}`,
                    borderRadius: 32,
                    padding: "30px 38px",
                    boxShadow: "0 20px 48px -20px rgba(17,24,39,0.14)",
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [44, 0])}px) scale(${interpolate(p, [0, 1], [0.94, 1])})`,
                  }}
                >
                  <div
                    style={{
                      width: 82,
                      height: 82,
                      borderRadius: 22,
                      background: C.accentSoft,
                      color: C.accent,
                      fontSize: 30,
                      fontWeight: 800,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    {pItem.num}
                  </div>
                  <div>
                    <div style={{ fontFamily: newsreader.fontFamily, fontSize: 44, fontWeight: 600, color: C.ink }}>
                      {pItem.title}
                    </div>
                    <div style={{ fontSize: 27, color: C.muted, marginTop: 4 }}>{pItem.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Beat 3: Calm, visual, and effortless to think inside */}
      {idx === 3 && (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 72px 160px",
            gap: 44,
          }}
        >
          <div
            style={{
              position: "absolute",
              width: 820,
              height: 820,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(10,102,194,0.16) 0%, rgba(10,102,194,0) 70%)",
              transform: `scale(${1 + Math.sin(localFrame * 0.08) * 0.08})`,
            }}
          />
          <AnimatedHeadline kicker="The feeling" title={"Calm. Visual.\nEffortless."} anim="scalePop" />
          <div style={{ display: "flex", gap: 22, flexWrap: "wrap", justifyContent: "center", zIndex: 2 }}>
            {[
              { label: "✓ Calm to write in", bg: C.emeraldBg, color: C.emerald, border: C.emeraldBorder },
              { label: "✓ Visual by default", bg: C.accentSoft, color: C.accent, border: "#BFDBFE" },
              { label: "✓ Zero distractions", bg: C.surface, color: C.ink, border: C.line },
            ].map((pill, i) => {
              const p = spring({ frame: Math.max(0, localFrame - i * 9), fps, config: { damping: 16, stiffness: 100 } });
              return (
                <div
                  key={pill.label}
                  style={{
                    padding: "20px 36px",
                    borderRadius: 999,
                    background: pill.bg,
                    border: `2px solid ${pill.border}`,
                    color: pill.color,
                    fontSize: 31,
                    fontWeight: 700,
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [32, 0])}px)`,
                    boxShadow: "0 16px 36px -18px rgba(17,24,39,0.2)",
                  }}
                >
                  {pill.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Beat 4: HERO BRAND REVEAL ("So I built My LinkedIn Wand.") */}
      {isReveal && (
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 36,
            padding: "0 80px 140px",
          }}
        >
          <div
            style={{
              position: "absolute",
              width: 960,
              height: 960,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(10,102,194,0.34) 0%, rgba(10,102,194,0) 68%)",
            }}
          />
          <div style={{ zIndex: 2, transform: `scale(${interpolate(beatEnter, [0, 1], [0.72, 1])})`, opacity: beatEnter }}>
            <BrandMark size={168} />
          </div>
          <div
            style={{
              zIndex: 2,
              fontFamily: newsreader.fontFamily,
              fontSize: 94,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: "#FFFFFF",
              textAlign: "center",
              lineHeight: 1.08,
              opacity: beatEnter,
              transform: `translateY(${interpolate(beatEnter, [0, 1], [36, 0])}px)`,
            }}
          >
            My LinkedIn Wand
          </div>
          <div
            style={{
              zIndex: 2,
              fontSize: 32,
              color: "rgba(255,255,255,0.72)",
              opacity: beatEnter,
            }}
          >
            Open. Intuitive. Free.
          </div>
        </div>
      )}

      <SentenceCaption text={sent.text} dark={isReveal} localFrame={localFrame} variantIdx={idx} />
    </SceneShell>
  );
};

/* ── Product Walkthrough Scene (ROI Zoomed Screenshots + Unique Anims) ───── */
const WalkthroughScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const { idx, sent, localFrame, durFrames } = useSentence(scene);
  const { fps } = useVideoConfig();
  const cfg = SCENE_STYLE[scene.id] ?? { textAnim: "rise", transition: "crossfade" };
  const h = HEADLINES[scene.id];
  const shots = SHOTS[scene.id] ?? [];
  const shot = shots[Math.min(idx, shots.length - 1)];

  const enter = spring({ frame: Math.max(0, localFrame), fps, config: { damping: 18, stiffness: 100 } });
  const progress = interpolate(localFrame, [0, durFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle unique entrance per shot
  const shotTrans =
    idx % 3 === 1
      ? `translateX(${interpolate(enter, [0, 1], [64, 0])}px)`
      : idx % 3 === 2
        ? `scale(${interpolate(enter, [0, 1], [0.93, 1])})`
        : `translateY(${interpolate(enter, [0, 1], [48, 0])}px)`;

  return (
    <SceneShell transition={cfg.transition} bg={C.canvas}>
      <ProgressBar scene={scene} />
      {h && <AnimatedHeadline kicker={h.kicker} title={h.title} sub={h.sub} anim={cfg.textAnim} />}

      {shot && (
        <div
          key={`${scene.id}-${idx}`}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            paddingTop: shot.variant === "phone" ? 26 : 44,
            opacity: enter,
            transform: shotTrans,
          }}
        >
          {shot.tag && <ShotTag label={shot.tag} localFrame={localFrame} />}
          {shot.variant === "phone" ? (
            <PhoneShot shot={shot} progress={progress} />
          ) : (
            <FocusShot shot={shot} progress={progress} />
          )}
        </div>
      )}

      <SentenceCaption text={sent.text} localFrame={localFrame} variantIdx={idx} />
    </SceneShell>
  );
};

/* ── Dark Closing Scene ─────────────────────────────────────────────────── */
const CloseScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { idx, sent, localFrame } = useSentence(scene);
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 85 } });
  const glow = 0.28 + Math.sin((frame / fps) * 1.6) * 0.08;
  const bounce = Math.sin((frame / fps) * 3.8) * 6;
  return (
    <SceneShell transition="crossfade" bg={C.darkBg}>
      <div
        style={{
          position: "absolute",
          width: 980,
          height: 980,
          borderRadius: "50%",
          top: "50%",
          left: "50%",
          background: `radial-gradient(circle, rgba(10,102,194,${glow}) 0%, rgba(10,102,194,0) 68%)`,
          transform: `translate(-50%, -50%) translateY(${Math.sin((frame / fps) * 0.7) * 30}px)`,
        }}
      />
      <ProgressBar scene={scene} />
      <div
        style={{
          position: "relative",
          zIndex: 10,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
          padding: "0 80px 140px",
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.93, 1])})`,
        }}
      >
        <BrandMark size={160} />
        <div
          style={{
            fontFamily: newsreader.fontFamily,
            fontSize: 98,
            fontWeight: 600,
            letterSpacing: "-0.025em",
            color: "#FFFFFF",
            textAlign: "center",
            lineHeight: 1.08,
          }}
        >
          My LinkedIn Wand
        </div>
        <div style={{ fontSize: 34, color: "rgba(255,255,255,0.75)", textAlign: "center", lineHeight: 1.45, maxWidth: 820 }}>
          Open. Intuitive. Built with taste — and free to use right now.
        </div>
        <div
          style={{
            marginTop: 10,
            padding: "22px 46px",
            borderRadius: 999,
            background: C.accent,
            color: "#FFFFFF",
            fontSize: 34,
            fontWeight: 700,
            boxShadow: "0 20px 50px -12px rgba(10,102,194,0.7)",
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <span>Link in first pinned comment</span>
          <span style={{ display: "inline-block", transform: `translateY(${bounce}px)` }}>↓</span>
        </div>
        <div style={{ fontSize: 25, color: "rgba(255,255,255,0.5)", marginTop: 8 }}>
          Built by Satya Dileep · Public code · Not affiliated with LinkedIn
        </div>
      </div>
      <SentenceCaption text={sent.text} dark localFrame={localFrame} variantIdx={idx} />
    </SceneShell>
  );
};

/* ── Main composition ────────────────────────────────────────────────────── */
export const MobileExplainer: React.FC = () => (
  <AbsoluteFill style={{ background: C.canvas }}>
    <Audio src={staticFile("audio/launch-audio-mobile.mp3")} />
    <Series>
      {TIMELINE.scenes.map((scene) => (
        <Series.Sequence
          key={scene.id}
          durationInFrames={Math.max(1, Math.round(scene.duration * MOBILE_FPS))}
        >
          {scene.id === "gap" ? (
            <GapScene scene={scene} />
          ) : scene.id === "taste" ? (
            <TasteScene scene={scene} />
          ) : scene.id === "close" ? (
            <CloseScene scene={scene} />
          ) : (
            <WalkthroughScene scene={scene} />
          )}
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);
