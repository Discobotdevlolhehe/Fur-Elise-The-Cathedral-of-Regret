"use client";

import { useEffect, useMemo, useRef } from "react";
import { useEmotionalVector }         from "@/hooks/useEmotionalVector";
import { usePerformance }             from "@/components/phase10/GPUFallback";

function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

interface DustMote {
  id:    number;
  left:  number;
  top:   number;
  size:  number;
  dur:   number;
  delay: number;
  dx:    number;
  dy:    number;
  dr:    number;
  layer: "near" | "mid" | "far";
}

function generateMotes(count: number): DustMote[] {
  return Array.from({ length: count }, (_, i) => {
    const r = prng(i * 6271 + 9999);
    const layer = r() < 0.2 ? "near" : r() < 0.5 ? "mid" : "far";
    return {
      id:    i,
      left:  r() * 100,
      top:   r() * 120 - 10,
      // OPTIMISATION: slightly smaller particles (less GPU fill rate)
      size:  layer === "near" ? r() * 2 + 1.2 : layer === "mid" ? r() * 1.2 + 0.7 : r() * 0.6 + 0.3,
      dur:   r() * 16 + 12,   // slower = fewer CSS calc cycles per second
      delay: r() * 12,
      dx:    (r() - 0.5) * 60,
      dy:    -(r() * 120 + 30),
      dr:    r() * 480 - 240, // reduced rotation range
      layer,
    };
  });
}

// OPTIMISATION: generate max pool at module level (done once, not per render)
const MOTES_POOL = generateMotes(55);

const LAYER_ALPHA: Record<DustMote["layer"], string> = {
  near: "rgba(255, 230, 160, 0.5)",
  mid:  "rgba(242, 210, 150, 0.3)",
  far:  "rgba(220, 190, 130, 0.15)",
};

export function FloatingDust() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { intensity, scrollFrenzy } = useEmotionalVector();
  const { particleMult, reducedFX }  = usePerformance();

  // ALL hooks must come before any conditional return (Rules of Hooks)
  useEffect(() => {
    if (!containerRef.current || reducedFX) return;
    const speed = 1 + scrollFrenzy * 0.5 + intensity * 0.25;
    containerRef.current.style.setProperty("--dust-speed", `${speed}`);
  }, [intensity, scrollFrenzy, reducedFX]);

  // OPTIMISATION: skip rendering entirely on tier ≤1
  if (reducedFX) return null;

  const moteCount    = Math.max(6, Math.round(55 * particleMult));
  const visibleMotes = MOTES_POOL.slice(0, moteCount);

  return (
    <div
      ref={containerRef}
      style={{
        position:      "absolute",
        inset:         0,
        overflow:      "hidden",
        pointerEvents: "none",
        zIndex:        3,
        // OPTIMISATION: promote to its own compositing layer
        willChange:    "transform",
        contain:       "strict",
      }}
      aria-hidden
    >
      {visibleMotes.map(m => (
        <div
          key={m.id}
          style={{
            position:     "absolute",
            left:         `${m.left}%`,
            top:          `${m.top}%`,
            width:        `${m.size}px`,
            height:       `${m.size}px`,
            borderRadius: "50%",
            background:   LAYER_ALPHA[m.layer],
            // OPTIMISATION: only near-layer motes get boxShadow (cheaper on GPU)
            boxShadow:    m.layer === "near"
              ? `0 0 ${m.size * 1.5}px rgba(255,200,80,0.2)`
              : undefined,
            animation:    `dustMoteFloat ${m.dur}s ease-in-out ${m.delay}s infinite`,
            willChange:   "transform, opacity",
            // OPTIMISATION: tell browser to sub-pixel-align these
            transform:    "translateZ(0)",
            "--mote-dx":  `${m.dx}px`,
            "--mote-dy":  `${m.dy}px`,
            "--mote-dr":  `${m.dr}deg`,
          } as React.CSSProperties}
        />
      ))}

      <style jsx>{`
        @keyframes dustMoteFloat {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 0.6; }
          100% {
            transform: translate3d(var(--mote-dx), var(--mote-dy), 0) rotate(var(--mote-dr));
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

// ─── Ember sparks ──────────────────────────────────────────────────────────────

interface EmberProps { count?: number; originX: string; }

function generateEmbers(count: number, seed: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = prng(i * 3337 + seed);
    return {
      id:    i,
      dx:    (r() - 0.5) * 24,
      dur:   r() * 1.6 + 1.2,
      delay: r() * 3,
      size:  r() * 1 + 0.4,
    };
  });
}

export function EmberSparks({ count = 6, originX }: EmberProps) {
  const embers = useMemo(
    () => generateEmbers(count, originX.charCodeAt(0)),
    [count, originX],
  );

  return (
    <div
      style={{ position: "absolute", bottom: "50%", left: originX, width: "1px", pointerEvents: "none", zIndex: 9 }}
      aria-hidden
    >
      {embers.map(e => (
        <div
          key={e.id}
          style={{
            position:     "absolute",
            bottom:       0,
            left:         0,
            width:        `${e.size}px`,
            height:       `${e.size}px`,
            borderRadius: "50%",
            background:   "rgba(255, 200, 60, 0.9)",
            animation:    `emberRise ${e.dur}s ease-out ${e.delay}s infinite`,
            willChange:   "transform, opacity",
            "--ember-dx": `${e.dx}px`,
          } as React.CSSProperties}
        />
      ))}

      <style jsx>{`
        @keyframes emberRise {
          0%   { transform: translate3d(0, 0, 0); opacity: 0.9; }
          60%  { opacity: 0.5; }
          100% { transform: translate3d(var(--ember-dx), -55px, 0) scale(0.2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}