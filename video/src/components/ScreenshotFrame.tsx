import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../timeline";

interface ScreenshotFrameProps {
  src: string;
  width?: number;
  height?: number;
  fromScale?: number;
  toScale?: number;
  fromX?: number;
  toX?: number;
  fromY?: number;
  toY?: number;
  delayFrames?: number;
  borderRadius?: number;
}

export const ScreenshotFrame: React.FC<ScreenshotFrameProps> = ({
  src,
  width = 1480,
  height = 840,
  fromScale = 1.0,
  toScale = 1.06,
  fromX = 0,
  toX = 0,
  fromY = 0,
  toY = 0,
  delayFrames = 0,
  borderRadius = 20,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 20, stiffness: 90, mass: 0.9 },
  });

  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const imgScale = interpolate(progress, [0, 1], [fromScale, toScale]);
  const imgX = interpolate(progress, [0, 1], [fromX, toX]);
  const imgY = interpolate(progress, [0, 1], [fromY, toY]);

  const cardY = interpolate(enter, [0, 1], [44, 0]);
  const cardScale = interpolate(enter, [0, 1], [0.96, 1]);
  const cardOpacity = interpolate(enter, [0, 1], [0, 1]);

  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        overflow: "hidden",
        background: COLORS.surface,
        border: `1.5px solid ${COLORS.line}`,
        boxShadow:
          "0 30px 70px -20px rgba(17, 24, 39, 0.16), 0 8px 24px -10px rgba(17, 24, 39, 0.08)",
        opacity: cardOpacity,
        transform: `translateY(${cardY}px) scale(${cardScale})`,
        position: "relative",
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "top center",
          transform: `scale(${imgScale}) translate(${imgX}px, ${imgY}px)`,
          transformOrigin: "center center",
          display: "block",
        }}
      />
    </div>
  );
};
