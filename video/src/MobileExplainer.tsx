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

/* Timing comes from scripts/build_vo.py (sentence-level cuts of the raw voice
 * recording, pauses compressed). Rebuild audio first, then render:
 *   py -3 scripts/build_vo.py && py -3 scripts/build_mix.py
 *   copy public/audio/launch-audio.mp3 public/audio/launch-audio-mobile.mp3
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
  darkBg: "#0D0F12",
};

/* ── Shot direction, keyed by narration scene + sentence index ──────────── */
type ShotVariant = "phone" | "wide" | "brand";
interface Callout {
  label: string;
  /** Percentage position inside the shot frame (0–100) */
  x: number;
  y: number;
  /** Optional dot direction relative to pill */
  side?: "left" | "right" | "top" | "bottom";
  /** Delay in frames after sentence begins */
  delay?: number;
}
interface Shot {
  src?: string;
  variant: ShotVariant;
  fromScale?: number;
  toScale?: number;
  origin?: string;
  callouts?: Callout[];
}

const SHOTS: Record<string, Shot[]> = {
  taste: [
    {
      src: "screenshots/landing.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.06,
      callouts: [{ label: "No clutter · Start free", x: 50, y: 58, side: "top", delay: 18 }],
    },
    {
      src: "screenshots/settings-ai.png",
      variant: "wide",
      fromScale: 1.05,
      toScale: 1.0,
      callouts: [{ label: "Zero forced paywalls", x: 52, y: 34, side: "bottom", delay: 12 }],
    },
    {
      src: "screenshots/landing.png",
      variant: "wide",
      fromScale: 1.04,
      toScale: 1.09,
      origin: "left center",
      callouts: [{ label: "Calm, open & intuitive", x: 48, y: 40, side: "bottom", delay: 12 }],
    },
    {
      src: "screenshots/hero.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.07,
      callouts: [{ label: "Write + live preview side by side", x: 50, y: 34, side: "bottom", delay: 10 }],
    },
    { variant: "brand" },
  ],
  write: [
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      fromScale: 1.0,
      toScale: 1.05,
      callouts: [{ label: "Simple, focused loop", x: 50, y: 12, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/hero.png",
      variant: "wide",
      fromScale: 1.02,
      toScale: 1.08,
      origin: "left center",
      callouts: [
        { label: "Write here", x: 24, y: 20, side: "top", delay: 8 },
        { label: "Live feed preview", x: 66, y: 78, side: "bottom", delay: 28 },
      ],
    },
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      fromScale: 1.05,
      toScale: 1.0,
      callouts: [{ label: "Desktop | Mobile toggle", x: 50, y: 16, side: "bottom", delay: 12 }],
    },
    {
      src: "screenshots/hero.png",
      variant: "wide",
      fromScale: 1.05,
      toScale: 1.12,
      origin: "left center",
      callouts: [{ label: "Bold & bullets survive paste", x: 28, y: 78, side: "bottom", delay: 10 }],
    },
  ],
  cards: [
    {
      src: "screenshots/card.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.06,
      callouts: [{ label: "Turn ideas into clean images", x: 62, y: 18, side: "top", delay: 14 }],
    },
    {
      src: "screenshots/card.png",
      variant: "wide",
      fromScale: 1.06,
      toScale: 1.12,
      origin: "center center",
      callouts: [{ label: "Seamless formatting", x: 30, y: 80, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/card-style.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.07,
      callouts: [{ label: "Themes · Ratio · Colors", x: 32, y: 80, side: "bottom", delay: 12 }],
    },
    {
      src: "screenshots/document.png",
      variant: "wide",
      fromScale: 1.02,
      toScale: 1.07,
      callouts: [{ label: "Carousel PDF preview", x: 54, y: 18, side: "top", delay: 12 }],
    },
    {
      src: "screenshots/document.png",
      variant: "wide",
      fromScale: 1.06,
      toScale: 1.12,
      origin: "center bottom",
      callouts: [{ label: "Attach PDFs or images", x: 36, y: 80, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/document.png",
      variant: "wide",
      fromScale: 1.1,
      toScale: 1.05,
      origin: "center center",
      callouts: [{ label: "See it before you post", x: 54, y: 80, side: "bottom", delay: 10 }],
    },
  ],
  feedback: [
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      fromScale: 1.0,
      toScale: 1.04,
      callouts: [{ label: "Get a third eye", x: 50, y: 12, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/mobile-signed-in.png",
      variant: "phone",
      fromScale: 1.04,
      toScale: 1.0,
      callouts: [{ label: "Share preview link", x: 50, y: 12, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      fromScale: 1.0,
      toScale: 1.04,
      callouts: [{ label: "No login for your friend", x: 50, y: 12, side: "bottom", delay: 8 }],
    },
    {
      src: "screenshots/ai-menu.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.06,
      origin: "center top",
      callouts: [{ label: "AI assist menu", x: 22, y: 18, side: "top", delay: 10 }],
    },
    {
      src: "screenshots/ai-menu.png",
      variant: "wide",
      fromScale: 1.05,
      toScale: 1.12,
      origin: "left top",
      callouts: [{ label: "Format · Hook · De-fluff", x: 24, y: 80, side: "bottom", delay: 8 }],
    },
    {
      src: "screenshots/ai-menu.png",
      variant: "wide",
      fromScale: 1.08,
      toScale: 1.04,
      origin: "center bottom",
      callouts: [{ label: "Approve before & after", x: 54, y: 80, side: "bottom", delay: 10 }],
    },
  ],
  open: [
    {
      src: "screenshots/landing.png",
      variant: "wide",
      fromScale: 1.02,
      toScale: 1.07,
      callouts: [{ label: "Open for everyone", x: 50, y: 34, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/mobile.png",
      variant: "phone",
      fromScale: 1.0,
      toScale: 1.05,
      callouts: [{ label: "Zero account required", x: 50, y: 12, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/mobile-signed-in.png",
      variant: "phone",
      fromScale: 1.0,
      toScale: 1.05,
      callouts: [{ label: "Free AI + Drafts 3", x: 64, y: 14, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/calendar.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.08,
      callouts: [{ label: "Target dates on Calendar", x: 76, y: 46, side: "top", delay: 12 }],
    },
    {
      src: "screenshots/save-draft.png",
      variant: "wide",
      fromScale: 1.04,
      toScale: 1.1,
      origin: "center center",
      callouts: [{ label: "Title auto-filled + date", x: 50, y: 38, side: "bottom", delay: 10 }],
    },
    {
      src: "screenshots/drafts.png",
      variant: "wide",
      fromScale: 1.0,
      toScale: 1.07,
      callouts: [{ label: "Draft · Polish · Go live", x: 76, y: 50, side: "top", delay: 12 }],
    },
  ],
};

const HEADLINES: Record<string, { kicker: string; title: string; sub?: string }> = {
  taste: {
    kicker: "Why I built it",
    title: "Open. Intuitive.\nBuilt with taste.",
    sub: "Calm, visual, and effortless to think inside.",
  },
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
    sub: "Share a link. Get a nudge. Nothing changes until you approve.",
  },
  open: {
    kicker: "Open for everyone",
    title: "Free core.\nHonest sign-in.",
    sub: "Zero account to write, preview, and share.",
  },
};

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const fadeEnvelope = (frame: number, durationInFrames: number, pad = 14) =>
  Math.min(
    interpolate(frame, [0, pad], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [Math.max(0, durationInFrames - pad), durationInFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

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

const SentenceCaption: React.FC<{ text: string; dark?: boolean; localFrame: number }> = ({
  text,
  dark,
  localFrame,
}) => {
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, localFrame - 2), fps, config: { damping: 22, stiffness: 130 } });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 150,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        padding: "0 64px",
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [22, 0])}px)`,
        zIndex: 30,
      }}
    >
      <div
        style={{
          background: dark ? "rgba(255,255,255,0.96)" : "rgba(17,24,39,0.92)",
          backdropFilter: "blur(12px)",
          color: dark ? C.ink : "#FFFFFF",
          padding: "24px 38px",
          borderRadius: 38,
          fontFamily: inter.fontFamily,
          fontSize: 34,
          fontWeight: 600,
          letterSpacing: "-0.015em",
          lineHeight: 1.28,
          textAlign: "center",
          maxWidth: 940,
          boxShadow: "0 20px 44px -14px rgba(17,24,39,0.4)",
        }}
      >
        {text}
      </div>
    </div>
  );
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

const SceneHeader: React.FC<{ sceneId: string }> = ({ sceneId }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 100 } });
  const h = HEADLINES[sceneId];
  if (!h) return null;
  return (
    <div
      style={{
        textAlign: "center",
        padding: "104px 72px 0",
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [26, 0])}px)`,
      }}
    >
      <div
        style={{
          fontFamily: inter.fontFamily,
          fontSize: 27,
          fontWeight: 700,
          letterSpacing: "0.22em",
          textTransform: "uppercase",
          color: C.accent,
          marginBottom: 22,
        }}
      >
        {h.kicker}
      </div>
      <div
        style={{
          fontFamily: newsreader.fontFamily,
          fontSize: 72,
          fontWeight: 600,
          lineHeight: 1.08,
          letterSpacing: "-0.025em",
          color: C.ink,
          whiteSpace: "pre-line",
        }}
      >
        {h.title}
      </div>
      {h.sub ? (
        <div style={{ fontFamily: inter.fontFamily, fontSize: 31, color: C.muted, marginTop: 20, lineHeight: 1.35 }}>
          {h.sub}
        </div>
      ) : null}
    </div>
  );
};

/* ── Animated pointer callout tags ───────────────────────────────────────── */
const CalloutBadge: React.FC<{ callout: Callout; localFrame: number }> = ({ callout, localFrame }) => {
  const { fps } = useVideoConfig();
  const delay = callout.delay ?? 10;
  const f = Math.max(0, localFrame - delay);
  const enter = spring({ frame: f, fps, config: { damping: 16, stiffness: 130 } });
  const pulse = (Math.sin((localFrame / fps) * Math.PI * 2.4) + 1) / 2;
  const side = callout.side ?? "bottom";
  const offset =
    side === "top"
      ? "translate(-50%, -100%)"
      : side === "left"
        ? "translate(-100%, -50%)"
        : side === "right"
          ? "translate(0%, -50%)"
          : "translate(-50%, 0%)";

  const pillMargin =
    side === "top"
      ? { marginBottom: 14 }
      : side === "left"
        ? { marginRight: 14 }
        : side === "right"
          ? { marginLeft: 14 }
          : { marginTop: 14 };

  const flexDir =
    side === "top"
      ? "column-reverse"
      : side === "left"
        ? "row-reverse"
        : side === "right"
          ? "row"
          : "column";

  return (
    <div
      style={{
        position: "absolute",
        left: `${callout.x}%`,
        top: `${callout.y}%`,
        transform: `${offset} scale(${interpolate(enter, [0, 1], [0.84, 1])})`,
        opacity: enter,
        display: "flex",
        flexDirection: flexDir as React.CSSProperties["flexDirection"],
        alignItems: "center",
        zIndex: 20,
        pointerEvents: "none",
      }}
    >
      {/* pulsing target dot */}
      <div style={{ position: "relative", width: 22, height: 22, flexShrink: 0 }}>
        <div
          style={{
            position: "absolute",
            inset: -8 - pulse * 10,
            borderRadius: "50%",
            border: `3px solid ${C.accent}`,
            opacity: 0.55 - pulse * 0.4,
          }}
        />
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: "50%",
            background: C.accent,
            border: "4px solid #FFFFFF",
            boxShadow: "0 4px 14px rgba(10,102,194,0.45)",
          }}
        />
      </div>
      {/* crisp label pill */}
      <div
        style={{
          ...pillMargin,
          background: "rgba(17,24,39,0.92)",
          color: "#FFFFFF",
          padding: "12px 22px",
          borderRadius: 999,
          fontFamily: inter.fontFamily,
          fontSize: 25,
          fontWeight: 700,
          letterSpacing: "-0.01em",
          whiteSpace: "nowrap",
          border: "1.5px solid rgba(255,255,255,0.18)",
          boxShadow: "0 14px 30px -10px rgba(17,24,39,0.45)",
        }}
      >
        {callout.label}
      </div>
    </div>
  );
};

/* ── Media shots ─────────────────────────────────────────────────────────── */
const PhoneShot: React.FC<{ shot: Shot; progress: number; localFrame: number }> = ({ shot, progress, localFrame }) => (
  <div
    style={{
      width: 640,
      height: 1320,
      borderRadius: 84,
      overflow: "hidden",
      background: C.surface,
      border: "3px solid #111827",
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
        objectPosition: "top center",
        transform: `scale(${interpolate(progress, [0, 1], [shot.fromScale ?? 1, shot.toScale ?? 1.07])})`,
        transformOrigin: shot.origin ?? "center top",
        display: "block",
      }}
    />
    {(shot.callouts ?? []).map((c, i) => (
      <CalloutBadge key={`${c.label}-${i}`} callout={c} localFrame={localFrame} />
    ))}
  </div>
);

const WideShot: React.FC<{ shot: Shot; progress: number; localFrame: number }> = ({ shot, progress, localFrame }) => (
  <div
    style={{
      width: 960,
      height: 790,
      borderRadius: 40,
      overflow: "hidden",
      background: C.surface,
      border: `2px solid ${C.line}`,
      boxShadow: "0 44px 90px -28px rgba(17,24,39,0.28)",
      position: "relative",
    }}
  >
    {/* blurred fill + contain: QA showed cover-crops amputate headline words */}
    <Img
      src={staticFile(shot.src!)}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        filter: "blur(42px) brightness(0.9)",
        transform: "scale(1.35)",
        display: "block",
      }}
    />
    <Img
      src={staticFile(shot.src!)}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "contain",
        objectPosition: "center center",
        transform: `scale(${interpolate(progress, [0, 1], [shot.fromScale ?? 1, shot.toScale ?? 1.07])})`,
        transformOrigin: "center center",
        display: "block",
      }}
    />
    {(shot.callouts ?? []).map((c, i) => (
      <CalloutBadge key={`${c.label}-${i}`} callout={c} localFrame={localFrame} />
    ))}
  </div>
);

const BrandShot: React.FC = () => (
  <div
    style={{
      width: 952,
      height: 1240,
      borderRadius: 48,
      background: C.darkBg,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 36,
      boxShadow: "0 44px 90px -28px rgba(17,24,39,0.4)",
    }}
  >
    <BrandMark size={150} />
    <div
      style={{
        fontFamily: newsreader.fontFamily,
        fontSize: 86,
        fontWeight: 600,
        letterSpacing: "-0.025em",
        color: "#FFFFFF",
        textAlign: "center",
        lineHeight: 1.1,
        padding: "0 80px",
      }}
    >
      My LinkedIn Wand
    </div>
    <div style={{ fontFamily: inter.fontFamily, fontSize: 32, color: "rgba(255,255,255,0.7)" }}>
      Open. Intuitive. Free.
    </div>
  </div>
);

const ShotStage: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const { idx, localFrame, durFrames } = useSentence(scene);
  const { fps } = useVideoConfig();
  const shots = SHOTS[scene.id] ?? [];
  const shot = shots[Math.min(idx, shots.length - 1)];
  const enter = spring({ frame: Math.max(0, localFrame), fps, config: { damping: 20, stiffness: 90 } });
  const progress = interpolate(localFrame, [0, durFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (!shot) return null;
  return (
    <div
      key={`${scene.id}-${idx}`}
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: shot.variant === "wide" ? 170 : 44,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [54, 0])}px) scale(${interpolate(enter, [0, 1], [0.97, 1])})`,
      }}
    >
      {shot.variant === "phone" ? (
        <PhoneShot shot={shot} progress={progress} localFrame={localFrame} />
      ) : shot.variant === "brand" ? (
        <BrandShot />
      ) : (
        <WideShot shot={shot} progress={progress} localFrame={localFrame} />
      )}
    </div>
  );
};

/* ── Scenes ──────────────────────────────────────────────────────────────── */
const GapScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { sent, localFrame } = useSentence(scene);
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
    { label: "No live preview", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
    { label: "Login walls", color: "#B45309", bg: "#FFFBEB", border: "#FDE68A" },
    { label: "$$ Subscriptions", color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
    { label: "Cluttered UI", color: "#475569", bg: "#F8FAFC", border: "#CBD5E1" },
  ];

  return (
    <AbsoluteFill
      style={{
        background: C.canvas,
        opacity: fadeEnvelope(frame, durationInFrames),
        fontFamily: inter.fontFamily,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Subtle architectural dot grid background */}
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
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "0 72px",
          marginTop: -60,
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
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 34 }}>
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
              maxWidth: 900,
            }}
          >
            Creating LinkedIn posts
            <br />
            <span style={{ color: C.accent }}>is a pain…</span>
          </div>
        </div>

        {/* Animated mock "raw post box" illustration */}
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
          {/* mock toolbar bar */}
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
                color: "#DC2626",
                background: "#FEF2F2",
                border: "1.5px solid #FECACA",
                padding: "6px 16px",
                borderRadius: 999,
              }}
            >
              No preview
            </div>
          </div>

          {/* live typing area */}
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

        {/* Floating struck-through pain pills */}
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

      <SentenceCaption text={sent.text} localFrame={localFrame} />
    </AbsoluteFill>
  );
};

const CloseScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { sent, localFrame } = useSentence(scene);
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 85 } });
  const glow = 0.28 + Math.sin((frame / fps) * 1.6) * 0.08;
  const bounce = Math.sin((frame / fps) * 3.8) * 6;
  return (
    <AbsoluteFill
      style={{
        background: C.darkBg,
        opacity: fadeEnvelope(frame, durationInFrames, 18),
        fontFamily: inter.fontFamily,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Subtle breathing ambient blue glow */}
      <div
        style={{
          position: "absolute",
          width: 980,
          height: 980,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(10,102,194,${glow}) 0%, rgba(10,102,194,0) 68%)`,
          transform: `translateY(${Math.sin((frame / fps) * 0.7) * 30}px)`,
        }}
      />
      <ProgressBar scene={scene} />
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 40,
          padding: "0 80px",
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
      <SentenceCaption text={sent.text} dark localFrame={localFrame} />
    </AbsoluteFill>
  );
};

const StandardScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { sent, localFrame } = useSentence(scene);
  return (
    <AbsoluteFill
      style={{
        background: C.canvas,
        opacity: fadeEnvelope(frame, durationInFrames),
        fontFamily: inter.fontFamily,
      }}
    >
      <ProgressBar scene={scene} />
      <SceneHeader sceneId={scene.id} />
      <ShotStage scene={scene} />
      <SentenceCaption text={sent.text} localFrame={localFrame} />
    </AbsoluteFill>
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
          ) : scene.id === "close" ? (
            <CloseScene scene={scene} />
          ) : (
            <StandardScene scene={scene} />
          )}
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);
