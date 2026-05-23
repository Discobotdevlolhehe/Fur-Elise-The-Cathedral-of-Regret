"use client";

import { useRef, useEffect, useState } from "react";
import { useExperienceStore } from "@/lib/store";
import { CandleRow, MicPermissionButton } from "@/components/environment/DOMCandles";
import { FloatingDust, EmberSparks }      from "@/components/environment/FloatingDust";
import { VolumetricLighting }             from "@/components/environment/VolumetricLighting";
import { useEmotionalVector }             from "@/hooks/useEmotionalVector";
// CathedralScene is already a next/dynamic ssr:false wrapper — safe to import directly.
// It contains ZERO R3F imports at module level; the actual R3F code is in CathedralSceneInner.tsx.
import { CathedralScene }                 from "@/components/environment/CathedralScene";

// ─── Rain on glass (DOM) ──────────────────────────────────────────────────────

function RainOverlay({ intensity }: { intensity: number }) {
  return (
    <div
      style={{
        position:      "absolute",
        inset:         0,
        pointerEvents: "none",
        zIndex:        2,
        overflow:      "hidden",
        opacity:       Math.min(0.55, intensity * 0.7),
        transition:    "opacity 3s ease",
      }}
      aria-hidden
    >
      <div
        style={{
          position:   "absolute",
          inset:      0,
          background: `repeating-linear-gradient(
            175deg,
            transparent 0px,
            transparent 5px,
            rgba(140,170,210,0.015) 5px,
            rgba(140,170,210,0.015) 6px
          )`,
          animation:  "rainStreaks 1.4s linear infinite",
        }}
      />
      <style jsx>{`
        @keyframes rainStreaks {
          from { background-position: 0 0; }
          to   { background-position: 0 80px; }
        }
      `}</style>
    </div>
  );
}

// ─── Window fog ───────────────────────────────────────────────────────────────

function WindowFog() {
  return (
    <div
      style={{
        position:      "fixed",
        top:           0, left: 0, right: 0,
        height:        "100vh",
        pointerEvents: "none",
        zIndex:        1,
      }}
      aria-hidden
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: "12%", height: "100%",
        background: "linear-gradient(to right, rgba(10,8,5,0.85), transparent)" }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: "12%", height: "100%",
        background: "linear-gradient(to left, rgba(10,8,5,0.85), transparent)" }} />
    </div>
  );
}

// ─── Cathedral Environment ────────────────────────────────────────────────────

export function CathedralEnvironment() {
  const scrollProgress = useExperienceStore(s => s.scrollProgress);
  const { intensity, scrollFrenzy } = useEmotionalVector();
  const [r3fReady, setR3fReady] = useState(false);

  // Short delay so React finishes hydration before the Canvas mounts
  useEffect(() => {
    const id = setTimeout(() => setR3fReady(true), 400);
    return () => clearTimeout(id);
  }, []);

  const rainIntensity = scrollFrenzy * 0.4 + intensity * 0.3 + 0.15;

  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }} aria-hidden>
        {/* CathedralScene is a next/dynamic(ssr:false) wrapper — r3fReady gate
            adds an extra safety margin but the dynamic import is the real guard */}
        {r3fReady && <CathedralScene scrollProgress={scrollProgress} />}
      </div>
      <WindowFog />
      <RainOverlay intensity={rainIntensity} />
      <MicPermissionButton />
    </>
  );
}

// ─── Local environment for letter sections ────────────────────────────────────

export function LocalEnvironment({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <CandleRow />
      <EmberSparks count={6} originX="calc(50% - 4rem)" />
      <EmberSparks count={6} originX="calc(50% + 4rem)" />
      <VolumetricLighting />
      <FloatingDust />
      {children}
    </div>
  );
}
