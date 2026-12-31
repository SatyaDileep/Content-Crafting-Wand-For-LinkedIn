import React from "react";
import { COLORS } from "../timeline";

const STEPS = [
  "Write & visualize",
  "Cards & carousels",
  "Review & optional AI",
];

export const HillClimbRail: React.FC<{ activeStep: 0 | 1 | 2 }> = ({
  activeStep,
}) => (
  <div
    style={{
      position: "absolute",
      top: 32,
      left: 0,
      right: 0,
      display: "flex",
      justifyContent: "center",
      zIndex: 20,
    }}
  >
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        background: "rgba(255,255,255,0.92)",
        border: `1px solid ${COLORS.line}`,
        padding: "8px 18px",
        borderRadius: 999,
        boxShadow: "0 8px 24px -10px rgba(17, 24, 39, 0.10)",
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 16,
      }}
    >
      {STEPS.map((label, idx) => {
        const isActive = idx === activeStep;
        const isDone = idx < activeStep;
        return (
          <React.Fragment key={label}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                color: isActive
                  ? COLORS.accent
                  : isDone
                    ? COLORS.ink
                    : COLORS.subtle,
                fontWeight: isActive ? 600 : 500,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  background: isActive
                    ? COLORS.accent
                    : isDone
                      ? COLORS.ink
                      : COLORS.line,
                  color: isActive || isDone ? "#FFFFFF" : COLORS.muted,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {idx + 1}
              </span>
              <span>{label}</span>
            </div>
            {idx < STEPS.length - 1 ? (
              <span style={{ color: COLORS.line, fontSize: 18 }}>›</span>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  </div>
);
