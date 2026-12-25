"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

// Living colour field that sits behind every glass surface.
//
// The colour is painted once onto two small canvases, which the GPU then
// stretches and slides around: an opaque base of large washes, and a
// see-through overlay of brighter accents that also turns. They move on
// different clocks, so the colours keep mixing in new ways.
//
// This shape is deliberate. A slow GPU (Raspberry Pi) pays for every layer it
// has to blend across the whole screen on every frame, so the wallpaper is
// two layers rather than one per patch of colour, the base is opaque and
// never rotated (it hides everything beneath it at no cost), and nothing is
// repainted after the first draw. Only `transform` is animated.

// x, y and radius are in % of the field
type Glow = [color: string, alpha: number, x: number, y: number, radius: number];

interface Field {
  size: number; // side of the square field, vmax
  opaque: boolean;
  dx: number; // sway either side of centre, vmax
  dy: number;
  tx: number; // seconds per horizontal pass
  ty: number; // seconds per vertical pass
  turn: number; // degrees either side of level
  grow: number; // scale at the far end of the vertical pass
  glows: Glow[];
}

const BLUE = "20, 132, 255";
const VIOLET = "140, 70, 255";
const TEAL = "0, 196, 214";
const PINK = "255, 52, 128";
const INDIGO = "86, 98, 255";
const AQUA = "70, 220, 255";
const ROSE = "255, 96, 190";
const AMBER = "255, 170, 70";

const FIELDS: Field[] = [
  // Base: big washes on a loose 3 × 3 grid. Sized to cover the screen at
  // either end of its sway, in landscape or portrait.
  {
    size: 144,
    opaque: true,
    dx: 20,
    dy: 18,
    tx: 13,
    ty: 17,
    turn: 0,
    grow: 1.1,
    glows: [
      [BLUE, 0.74, 18, 16, 25],
      [VIOLET, 0.72, 52, 12, 23],
      [TEAL, 0.6, 84, 20, 22],
      [PINK, 0.52, 14, 50, 21],
      [INDIGO, 0.6, 48, 46, 20],
      [BLUE, 0.74, 86, 54, 23],
      [TEAL, 0.6, 20, 84, 22],
      [VIOLET, 0.72, 54, 86, 24],
      [PINK, 0.52, 86, 88, 20],
    ],
  },
  // Overlay: smaller, brighter accents that cross behind the panels
  {
    size: 170,
    opaque: false,
    dx: 22,
    dy: 20,
    tx: 11,
    ty: 14,
    turn: 35,
    grow: 1.15,
    glows: [
      [AQUA, 0.5, 30, 28, 9],
      [ROSE, 0.46, 60, 22, 8.5],
      [AMBER, 0.3, 78, 44, 7.5],
      [AQUA, 0.5, 52, 52, 8.5],
      [ROSE, 0.46, 24, 58, 8.5],
      [AMBER, 0.3, 42, 80, 7.5],
      [AQUA, 0.5, 72, 76, 9],
      [INDIGO, 0.55, 14, 36, 9],
      [ROSE, 0.46, 84, 22, 8],
      [AMBER, 0.3, 16, 82, 7.5],
      [INDIGO, 0.55, 88, 66, 9],
      [AQUA, 0.5, 44, 12, 8],
    ],
  },
];

// The fields are soft gradients, so a small texture stretched by the GPU looks
// the same as a full-resolution one and costs a fraction of the memory.
const TEXTURE_PX = 512;

function paint(canvas: HTMLCanvasElement, field: Field) {
  const ctx = canvas.getContext("2d", { alpha: !field.opaque });
  if (!ctx) return;
  const px = canvas.width;
  ctx.clearRect(0, 0, px, px);
  if (field.opaque) {
    // Same colours as the .wallpaper background in globals.css
    const base = ctx.createLinearGradient(0, 0, px * 0.6, px);
    base.addColorStop(0, "#0b1a52");
    base.addColorStop(0.42, "#0a0f38");
    base.addColorStop(1, "#170b3a");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, px, px);
  }
  for (const [color, alpha, x, y, radius] of field.glows) {
    const cx = (x / 100) * px;
    const cy = (y / 100) * px;
    const r = (radius / 100) * px;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, `rgba(${color}, ${alpha})`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}

export default function Wallpaper() {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    const cleanups = FIELDS.map((field, i) => {
      const canvas = canvases.current[i];
      if (!canvas) return () => {};
      const draw = () => paint(canvas, field);
      draw();
      // A GPU-backed canvas can be wiped (driver reset); paint it again
      canvas.addEventListener("contextrestored", draw);
      return () => canvas.removeEventListener("contextrestored", draw);
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return (
    <div className="wallpaper" aria-hidden="true">
      {FIELDS.map((field, i) => (
        <div
          key={i}
          className="wallpaper-drift"
          style={
            {
              "--dx": `${field.dx}vmax`,
              "--tx": `${field.tx}s`,
              // Negative delays start each field mid-flight, out of step
              "--phase-x": `${-(field.tx * (0.4 + i * 0.23)).toFixed(2)}s`,
            } as CSSProperties
          }
        >
          <canvas
            ref={(el) => {
              canvases.current[i] = el;
            }}
            className="wallpaper-field"
            width={TEXTURE_PX}
            height={TEXTURE_PX}
            style={
              {
                width: `${field.size}vmax`,
                height: `${field.size}vmax`,
                left: `${-field.size / 2}vmax`,
                top: `${-field.size / 2}vmax`,
                "--dy": `${field.dy}vmax`,
                "--ty": `${field.ty}s`,
                "--phase-y": `${-(field.ty * (0.7 + i * 0.31)).toFixed(2)}s`,
                "--turn": `${field.turn}deg`,
                "--grow": field.grow,
              } as CSSProperties
            }
          />
        </div>
      ))}
    </div>
  );
}
