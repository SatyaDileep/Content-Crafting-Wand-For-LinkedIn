import React from "react";
import {
  AbsoluteFill,
  Audio,
  Series,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadNewsreader } from "@remotion/google-fonts/Newsreader";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { ACTS, COLORS, VOICEOVER_FILE, secToFrames } from "./timeline";
import { BrandMark } from "./BrandMark";
import { ScreenshotFrame } from "./components/ScreenshotFrame";
import { CaptionBar } from "./components/CaptionBar";
import { HillClimbRail } from "./components/HillClimbRail";

const newsreader = loadNewsreader();
const inter = loadInter();

const fadeEnvelope = (frame: number, durationInFrames: number, pad = 16) =>
  Math.min(
    interpolate(frame, [0, pad], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [Math.max(0, durationInFrames - pad), durationInFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

/* ── Act 1: The Gap ─────────────────────────────────────────────────────── */
const GapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 90 } });
  const act = ACTS[0];

  const chips = [
    { text: "Cluttered dashboards", x: -420, y: -190, delay: 8 },
    { text: "Login walls", x: 390, y: -155, delay: 18 },
    { text: "Monthly subscriptions", x: -370, y: 155, delay: 28 },
    { text: "No visual preview", x: 360, y: 175, delay: 38 },
  ];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeEnvelope(frame, durationInFrames),
        fontFamily: inter.fontFamily,
      }}
    >
      {chips.map((c) => {
        const p = spring({
          frame: Math.max(0, frame - c.delay),
          fps,
          config: { damping: 18, stiffness: 80 },
        });
        const fadeOut = interpolate(frame, [durationInFrames - 60, durationInFrames - 20], [1, 0.25], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            key={c.text}
            style={{
              position: "absolute",
              transform: `translate(${c.x}px, ${c.y}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
              opacity: p * 0.72 * fadeOut,
              padding: "12px 24px",
              borderRadius: 999,
              background: COLORS.surface,
              border: `1.5px solid ${COLORS.line}`,
              color: COLORS.muted,
              fontSize: 22,
              fontWeight: 500,
              textDecoration: "line-through",
              boxShadow: "0 10px 28px -12px rgba(17,24,39,0.08)",
            }}
          >
            {c.text}
          </div>
        );
      })}

      <div
        style={{
          textAlign: "center",
          maxWidth: 1120,
          padding: "0 60px",
          transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
          opacity: enter,
        }}
      >
        <div
          style={{
            fontFamily: newsreader.fontFamily,
            fontSize: 88,
            fontWeight: 600,
            lineHeight: 1.06,
            letterSpacing: "-0.025em",
            color: COLORS.ink,
          }}
        >
          Writing on LinkedIn
          <br />
          shouldn&apos;t feel cluttered.
        </div>
      </div>

      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 2: Why I Built It / Taste ──────────────────────────────────────── */
const TasteScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const act = ACTS[1];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeEnvelope(frame, durationInFrames),
      }}
    >
      <ScreenshotFrame
        src="screenshots/landing.png"
        width={1540}
        height={880}
        fromScale={1.0}
        toScale={1.07}
        fromY={0}
        toY={-16}
      />
      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 3: Hill-Climb 1 — Write & Visualize ────────────────────────────── */
const PreviewScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const act = ACTS[2];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 28,
        opacity: fadeEnvelope(frame, durationInFrames),
      }}
    >
      <HillClimbRail activeStep={0} />
      <ScreenshotFrame
        src="screenshots/hero.png"
        width={1560}
        height={860}
        fromScale={1.02}
        toScale={1.11}
        fromX={24}
        toX={-24}
        fromY={10}
        toY={18}
      />
      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 4: Hill-Climb 2 — Cards & Carousels ────────────────────────────── */
const CardsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const act = ACTS[3];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 28,
        opacity: fadeEnvelope(frame, durationInFrames),
      }}
    >
      <HillClimbRail activeStep={1} />
      <ScreenshotFrame
        src="screenshots/card.png"
        width={1560}
        height={860}
        fromScale={1.0}
        toScale={1.12}
        fromX={-10}
        toX={-48}
        fromY={6}
        toY={18}
      />
      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 5: Hill-Climb 3 — Review & Optional AI ─────────────────────────── */
const AiScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const act = ACTS[4];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 28,
        opacity: fadeEnvelope(frame, durationInFrames),
      }}
    >
      <HillClimbRail activeStep={2} />
      <ScreenshotFrame
        src="screenshots/ai-menu.png"
        width={1560}
        height={860}
        fromScale={1.0}
        toScale={1.13}
        fromX={12}
        toX={110}
        fromY={8}
        toY={-12}
      />
      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 6: Open & Honest Sign-In ───────────────────────────────────────── */
const OpenScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const act = ACTS[5];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeEnvelope(frame, durationInFrames),
      }}
    >
      <ScreenshotFrame
        src="screenshots/signin.png"
        width={1540}
        height={880}
        fromScale={1.02}
        toScale={1.1}
        fromY={0}
        toY={-8}
      />
      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Act 7: Close ───────────────────────────────────────────────────────── */
const CloseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 85 } });
  const act = ACTS[6];

  return (
    <AbsoluteFill
      style={{
        background: COLORS.canvas,
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeEnvelope(frame, durationInFrames, 18),
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
          opacity: enter,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <BrandMark size={84} />
          <div
            style={{
              fontFamily: newsreader.fontFamily,
              fontSize: 84,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: COLORS.ink,
              lineHeight: 1,
            }}
          >
            My LinkedIn Wand
          </div>
        </div>

        <div
          style={{
            fontFamily: inter.fontFamily,
            fontSize: 28,
            color: COLORS.muted,
            fontWeight: 400,
            maxWidth: 820,
            textAlign: "center",
            lineHeight: 1.45,
          }}
        >
          Open. Intuitive. Built with taste — and free to use right now.
        </div>

        <div
          style={{
            marginTop: 8,
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 32px",
            borderRadius: 999,
            background: COLORS.accent,
            color: "#FFFFFF",
            fontFamily: inter.fontFamily,
            fontSize: 24,
            fontWeight: 600,
            boxShadow: "0 16px 36px -12px rgba(10, 102, 194, 0.45)",
          }}
        >
          Link in comments ↓
        </div>

        <div
          style={{
            fontFamily: inter.fontFamily,
            fontSize: 19,
            color: COLORS.subtle,
            marginTop: 6,
          }}
        >
          Built by Satya Dileep · Public code · Not affiliated with LinkedIn
        </div>
      </div>

      <CaptionBar title={act.caption} subtitle={act.subcaption} />
    </AbsoluteFill>
  );
};

/* ── Main Composition ───────────────────────────────────────────────────── */
export const LaunchVideo: React.FC = () => {
  const scenes = [
    <GapScene key="gap" />,
    <TasteScene key="taste" />,
    <PreviewScene key="preview" />,
    <CardsScene key="cards" />,
    <AiScene key="ai" />,
    <OpenScene key="open" />,
    <CloseScene key="close" />,
  ];

  return (
    <AbsoluteFill style={{ background: COLORS.canvas }}>
      {VOICEOVER_FILE ? <Audio src={staticFile(VOICEOVER_FILE)} /> : null}
      <Series>
        {ACTS.map((act, i) => (
          <Series.Sequence key={act.id} durationInFrames={secToFrames(act.durationSec)}>
            {scenes[i]}
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
