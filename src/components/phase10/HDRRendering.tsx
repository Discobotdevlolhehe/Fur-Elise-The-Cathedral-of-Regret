"use client";

/**
 * Phase 10 — HDR / Wide Gamut Rendering Hints
 *
 * If the display supports P3 or Rec2020 colour gamut, we
 * inject CSS custom properties with wide-gamut values for
 * the gold and candle palette, giving HDR screens richer
 * fire and candlelight tones.
 *
 * Also provides a FilmGrain pipeline that composites genuine
 * pseudo-random grain over the entire page via a canvas
 * running in an animation frame loop.
 */

import { useEffect, useRef } from "react";
import { useIsClient }       from "@/hooks/useIsClient";

// ─── Wide-Gamut Colour Injection ──────────────────────────────────────────────

export function WideGamutColors() {
  useEffect(() => {
    const style = document.createElement("style");
    style.id    = "wide-gamut-colors";
    style.textContent = `
      @media (color-gamut: p3) {
        :root {
          --gold-bright:   color(display-p3 0.95 0.83 0.40);
          --gold-muted:    color(display-p3 0.82 0.68 0.28);
          --candle-warm:   color(display-p3 1 0.72 0.15 / 0.15);
          --ember-hot:     color(display-p3 1 0.50 0.08);
          --parchment-base:color(display-p3 0.96 0.87 0.67);
        }
      }
      @media (color-gamut: rec2020) {
        :root {
          --gold-bright:   color(rec2020 0.90 0.79 0.35);
          --ember-hot:     color(rec2020 0.98 0.42 0.05);
        }
      }
    `;
    document.head.appendChild(style);
    return () => { document.getElementById("wide-gamut-colors")?.remove(); };
  }, []);

  return null;
}

// ─── Cinematic Film Grain ─────────────────────────────────────────────────────

export function FilmGrain() {
  const isClient   = useIsClient();
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const rafRef     = useRef(0);

  useEffect(() => {
    if (!isClient) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx  = canvas.getContext("2d");
    if (!ctx)  return;

    function resize() {
      if (!canvas) return;
      canvas.width  = Math.ceil(window.innerWidth  / 2); // half-res for perf
      canvas.height = Math.ceil(window.innerHeight / 2);
    }
    resize();
    window.addEventListener("resize", resize);

    let frame = 0;

    function drawGrain() {
      if (!ctx || !canvas) return;
      frame++;
      // Only update every 3rd frame → ~20fps grain (cinema look)
      if (frame % 3 !== 0) {
        rafRef.current = requestAnimationFrame(drawGrain);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const imageData = ctx.createImageData(w, h);
      const d = imageData.data;

      for (let i = 0; i < d.length; i += 4) {
        // Sparse, slightly warm-tinted grain
        if (Math.random() < 0.06) {
          const v = Math.floor(Math.random() * 60);
          d[i]   = v + 10;  // slightly warm R
          d[i+1] = v;
          d[i+2] = v - 5;
          d[i+3] = Math.floor(Math.random() * 35 + 8); // low alpha
        } else {
          d[i+3] = 0;
        }
      }
      ctx.putImageData(imageData, 0, 0);
      rafRef.current = requestAnimationFrame(drawGrain);
    }

    rafRef.current = requestAnimationFrame(drawGrain);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [isClient]);

  if (!isClient) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position:       "fixed",
        inset:          0,
        width:          "100vw",
        height:         "100vh",
        pointerEvents:  "none",
        zIndex:         9980,
        opacity:        0.35,
        mixBlendMode:   "overlay",
        imageRendering: "pixelated",  // keep grain crisp when scaled up
      }}
    />
  );
}

// ─── Chromatic Vignette ───────────────────────────────────────────────────────

export function ChromaticVignette() {
  return (
    <div
      aria-hidden
      style={{
        position:      "fixed",
        inset:         0,
        zIndex:        9975,
        pointerEvents: "none",
        // Radial vignette
        background:    `
          radial-gradient(
            ellipse 90% 85% at 50% 50%,
            transparent 55%,
            rgba(4,3,2,0.4) 75%,
            rgba(2,1,1,0.7) 90%,
            rgba(0,0,0,0.88) 100%
          )
        `,
      }}
    />
  );
}

// ─── Master HDR/FX Component ──────────────────────────────────────────────────

export function HDRRendering() {
  const isClient = useIsClient();
  if (!isClient) return null;
  return (
    <>
      <WideGamutColors />
      <FilmGrain />
      <ChromaticVignette />
    </>
  );
}
