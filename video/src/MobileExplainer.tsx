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
interface Shot {
  src?: string;
  variant: ShotVariant;
  fromScale?: number;
  toScale?: number;
  origin?: string;
}

const SHOTS: Record<string, Shot[]> = {
  taste: [
    { src: "screenshots/landing.png", variant: "wide", fromScale: 1.0, toScale: 1.07 },
    { src: "screenshots/settings-ai.png", variant: "wide", fromScale: 1.06, toScale: 1.0 },
    { src: "screenshots/landing.png", variant: "wide", fromScale: 1.04, toScale: 1.1, origin: "left center" },
    { src: "screenshots/hero.png", variant: "wide", fromScale: 1.0, toScale: 1.08 },
    { variant: "brand" },
  ],
  write: [
    { src: "screenshots/mobile.png", variant: "phone", fromScale: 1.0, toScale: 1.06 },
    { src: "screenshots/hero.png", variant: "wide", fromScale: 1.02, toScale: 1.1, origin: "left center" },
    { src: "screenshots/mobile.png", variant: "phone", fromScale: 1.06, toScale: 1.0 },
    { src: "screenshots/hero.png", variant: "wide", fromScale: 1.1, toScale: 1.18, origin: "left center" },
  ],
  cards: [
    { src: "screenshots/card.png", variant: "wide", fromScale: 1.0, toScale: 1.08 },
    { src: "screenshots/card.png", variant: "wide", fromScale: 1.12, toScale: 1.2, origin: "center center" },
    { src: "screenshots/card-style.png", variant: "wide", fromScale: 1.0, toScale: 1.09 },
    { src: "screenshots/document.png", variant: "wide", fromScale: 1.02, toScale: 1.1 },
    { src: "screenshots/document.png", variant: "wide", fromScale: 1.1, toScale: 1.18, origin: "center bottom" },
    { src: "screenshots/document.png", variant: "wide", fromScale: 1.16, toScale: 1.1, origin: "center center" },
  ],
  feedback: [
    { src: "screenshots/mobile.png", variant: "phone", fromScale: 1.0, toScale: 1.05 },
    { src: "screenshots/mobile-signed-in.png", variant: "phone", fromScale: 1.05, toScale: 1.0 },
    { src: "screenshots/mobile.png", variant: "phone", fromScale: 1.0, toScale: 1.05 },
    { src: "screenshots/ai-menu.png", variant: "wide", fromScale: 1.0, toScale: 1.08, origin: "center top" },
    { src: "screenshots/ai-menu.png", variant: "wide", fromScale: 1.1, toScale: 1.2, origin: "center top" },
    { src: "screenshots/ai-menu.png", variant: "wide", fromScale: 1.18, toScale: 1.12, origin: "center bottom" },
  ],
  open: [
    { src: "screenshots/landing.png", variant: "wide", fromScale: 1.03, toScale: 1.09 },
    { src: "screenshots/mobile.png", variant: "phone", fromScale: 1.0, toScale: 1.06 },
    { src: "screenshots/mobile-signed-in.png", variant: "phone", fromScale: 1.0, toScale: 1.06 },
    { src: "screenshots/calendar.png", variant: "wide", fromScale: 1.0, toScale: 1.09 },
    { src: "screenshots/save-draft.png", variant: "wide", fromScale: 1.05, toScale: 1.12, origin: "center top" },
    { src: "screenshots/drafts.png", variant: "wide", fromScale: 1.0, toScale: 1.08 },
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

/* ── Media shots ─────────────────────────────────────────────────────────── */
const PhoneShot: React.FC<{ shot: Shot; progress: number }> = ({ shot, progress }) => (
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
  </div>
);

const WideShot: React.FC<{ shot: Shot; progress: number }> = ({ shot, progress }) => (
  <div
    style={{
      width: 952,
      height: 920,
      borderRadius: 48,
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
        <PhoneShot shot={shot} progress={progress} />
      ) : shot.variant === "brand" ? (
        <BrandShot />
      ) : (
        <WideShot shot={shot} progress={progress} />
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
  const chips = ["Cluttered dashboards", "Login walls", "Subscriptions", "No visual preview"];
  return (
    <AbsoluteFill
      style={{
        background: C.canvas,
        opacity: fadeEnvelope(frame, durationInFrames),
        fontFamily: inter.fontFamily,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ProgressBar scene={scene} />
      <div
        style={{
          textAlign: "center",
          padding: "0 84px",
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 44 }}>
          <BrandMark size={104} />
        </div>
        <div
          style={{
            fontFamily: newsreader.fontFamily,
            fontSize: 92,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: "-0.025em",
            color: C.ink,
          }}
        >
          Creating LinkedIn posts is a pain…
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 18,
            marginTop: 56,
            maxWidth: 880,
          }}
        >
          {chips.map((chip, i) => {
            const p = spring({ frame: Math.max(0, frame - 14 - i * 10), fps, config: { damping: 18, stiffness: 85 } });
            return (
              <div
                key={chip}
                style={{
                  opacity: p * 0.85,
                  transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})`,
                  padding: "16px 30px",
                  borderRadius: 999,
                  background: C.surface,
                  border: `2px solid ${C.line}`,
                  color: C.muted,
                  fontSize: 30,
                  fontWeight: 500,
                  textDecoration: "line-through",
                }}
              >
                {chip}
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
  return (
    <AbsoluteFill
      style={{
        background: C.darkBg,
        opacity: fadeEnvelope(frame, durationInFrames, 18),
        fontFamily: inter.fontFamily,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ProgressBar scene={scene} />
      <div
        style={{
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
            padding: "22px 44px",
            borderRadius: 999,
            background: C.accent,
            color: "#FFFFFF",
            fontSize: 34,
            fontWeight: 700,
            boxShadow: "0 20px 44px -14px rgba(10,102,194,0.55)",
          }}
        >
          Link in first pinned comment ↓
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
