import type { CSSProperties } from "react";

// Living colour field that sits behind every glass surface.
//
// Each orb is a soft radial gradient that sways left-right and up-down on two
// different clocks, so it traces a slow looping curve that never visibly
// repeats. Only `transform` is animated, which keeps the motion on the
// compositor: no layout or paint per frame, cheap enough for a Raspberry Pi.

interface Orb {
  color: string; // r, g, b
  alpha: number;
  size: number; // vmax
  x: number; // centre, vw
  y: number; // centre, vh
  dx: number; // sway either side of centre, vw
  dy: number; // sway either side of centre, vh
  tx: number; // seconds per horizontal pass
  ty: number; // seconds per vertical pass
  grow: number; // scale at the far end of the vertical pass
}

const ORBS: Orb[] = [
  // Large, slow washes of colour
  { color: "20, 132, 255", alpha: 0.72, size: 72, x: 18, y: 12, dx: 26, dy: 24, tx: 44, ty: 31, grow: 1.2 },
  { color: "140, 70, 255", alpha: 0.7, size: 64, x: 84, y: 14, dx: 28, dy: 28, tx: 37, ty: 52, grow: 0.85 },
  { color: "0, 196, 214", alpha: 0.58, size: 60, x: 80, y: 88, dx: 30, dy: 24, tx: 49, ty: 34, grow: 1.18 },
  { color: "255, 52, 128", alpha: 0.5, size: 54, x: 16, y: 90, dx: 28, dy: 26, tx: 41, ty: 57, grow: 1.12 },
  { color: "86, 98, 255", alpha: 0.55, size: 48, x: 50, y: 46, dx: 34, dy: 30, tx: 53, ty: 29, grow: 1.25 },
  // Smaller, brighter accents that cross behind the panels
  { color: "70, 220, 255", alpha: 0.5, size: 30, x: 36, y: 68, dx: 40, dy: 30, tx: 27, ty: 36, grow: 1.3 },
  { color: "255, 96, 190", alpha: 0.46, size: 28, x: 66, y: 32, dx: 38, dy: 32, tx: 33, ty: 24, grow: 0.8 },
  { color: "255, 170, 70", alpha: 0.3, size: 24, x: 50, y: 78, dx: 42, dy: 22, tx: 46, ty: 26, grow: 1.35 },
];

export default function Wallpaper() {
  return (
    <div className="wallpaper" aria-hidden="true">
      {ORBS.map((orb, i) => (
        <div
          key={i}
          className="wallpaper-orbit"
          style={
            {
              left: `calc(${orb.x}vw - ${orb.size / 2}vmax)`,
              top: `calc(${orb.y}vh - ${orb.size / 2}vmax)`,
              "--dx": `${orb.dx}vw`,
              "--dy": `${orb.dy}vh`,
              "--tx": `${orb.tx}s`,
              "--ty": `${orb.ty}s`,
              // Negative delays start every orb mid-flight, out of step
              "--phase-x": `${-(orb.tx * ((i * 0.37) % 1)).toFixed(2)}s`,
              "--phase-y": `${-(orb.ty * ((i * 0.61) % 1)).toFixed(2)}s`,
              "--grow": orb.grow,
            } as CSSProperties
          }
        >
          <div
            className="wallpaper-orb"
            style={{
              width: `${orb.size}vmax`,
              height: `${orb.size}vmax`,
              background: `radial-gradient(closest-side, rgba(${orb.color}, ${orb.alpha}), rgba(${orb.color}, 0))`,
            }}
          />
        </div>
      ))}
      <div className="wallpaper-vignette" />
    </div>
  );
}
