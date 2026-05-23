"use client";

import { useEffect, useRef, useState } from "react";
import { cinematicEngine } from "@/lib/cinematic/engine";

/**
 * CinematicCamera — Phase 6
 *
 * Wraps children in a camera rig.
 * - Attaches the cinematic scroll engine to the wrapper
 * - Renders letterbox bars (top + bottom widescreen bars)
 * - Manages vignette intensity via CSS custom property
 * - Adds a subtle film grain overlay
 */

interface CinematicCameraProps {
  children: React.ReactNode;
}

export function CinematicCamera({ children }: CinematicCameraProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [vignetteIntensity, setVignetteIntensity] = useState(0.6);

  useEffect(() => {
    if (!wrapperRef.current) return;
    cinematicEngine.boot(wrapperRef.current);

    const unsub = cinematicEngine.subscribe((state) => {
      setVignetteIntensity(state.vignette);
      // Also push to CSS variable for the .vignette-overlay in page.tsx
      document.documentElement.style.setProperty(
        "--vignette-intensity",
        String(Math.min(1, 0.7 + state.vignette * 0.3))
      );
    });

    return () => {
      unsub();
      cinematicEngine.destroy();
    };
  }, []);

  return (
    <>
      {/* Letterbox bars — cinematic widescreen feel */}
      <div
        className="letterbox-bar"
        aria-hidden="true"
        style={{
          position:   "fixed",
          top:        0,
          left:       0,
          right:      0,
          height:     0,
          background: "#000",
          zIndex:     100,
          transition: "height 0.8s cubic-bezier(0.4,0,0.2,1)",
          "--letterbox-height": "clamp(40px, 5vh, 70px)",
        } as React.CSSProperties}
      />
      <div
        className="letterbox-bar"
        aria-hidden="true"
        style={{
          position:   "fixed",
          bottom:     0,
          left:       0,
          right:      0,
          height:     0,
          background: "#000",
          zIndex:     100,
          transition: "height 0.8s cubic-bezier(0.4,0,0.2,1)",
          "--letterbox-height": "clamp(40px, 5vh, 70px)",
        } as React.CSSProperties}
      />

      {/* Dynamic vignette — intensity varies per shot */}
      <div
        aria-hidden="true"
        style={{
          position:      "fixed",
          inset:         0,
          zIndex:        90,
          pointerEvents: "none",
          background:    `radial-gradient(
            ellipse at center,
            transparent 30%,
            rgba(0,0,0,${0.55 + vignetteIntensity * 0.35}) 100%
          )`,
          transition: "background 1.5s ease",
        }}
      />

      {/* Film grain overlay */}
      <FilmGrain />

      {/* Camera rig wrapper — transforms applied here by engine */}
      <div
        ref={wrapperRef}
        style={{
          transformOrigin: "center center",
          willChange:      "transform, filter",
          position:        "relative",
        }}
      >
        {children}
      </div>
    </>
  );
}

/**
 * FilmGrain — Phase 6
 *
 * A subtle animated noise texture that gives the viewport a
 * celluloid / photographic feel. Uses SVG feTurbulence animated
 * via CSS — zero JS, full GPU.
 */
function FilmGrain() {
  return (
    <div
      aria-hidden="true"
      style={{
        position:      "fixed",
        inset:         0,
        zIndex:        95,
        pointerEvents: "none",
        opacity:       0.025,
        mixBlendMode:  "overlay",
      }}
    >
      <svg
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        style={{ position: "absolute", inset: 0 }}
      >
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="3"
            stitchTiles="stitch"
          >
            <animate
              attributeName="seed"
              from="0"
              to="100"
              dur="0.5s"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </div>
  );
}

/**
 * SceneTransitionFlash — Phase 6
 *
 * A brief flash / fade between major scene transitions.
 * More cinematic than hard cuts.
 */
export function SceneTransitionFlash({ sceneId }: { sceneId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const prevScene = useRef(sceneId);

  useEffect(() => {
    if (sceneId === prevScene.current || !ref.current) return;
    prevScene.current = sceneId;

    // Quick dip to black
    const el = ref.current;
    el.style.opacity    = "0.4";
    el.style.transition = "opacity 0.15s ease-in";

    const timer = setTimeout(() => {
      el.style.opacity    = "0";
      el.style.transition = "opacity 0.8s ease-out";
    }, 150);

    return () => clearTimeout(timer);
  }, [sceneId]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position:      "fixed",
        inset:         0,
        background:    "#000",
        zIndex:        99,
        pointerEvents: "none",
        opacity:       0,
      }}
    />
  );
}

/**
 * ChromaticAberration — Phase 6
 *
 * Subtle RGB split on the edges of the viewport, intensified
 * during emotional peaks (dissolution / coda).
 */
export function ChromaticAberration({ intensity = 0 }: { intensity?: number }) {
  if (intensity < 0.05) return null;

  const px = intensity * 4; // max 4px shift

  return (
    <div
      aria-hidden="true"
      style={{
        position:      "fixed",
        inset:         0,
        zIndex:        93,
        pointerEvents: "none",
        mixBlendMode:  "screen",
        opacity:       intensity * 0.35,
      }}
    >
      {/* Red channel ghost shifted right */}
      <div style={{
        position:   "absolute",
        inset:      0,
        background: "rgba(255,0,0,0.05)",
        transform:  `translateX(${px}px)`,
      }} />
      {/* Blue channel ghost shifted left */}
      <div style={{
        position:   "absolute",
        inset:      0,
        background: "rgba(0,0,255,0.05)",
        transform:  `translateX(-${px}px)`,
      }} />
    </div>
  );
}
