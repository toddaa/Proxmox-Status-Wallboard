"use client";

import { useEffect } from "react";

// NEXT_PUBLIC_EFFECTS:
//   auto (default) — start with real backdrop blur, fall back to the lite
//                    look if the display can't keep a usable frame rate
//   full           — always use backdrop blur
//   lite           — never use backdrop blur (lowest GPU load)
const MODE = (process.env.NEXT_PUBLIC_EFFECTS || "auto").toLowerCase();

const WARMUP_MS = 4000; // let the first paint, fonts and data settle
const SAMPLE_MS = 5000;
const MIN_FPS = 24;

// Sets <html data-effects="full|lite">, which globals.css keys the glass
// materials off. Blurring a moving backdrop is the one expensive thing this
// page does, so a slow GPU (older Raspberry Pi) drops it automatically.
export default function EffectsGovernor() {
  useEffect(() => {
    const root = document.documentElement;
    if (MODE === "full" || MODE === "lite") {
      root.dataset.effects = MODE;
      return;
    }

    root.dataset.effects = "full";
    const mountedAt = performance.now();
    let raf = 0;
    let sampleStart = 0;
    let frames = 0;

    function tick(now: number) {
      // Background tabs throttle rAF, which would read as a slow GPU
      if (document.visibilityState !== "visible" || now - mountedAt < WARMUP_MS) {
        sampleStart = 0;
        frames = 0;
      } else if (!sampleStart) {
        sampleStart = now;
      } else {
        frames++;
        const elapsed = now - sampleStart;
        if (elapsed >= SAMPLE_MS) {
          if ((frames * 1000) / elapsed < MIN_FPS) {
            root.dataset.effects = "lite";
          }
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return null;
}
