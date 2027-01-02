import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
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

/* Horizontal (1920×1080) primary launch film. Timing/captions come from
 * scripts/build_vo.py via src/data/timeline.json — rebuild audio, then:
 *   py -3 scripts/build_vo.py && py -3 scripts/build_mix.py
 *   copy public/audio/launch-audio.mp3 public/audio/launch-audio-horizontal.mp3
 *   npm run render:horizontal
 */
interface SentenceTiming { i: number; text: string; start: number; end: number }
interface SceneTiming { id: string; index: number; start: number; duration: number; end: number; sentences: SentenceTiming[] }
interface TimelineData { fps: number; sampleRate: number; total: number; scenes: SceneTiming[] }

const TIMELINE = timelineJson as unknown as TimelineData;
export const H_FPS = 30;
export const H_WIDTH = 1920;
export const H_HEIGHT = 1080;
export const H_DURATION_FRAMES = Math.round(TIMELINE.total * H_FPS);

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
  gold: "#F5B301",
  red: "#E5484D",
  darkBg: "#0D0F12",
};

/* ── Shot direction ──────────────────────────────────────────────────────── */
type IlloKind = "loop" | "cardmorph" | "eye" | "unlock";
type ShotVariant = "shot" | "phone" | "illo" | "brand";
interface Shot {
  src?: string;
  variant: ShotVariant;
  illo?: IlloKind;
  fromScale?: number;
  toScale?: number;
  fromPos?: [number, number];
  toPos?: [number, number];
}

const SHOTS: Record<string, Shot[]> = {
  write: [
    { variant: "illo", illo: "loop" },
    { src: "screenshots/hero.png", variant: "shot", fromScale: 1.12, toScale: 1.22, fromPos: [22, 30], toPos: [55, 30] },
    { src: "screenshots/mobile.png", variant: "phone" },
    { src: "screenshots/hero.png", variant: "shot", fromScale: 1.45, toScale: 1.6, fromPos: [18, 35], toPos: [24, 40] },
  ],
  cards: [
    { variant: "illo", illo: "cardmorph" },
    { src: "screenshots/card.png", variant: "shot", fromScale: 1.25, toScale: 1.45, fromPos: [62, 45], toPos: [58, 50] },
    { src: "screenshots/card-style.png", variant: "shot", fromScale: 1.1, toScale: 1.3, fromPos: [22, 45], toPos: [30, 55] },
    { src: "screenshots/document.png", variant: "shot", fromScale: 1.15, toScale: 1.3, fromPos: [68, 30], toPos: [62, 42] },
    { src: "screenshots/document.png", variant: "shot", fromScale: 1.35, toScale: 1.5, fromPos: [65, 55], toPos: [60, 65] },
    { src: "screenshots/document.png", variant: "shot", fromScale: 1.2, toScale: 1.1, fromPos: [55, 45], toPos: [60, 45] },
  ],
  feedback: [
    { variant: "illo", illo: "eye" },
    { src: "screenshots/mobile-signed-in.png", variant: "phone" },
    { src: "screenshots/mobile.png", variant: "phone" },
    { src: "screenshots/ai-menu.png", variant: "shot", fromScale: 1.2, toScale: 1.45, fromPos: [16, 35], toPos: [20, 42] },
    { src: "screenshots/ai-menu.png", variant: "shot", fromScale: 1.45, toScale: 1.6, fromPos: [16, 32], toPos: [18, 40] },
    { src: "screenshots/settings-ai.png", variant: "shot", fromScale: 1.3, toScale: 1.15, fromPos: [50, 30], toPos: [50, 38] },
  ],
  open: [
    { variant: "illo", illo: "unlock" },
    { src: "screenshots/mobile.png", variant: "phone" },
    { src: "screenshots/mobile-signed-in.png", variant: "phone" },
    { src: "screenshots/calendar.png", variant: "shot", fromScale: 1.15, toScale: 1.4, fromPos: [80, 40], toPos: [74, 48] },
    { src: "screenshots/save-draft.png", variant: "shot", fromScale: 1.25, toScale: 1.4, fromPos: [50, 45], toPos: [50, 52] },
    { src: "screenshots/drafts.png", variant: "shot", fromScale: 1.1, toScale: 1.25, fromPos: [50, 40], toPos: [54, 48] },
  ],
};

const HEADLINES: Record<string, { kicker: string; title: string }> = {
  write: { kicker: "The core loop", title: "Write. Visualize.\nPost with confidence." },
  cards: { kicker: "Image cards & carousels", title: "Skip the long\ntext post entirely." },
  feedback: { kicker: "Feedback & AI", title: "A third eye,\nbefore you post." },
  open: { kicker: "Open for everyone", title: "Free core.\nHonest sign-in." },
};

const BULLETS: Record<string, string[]> = {
  taste: ["Other platforms exist", "Sign-in & subscription walls", "Built with my own taste", "Calm, visual, effortless", "My LinkedIn Wand"],
  write: ["It starts with a core loop", "Write left · see it right", "Desktop or mobile", "Formatting survives paste"],
  cards: ["Image Card studio", "Seamless formatting", "Themes, format, visualize", "Document carousel tab", "PDFs become carousels", "See it before you post"],
  feedback: ["A third eye?", "Share a preview link", "No login for reviewers", "A creative nudge", "AI helpers throughout", "Nothing changes until you approve"],
  open: ["Open for everyone", "Zero-account core", "Sign-in only for sync", "Drafts + calendar", "Save · perfect · go live", ""],
};

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const fadeEnvelope = (frame: number, durationInFrames: number, pad = 14) =>
  Math.min(
    interpolate(frame, [0, pad], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [Math.max(0, durationInFrames - pad), durationInFrames], [1, 0], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp",
    }),
  );

const useSentence = (scene: SceneTiming) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let idx = scene.sentences.length - 1;
  for (let i = 0; i < scene.sentences.length; i++) {
    if (t < scene.sentences[i].end) { idx = i; break; }
  }
  const sent = scene.sentences[idx];
  const localFrame = frame - Math.round(sent.start * fps);
  const durFrames = Math.max(1, Math.round((sent.end - sent.start) * fps));
  return { idx, sent, localFrame, durFrames, t };
};

const PopWords: React.FC<{ text: string; size: number; color?: string; delayBase?: number }> = ({
  text, size, color = C.ink, delayBase = 4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let w = 0;
  return (
    <div style={{ fontFamily: newsreader.fontFamily, fontSize: size, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.025em", color, whiteSpace: "pre-line" }}>
      {text.split("\n").map((line, li) => (
        <div key={li}>
          {line.split(" ").map((word, wi) => {
            const myIndex = w++;
            const p = spring({ frame: Math.max(0, frame - delayBase - myIndex * 5), fps, config: { damping: 15, stiffness: 160 } });
            return (
              <span key={wi} style={{
                display: "inline-block",
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${interpolate(p, [0, 1], [0.7, 1])}) rotate(${interpolate(p, [0, 1], [-4, 0])}deg)`,
                marginRight: "0.28em",
              }}>
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const SentenceCaption: React.FC<{ text: string; dark?: boolean; localFrame: number }> = ({ text, dark, localFrame }) => {
  const { fps } = useVideoConfig();
  const enter = spring({ frame: Math.max(0, localFrame - 2), fps, config: { damping: 22, stiffness: 130 } });
  return (
    <div style={{
      position: "absolute", bottom: 36, left: 0, right: 0, display: "flex", justifyContent: "center",
      padding: "0 120px", opacity: enter, zIndex: 30,
      transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)`,
    }}>
      <div style={{
        background: dark ? "rgba(255,255,255,0.96)" : "rgba(17,24,39,0.92)",
        backdropFilter: "blur(12px)", color: dark ? C.ink : "#FFFFFF",
        padding: "18px 34px", borderRadius: 999, fontFamily: inter.fontFamily,
        fontSize: 30, fontWeight: 600, letterSpacing: "-0.015em", lineHeight: 1.25,
        textAlign: "center", maxWidth: 1400, boxShadow: "0 18px 40px -14px rgba(17,24,39,0.4)",
      }}>
        {text}
      </div>
    </div>
  );
};

const ProgressBar: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pct = Math.min(1, (scene.start + frame / fps) / TIMELINE.total);
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 8, background: "rgba(17,24,39,0.08)", zIndex: 40 }}>
      <div style={{ width: `${pct * 100}%`, height: "100%", background: C.accent }} />
    </div>
  );
};

const BulletStack: React.FC<{ sceneId: string; idx: number }> = ({ sceneId, idx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = (BULLETS[sceneId] ?? []).filter(Boolean);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 44 }}>
      {items.map((item, i) => {
        const active = i === idx;
        const shown = i <= idx;
        const p = spring({ frame: Math.max(0, frame - 30 - i * 18), fps, config: { damping: 18, stiffness: 120 } });
        if (!shown) return null;
        return (
          <div key={item} style={{
            display: "flex", alignItems: "center", gap: 14,
            opacity: interpolate(p, [0, 1], [0, active ? 1 : 0.55]),
            transform: `translateX(${interpolate(p, [0, 1], [-28, 0])}px) scale(${interpolate(p, [0, 1], [0.9, 1])})`,
            fontFamily: inter.fontFamily, fontSize: 27, fontWeight: active ? 700 : 500,
            color: active ? C.ink : C.muted,
          }}>
            <span style={{
              width: 30, height: 30, borderRadius: 999, flexShrink: 0,
              background: active ? C.accent : "rgba(17,24,39,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#FFF", fontSize: 17,
            }}>
              {active ? "✓" : ""}
            </span>
            {item}
          </div>
        );
      })}
    </div>
  );
};

/* ── Small SVG icons / sparkles ──────────────────────────────────────────── */
const Star4: React.FC<{ size: number; color: string; style?: React.CSSProperties }> = ({ size, color, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <path d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" fill={color} />
  </svg>
);

const PenIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1z" stroke={C.accent} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M14.5 6.5l3 3" stroke={C.accent} strokeWidth="1.8" />
  </svg>
);

const EyeIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" stroke={C.accent} strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3.2" fill={C.accent} />
  </svg>
);

/* ── Motion-graphic illustrations (first sentence of each standard scene) ── */
const LoopIllo: React.FC<{ localFrame: number; durFrames: number }> = ({ localFrame }) => {
  const frame = useCurrentFrame();
  const node = (delay: number, icon: React.ReactNode, label: string, accent: boolean) => {
    const p = spring({ frame: Math.max(0, localFrame - delay), fps: 30, config: { damping: 14, stiffness: 140 } });
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})` }}>
        <div style={{
          width: 190, height: 190, borderRadius: 999, background: C.surface,
          border: `4px solid ${accent ? C.accent : C.line}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 24px 48px -18px rgba(17,24,39,0.25)",
        }}>{icon}</div>
        <div style={{ fontFamily: inter.fontFamily, fontSize: 30, fontWeight: 700, color: C.ink }}>{label}</div>
      </div>
    );
  };
  return (
    <div style={{ position: "relative", width: 1030, height: 650, display: "flex", alignItems: "center", justifyContent: "center", gap: 300 }}>
      <svg width="760" height="420" viewBox="0 0 760 420" style={{ position: "absolute", left: 200, top: 120 }}>
        <g style={{ transform: `rotate(${(frame * 1.4) % 360}deg)`, transformOrigin: "380px 210px" }}>
          <ellipse cx="380" cy="210" rx="340" ry="150" fill="none" stroke={C.accent} strokeWidth="4" strokeDasharray="14 14" opacity="0.55" />
        </g>
        <path d="M270 96 l26 -6 -8 26" fill="none" stroke={C.accent} strokeWidth="6" strokeLinecap="round" />
        <path d="M490 324 l-26 6 8 -26" fill="none" stroke={C.accent} strokeWidth="6" strokeLinecap="round" />
      </svg>
      {node(6, <PenIcon size={84} />, "Write", true)}
      {node(26, <EyeIcon size={92} />, "Visualize", false)}
    </div>
  );
};

const CardMorphIllo: React.FC<{ localFrame: number; durFrames: number }> = ({ localFrame, durFrames }) => {
  const { fps } = useVideoConfig();
  const p = interpolate(localFrame, [0, durFrames * 0.55], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cardIn = spring({ frame: Math.max(0, localFrame - durFrames * 0.4), fps, config: { damping: 16, stiffness: 120 } });
  const lineW = [430, 380, 450, 330, 400];
  return (
    <div style={{ position: "relative", width: 1030, height: 650, display: "flex", alignItems: "center", justifyContent: "center", gap: 90 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, transform: `translateX(${p * 120}px)`, opacity: 1 - p * 0.35 }}>
        <div style={{ fontFamily: inter.fontFamily, fontSize: 26, fontWeight: 700, letterSpacing: "0.18em", color: C.subtle }}>YOUR TEXT</div>
        {lineW.map((w, i) => (
          <div key={i} style={{ width: w, height: 26, borderRadius: 999, background: "#B9C9DA", transform: `scaleX(${1 - p * 0.25})`, transformOrigin: "left center" }} />
        ))}
      </div>
      <div style={{
        width: 480, height: 560, borderRadius: 28, background: "linear-gradient(150deg,#16283F,#0A66C2)",
        boxShadow: "0 36px 70px -24px rgba(10,102,194,0.5)", padding: 44,
        opacity: cardIn, transform: `scale(${interpolate(cardIn, [0, 1], [0.7, 1])}) rotate(${interpolate(cardIn, [0, 1], [-5, 0])}deg)`,
      }}>
        <div style={{ fontFamily: newsreader.fontFamily, fontSize: 44, fontWeight: 600, color: "#FFF", lineHeight: 1.15 }}>Your catchy title here</div>
        <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 14 }}>
          {[340, 300, 360, 240].map((w, i) => (
            <div key={i} style={{ width: w, height: 18, borderRadius: 999, background: "rgba(255,255,255,0.55)" }} />
          ))}
        </div>
        <div style={{ marginTop: 34, fontFamily: inter.fontFamily, fontSize: 24, color: "rgba(255,255,255,0.75)" }}>One sharp insight</div>
      </div>
    </div>
  );
};

const EyeIllo: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = spring({ frame: Math.max(0, localFrame - 30), fps, config: { damping: 13, stiffness: 150 } });
  const phase = frame % 130;
  const lid = interpolate(phase, [112, 120, 128], [0, 120, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lookX = interpolate(localFrame, [0, 90], [-16, 22], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "relative", width: 1030, height: 650, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: 620, height: 340, overflow: "hidden" }}>
        <svg width="620" height="340" viewBox="0 0 620 340">
          <path d="M20 170 Q310 -40 600 170 Q310 380 20 170 Z" fill={C.surface} stroke={C.ink} strokeWidth="7" />
          <circle cx={310 + lookX} cy="170" r="92" fill={C.accentSoft} />
          <circle cx={310 + lookX} cy="170" r="54" fill={C.accent} />
          <circle cx={330 + lookX} cy="152" r="17" fill="#FFF" />
        </svg>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: lid, background: C.canvas }} />
      </div>
      <div style={{
        position: "absolute", top: 90, right: 120, background: C.ink, color: "#FFF",
        fontFamily: inter.fontFamily, fontSize: 32, fontWeight: 700, padding: "18px 30px", borderRadius: 24,
        opacity: bubble, transform: `scale(${interpolate(bubble, [0, 1], [0.6, 1])}) rotate(${interpolate(bubble, [0, 1], [-6, -2])}deg)`,
      }}>
        a third eye?
      </div>
      <Star4 size={44} color={C.gold} style={{ position: "absolute", left: 150, top: 150, opacity: bubble }} />
      <Star4 size={30} color={C.accent} style={{ position: "absolute", right: 210, bottom: 160, opacity: bubble }} />
    </div>
  );
};

const UnlockIllo: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const { fps } = useVideoConfig();
  const open = spring({ frame: Math.max(0, localFrame - 18), fps, config: { damping: 12, stiffness: 110 } });
  const chip = spring({ frame: Math.max(0, localFrame - 48), fps, config: { damping: 14, stiffness: 150 } });
  return (
    <div style={{ position: "relative", width: 1030, height: 650, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", marginTop: 90 }}>
        <div style={{
          position: "absolute", left: 12, bottom: 150, width: 190, height: 190,
          border: `26px solid ${C.ink}`, borderBottom: "none", borderRadius: "120px 120px 0 0",
          transformOrigin: "left bottom",
          transform: `rotate(${interpolate(open, [0, 1], [0, -42])}deg)`,
        }} />
        <div style={{
          width: 330, height: 260, borderRadius: 30, background: C.accent, position: "relative",
          boxShadow: "0 30px 60px -20px rgba(10,102,194,0.5)",
        }}>
          <div style={{ position: "absolute", left: "50%", top: 70, transform: "translateX(-50%)", width: 52, height: 52, borderRadius: 999, background: "#FFF" }} />
          <div style={{ position: "absolute", left: "50%", top: 108, transform: "translateX(-50%)", width: 24, height: 62, borderRadius: 12, background: "#FFF" }} />
        </div>
      </div>
      <div style={{
        position: "absolute", right: 130, top: 170, background: C.surface, border: `3px solid ${C.line}`,
        borderRadius: 999, padding: "20px 36px", fontFamily: inter.fontFamily, fontSize: 34, fontWeight: 800, color: C.ink,
        opacity: chip, transform: `scale(${interpolate(chip, [0, 1], [0.6, 1])})`,
        boxShadow: "0 20px 44px -16px rgba(17,24,39,0.3)",
      }}>
        0 account needed
      </div>
    </div>
  );
};

/* ── Shot stage ──────────────────────────────────────────────────────────── */
const ShotStage: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const { idx, localFrame, durFrames } = useSentence(scene);
  const { fps } = useVideoConfig();
  const shots = SHOTS[scene.id] ?? [];
  const shot = shots[Math.min(idx, shots.length - 1)];
  const enter = spring({ frame: Math.max(0, localFrame), fps, config: { damping: 20, stiffness: 90 } });
  const progress = interpolate(localFrame, [0, durFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (!shot) return null;

  const stageShell: React.CSSProperties = {
    opacity: enter,
    transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px)`,
  };

  if (shot.variant === "illo") {
    return (
      <div key={`${scene.id}-${idx}`} style={stageShell}>
        {shot.illo === "loop" && <LoopIllo localFrame={localFrame} durFrames={durFrames} />}
        {shot.illo === "cardmorph" && <CardMorphIllo localFrame={localFrame} durFrames={durFrames} />}
        {shot.illo === "eye" && <EyeIllo localFrame={localFrame} />}
        {shot.illo === "unlock" && <UnlockIllo localFrame={localFrame} />}
      </div>
    );
  }

  if (shot.variant === "phone") {
    return (
      <div key={`${scene.id}-${idx}`} style={{ ...stageShell, display: "flex", justifyContent: "center" }}>
        <div style={{
          width: 340, height: 700, borderRadius: 52, overflow: "hidden", background: C.surface,
          border: "14px solid #111827", boxShadow: "0 40px 80px -30px rgba(17,24,39,0.4)",
        }}>
          <Img src={staticFile(shot.src!)} style={{
            width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
            transform: `scale(${interpolate(progress, [0, 1], [1.0, 1.07])})`, transformOrigin: "center top", display: "block",
          }} />
        </div>
      </div>
    );
  }

  const fx = interpolate(progress, [0, 1], [shot.fromPos?.[0] ?? 50, shot.toPos?.[0] ?? 50]);
  const fy = interpolate(progress, [0, 1], [shot.fromPos?.[1] ?? 40, shot.toPos?.[1] ?? 40]);
  return (
    <div key={`${scene.id}-${idx}`} style={stageShell}>
      <div style={{
        width: 1030, height: 650, borderRadius: 30, overflow: "hidden", background: C.surface,
        border: `2px solid ${C.line}`, boxShadow: "0 40px 84px -30px rgba(17,24,39,0.32)", position: "relative",
      }}>
        <Img src={staticFile(shot.src!)} style={{
          width: "100%", height: "100%", objectFit: "cover", display: "block",
          objectPosition: `${fx}% ${fy}%`,
          transform: `scale(${interpolate(progress, [0, 1], [shot.fromScale ?? 1.05, shot.toScale ?? 1.15])})`,
        }} />
      </div>
    </div>
  );
};

/* ── Problem (gap) — motion-graphics messy editor ───────────────────────── */
const GapScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { sent, localFrame } = useSentence(scene);
  const slash = interpolate(frame, [30, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chips = [
    { label: "Login wall", x: -430, y: -205, delay: 18, color: C.red },
    { label: "$$ Subscription", x: 400, y: -175, delay: 30, color: C.ink },
    { label: "500 widgets", x: -460, y: 185, delay: 42, color: C.muted },
    { label: "Where's the preview?", x: 380, y: 215, delay: 54, color: C.red },
  ];
  const wobble = Math.sin(frame / 16) * 1.1;
  return (
    <AbsoluteFill style={{ background: C.canvas, opacity: fadeEnvelope(frame, durationInFrames), fontFamily: inter.fontFamily }}>
      <ProgressBar scene={scene} />
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "70px 90px 150px", gap: 70 }}>
        <div style={{ width: 640, flexShrink: 0 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.22em", color: C.red, marginBottom: 26 }}>THE PROBLEM</div>
          <PopWords text={"Creating LinkedIn\nposts is a pain…"} size={80} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 40 }}>
            {["Guesswork", "Clutter", "Paywalls"].map((c, i) => {
              const p = spring({ frame: Math.max(0, frame - 42 - i * 14), fps, config: { damping: 15, stiffness: 150 } });
              return (
                <span key={c} style={{
                  opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
                  background: C.surface, border: `2px solid ${C.line}`, borderRadius: 999,
                  padding: "12px 26px", fontSize: 26, fontWeight: 600, color: C.muted, textDecoration: "line-through",
                }}>{c}</span>
              );
            })}
          </div>
        </div>
        <div style={{ position: "relative", flex: 1, display: "flex", justifyContent: "center" }}>
          <div style={{
            width: 980, height: 600, background: C.surface, borderRadius: 26, position: "relative",
            border: `3px solid ${C.line}`, boxShadow: "0 40px 80px -30px rgba(17,24,39,0.3)",
            transform: `rotate(${-1.5 + wobble}deg)`, padding: "54px 60px",
          }}>
            <div style={{ display: "flex", gap: 12, marginBottom: 34 }}>
              {[0, 1, 2].map((i) => (<div key={i} style={{ width: 22, height: 22, borderRadius: 999, background: i === 0 ? C.red : C.line }} />))}
            </div>
            <div style={{ fontFamily: newsreader.fontFamily, fontSize: 40, fontWeight: 600, color: C.ink }}>Create a post</div>
            <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 20 }}>
              {[820, 760, 840, 520].map((w, i) => (
                <div key={i} style={{ width: w, height: 24, borderRadius: 999, background: i === 1 ? "#F3C2C4" : C.line }} />
              ))}
            </div>
            <svg width="980" height="600" viewBox="0 0 980 600" style={{ position: "absolute", inset: 0 }}>
              <line x1="60" y1="540" x2="920" y2="70" stroke={C.red} strokeWidth="14" strokeLinecap="round"
                strokeDasharray="980" strokeDashoffset={980 * (1 - slash)} />
            </svg>
          </div>
          {chips.map((chip) => {
            const p = spring({ frame: Math.max(0, frame - chip.delay), fps, config: { damping: 13, stiffness: 160 } });
            const bob = Math.sin((frame + chip.delay * 7) / 22) * 8;
            return (
              <div key={chip.label} style={{
                position: "absolute", left: "50%", top: "50%",
                transform: `translate(calc(-50% + ${chip.x}px), calc(-50% + ${chip.y + bob}px)) scale(${interpolate(p, [0, 1], [0.5, 1])}) rotate(${interpolate(p, [0, 1], [-8, -2])}deg)`,
                opacity: p, background: C.surface, border: `3px solid ${chip.color}`, color: chip.color,
                fontSize: 28, fontWeight: 800, padding: "14px 28px", borderRadius: 999,
                boxShadow: "0 18px 36px -14px rgba(17,24,39,0.35)", whiteSpace: "nowrap", zIndex: 5,
              }}>{chip.label}</div>
            );
          })}
        </div>
      </div>
      <SentenceCaption text={sent.text} localFrame={localFrame} />
    </AbsoluteFill>
  );
};

/* ── Solution (taste) — messy window swept clean by a wand ──────────────── */
const TasteScene: React.FC<{ scene: SceneTiming }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { idx, sent, localFrame } = useSentence(scene);
  const morphStart = scene.sentences[2]?.start ?? 8;
  const morphEnd = scene.sentences[4]?.end ?? 16;
  const t = frame / fps;
  const morph = interpolate(t, [morphStart, morphEnd], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic),
  });
  const chips = [
    { label: "Login wall", bx: -430, by: -205, dx: -260, dy: -180, rot: -24 },
    { label: "$$ Subscription", bx: 400, by: -175, dx: 240, dy: -150, rot: 18 },
    { label: "500 widgets", bx: -460, by: 185, dx: -280, dy: 160, rot: 14 },
    { label: "No preview", bx: 380, by: 215, dx: 230, dy: 180, rot: -16 },
  ];
  const sparkles = [
    { x: -520, y: -180, s: 46, d: 0 }, { x: -300, y: -300, s: 30, d: 6 }, { x: 80, y: -320, s: 54, d: 12 },
    { x: 380, y: -260, s: 34, d: 3 }, { x: 540, y: -120, s: 48, d: 18 }, { x: 520, y: 140, s: 32, d: 8 },
    { x: 300, y: 290, s: 50, d: 14 }, { x: -60, y: 320, s: 36, d: 2 }, { x: -420, y: 220, s: 44, d: 10 },
    { x: -540, y: 20, s: 30, d: 16 },
  ];
  const burst = morph * (1 - morph) * 4;
  return (
    <AbsoluteFill style={{ background: C.canvas, opacity: fadeEnvelope(frame, durationInFrames), fontFamily: inter.fontFamily }}>
      <ProgressBar scene={scene} />
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "70px 90px 150px", gap: 70 }}>
        <div style={{ width: 640, flexShrink: 0 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.22em", color: C.accent, marginBottom: 26 }}>WHY I BUILT IT</div>
          <PopWords text={"Open. Intuitive.\nBuilt with taste."} size={80} />
          <BulletStack sceneId="taste" idx={idx} />
        </div>
        <div style={{ position: "relative", flex: 1, display: "flex", justifyContent: "center" }}>
          {/* messy layer */}
          <div style={{
            width: 980, height: 600, background: C.surface, borderRadius: 26, position: "absolute",
            border: `3px solid ${C.line}`, boxShadow: "0 40px 80px -30px rgba(17,24,39,0.3)",
            transform: `rotate(${-1.5 * (1 - morph)}deg) scale(${1 - morph * 0.04})`, padding: "54px 60px", opacity: 1 - morph,
          }}>
            <div style={{ fontFamily: newsreader.fontFamily, fontSize: 40, fontWeight: 600, color: C.ink }}>Create a post</div>
            <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 20 }}>
              {[820, 760, 840, 520].map((w, i) => (
                <div key={i} style={{ width: w, height: 24, borderRadius: 999, background: C.line }} />
              ))}
            </div>
          </div>
          {/* clean layer */}
          <div style={{
            width: 980, height: 600, background: C.surface, borderRadius: 26, position: "relative",
            border: `3px solid ${C.accent}`, boxShadow: "0 40px 80px -30px rgba(10,102,194,0.45)",
            transform: `scale(${0.96 + morph * 0.04})`, padding: "54px 60px", opacity: morph,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <BrandMark size={64} />
              <div style={{ fontFamily: newsreader.fontFamily, fontSize: 42, fontWeight: 600, color: C.ink }}>My LinkedIn Wand</div>
            </div>
            <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 20 }}>
              {[820, 700, 780].map((w, i) => (
                <div key={i} style={{ width: w, height: 24, borderRadius: 999, background: i === 0 ? "#B9D9F5" : C.line }} />
              ))}
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 44 }}>
              {["No login to start", "Paste-proof formatting", "Free core"].map((c, i) => {
                const p = spring({ frame: Math.max(0, frame - Math.round(morphStart * fps) - 24 - i * 16), fps, config: { damping: 14, stiffness: 150 } });
                return (
                  <span key={c} style={{
                    opacity: p * morph, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
                    background: C.accentSoft, color: C.accent, borderRadius: 999, padding: "12px 24px",
                    fontSize: 25, fontWeight: 700,
                  }}>{c} ✓</span>
                );
              })}
            </div>
          </div>
          {chips.map((chip) => (
            <div key={chip.label} style={{
              position: "absolute", left: "50%", top: "50%", zIndex: 6,
              transform: `translate(calc(-50% + ${chip.bx + chip.dx * morph}px), calc(-50% + ${chip.by + chip.dy * morph}px)) rotate(${chip.rot * morph}deg)`,
              opacity: 1 - morph, background: C.surface, border: `3px solid ${C.red}`, color: C.red,
              fontSize: 28, fontWeight: 800, padding: "14px 28px", borderRadius: 999, whiteSpace: "nowrap",
              boxShadow: "0 18px 36px -14px rgba(17,24,39,0.35)",
            }}>{chip.label}</div>
          ))}
          {sparkles.map((sp, i) => {
            const tw = 0.6 + 0.4 * Math.sin((frame + sp.d * 13) / 9);
            return (
              <Star4 key={i} size={sp.s} color={i % 3 === 0 ? C.gold : C.accent} style={{
                position: "absolute", left: "50%", top: "50%", zIndex: 7,
                transform: `translate(calc(-50% + ${sp.x}px), calc(-50% + ${sp.y}px)) scale(${Math.max(0.001, burst * tw)})`,
                opacity: burst,
              }} />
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
    <AbsoluteFill style={{
      background: C.darkBg, opacity: fadeEnvelope(frame, durationInFrames, 18),
      fontFamily: inter.fontFamily, alignItems: "center", justifyContent: "center",
    }}>
      <ProgressBar scene={scene} />
      {[180, 520, 1420, 1680].map((x, i) => {
        const p = spring({ frame: Math.max(0, frame - i * 16), fps, config: { damping: 14, stiffness: 140 } });
        return <Star4 key={i} size={46 - i * 5} color={i % 2 ? C.accent : C.gold} style={{
          position: "absolute", left: x, top: 150 + (i % 2) * 520, opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.4, 1])}) rotate(${frame * 0.6 + i * 40}deg)`,
        }} />;
      })}
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 34, padding: "0 120px",
        opacity: enter, transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
      }}>
        <BrandMark size={140} />
        <div style={{ fontFamily: newsreader.fontFamily, fontSize: 96, fontWeight: 600, letterSpacing: "-0.025em", color: "#FFFFFF", textAlign: "center", lineHeight: 1.08 }}>
          My LinkedIn Wand
        </div>
        <div style={{ fontSize: 33, color: "rgba(255,255,255,0.75)", textAlign: "center", lineHeight: 1.45, maxWidth: 1000 }}>
          Open. Intuitive. Built with taste — and free to use right now.
        </div>
        <div style={{
          marginTop: 6, padding: "20px 42px", borderRadius: 999, background: C.accent, color: "#FFFFFF",
          fontSize: 32, fontWeight: 700, boxShadow: "0 20px 44px -14px rgba(10,102,194,0.55)",
        }}>
          Link in first pinned comment ↓
        </div>
        <div style={{ fontSize: 24, color: "rgba(255,255,255,0.5)", marginTop: 4 }}>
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
  const { idx, sent, localFrame } = useSentence(scene);
  const h = HEADLINES[scene.id];
  return (
    <AbsoluteFill style={{ background: C.canvas, opacity: fadeEnvelope(frame, durationInFrames), fontFamily: inter.fontFamily }}>
      <ProgressBar scene={scene} />
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "60px 90px 140px", gap: 60 }}>
        <div style={{ width: 620, flexShrink: 0 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.22em", color: C.accent, marginBottom: 24 }}>{h?.kicker}</div>
          <PopWords text={h?.title ?? ""} size={68} />
          <BulletStack sceneId={scene.id} idx={idx} />
        </div>
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <ShotStage scene={scene} />
        </div>
      </div>
      <SentenceCaption text={sent.text} localFrame={localFrame} />
    </AbsoluteFill>
  );
};

/* ── Main composition ────────────────────────────────────────────────────── */
export const HorizontalExplainer: React.FC = () => (
  <AbsoluteFill style={{ background: C.canvas }}>
    <Audio src={staticFile("audio/launch-audio-horizontal.mp3")} />
    <Series>
      {TIMELINE.scenes.map((scene) => (
        <Series.Sequence key={scene.id} durationInFrames={Math.max(1, Math.round(scene.duration * H_FPS))}>
          {scene.id === "gap" ? <GapScene scene={scene} />
            : scene.id === "taste" ? <TasteScene scene={scene} />
            : scene.id === "close" ? <CloseScene scene={scene} />
            : <StandardScene scene={scene} />}
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);
