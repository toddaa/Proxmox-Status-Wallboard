"use client";

import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";

interface RingGaugeProps {
  percent: number;
  color: string;
  value: string;
  unit: string;
  /** Diameter in design pixels (at 1920×1080). Scales with the root font size. */
  size?: number;
  /** Replaces the value/unit text in the middle of the ring (e.g. a glyph). */
  center?: ReactNode;
}

// Geometry lives in a fixed 120-unit viewBox; the ring is sized from CSS.
const VIEW = 120;
const STROKE = 13;
const RADIUS = (VIEW - STROKE) / 2 - 2;
const CIRC = 2 * Math.PI * RADIUS;
const MID = VIEW / 2;

export default function RingGauge({
  percent,
  color,
  value,
  unit,
  size = 152,
  center,
}: RingGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent || 0));
  const offset = CIRC * (1 - clamped / 100);
  const gradientId = `ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const arc = {
    cx: MID,
    cy: MID,
    r: RADIUS,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeDasharray: CIRC,
    strokeDashoffset: offset,
    // Start the arc at 12 o'clock
    transform: `rotate(-90 ${MID} ${MID})`,
  };

  return (
    <div
      className="ring"
      style={
        {
          "--ring-size": `${size / 16}rem`,
          "--ring-color": color,
          "--ring-angle": `${(clamped / 100) * 360}deg`,
        } as CSSProperties
      }
    >
      <svg
        className="ring-svg"
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" className="ring-stop-light" />
            <stop offset="100%" className="ring-stop-base" />
          </linearGradient>
        </defs>
        {/* Recessed groove the arc sits in */}
        <circle
          className="ring-track"
          cx={MID}
          cy={MID}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
        />
        <g className="ring-glow">
          {/* Progress arc */}
          <circle
            className="ring-progress"
            {...arc}
            stroke={`url(#${gradientId})`}
            strokeWidth={STROKE}
          />
          {/* Specular streak that makes the arc read as a glass tube */}
          <circle className="ring-gloss" {...arc} strokeWidth={STROKE * 0.26} />
          <g className="ring-bead-arm">
            <circle
              className="ring-bead"
              cx={MID}
              cy={MID - RADIUS - STROKE * 0.12}
              r={STROKE * 0.2}
            />
          </g>
        </g>
      </svg>
      <div className="ring-center">
        {center ?? (
          <>
            <span className="ring-value">{value}</span>
            {unit && <span className="ring-unit">{unit}</span>}
          </>
        )}
      </div>
    </div>
  );
}
