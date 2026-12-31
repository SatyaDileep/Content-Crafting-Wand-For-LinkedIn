import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../timeline";

interface CaptionBarProps {
  title: string;
  subtitle?: string;
}

export const CaptionBar: React.FC<CaptionBarProps> = ({ title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 22, stiffness: 120 },
  });

  const exit = interpolate(
    frame,
    [Math.max(0, durationInFrames - 18), durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const y = interpolate(enter, [0, 1], [18, 0]);
  const opacity = Math.min(enter, exit);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 40,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity,
        transform: `translateY(${y}px)`,
        zIndex: 20,
      }}
    >
      <div
        style={{
          background: "rgba(17, 24, 39, 0.90)",
          backdropFilter: "blur(12px)",
          color: "#FFFFFF",
          padding: "16px 32px",
          borderRadius: 999,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          boxShadow: "0 18px 40px -12px rgba(17, 24, 39, 0.35)",
          maxWidth: 1200,
        }}
      >
        <div
          style={{
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: 28,
            fontWeight: 600,
            letterSpacing: "-0.015em",
            lineHeight: 1.2,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontSize: 17,
              fontWeight: 400,
              color: "rgba(255, 255, 255, 0.76)",
              letterSpacing: "0.01em",
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
};
