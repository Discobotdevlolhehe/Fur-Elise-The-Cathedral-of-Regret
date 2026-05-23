"use client";

/**
 * Phase 7 — Advanced Visual FX
 *
 * HYDRATION FIX: All Math.random()-based particle data is computed
 * exclusively on the client (useIsClient guard + seeded useMemo).
 * This eliminates the SSR ↔ client attribute mismatch that caused
 * React's tree-hydration warning.
 */

import { useEffect, useRef, useState, useMemo } from "react";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import { useExperienceStore }  from "@/lib/store";
import { useIsClient }         from "@/hooks/useIsClient";
import { usePerformance }      from "@/components/phase10/GPUFallback";

// ─── Depth of Field Blur ──────────────────────────────────────────────────────

export function DepthOfFieldBlur({ children }: { children: React.ReactNode }) {
  const scrollProgress = useExperienceStore(s => s.scrollProgress);
  const { intensity }  = useEmotionalVector();

  const edgeFactor = Math.pow(Math.abs(scrollProgress - 0.5) * 2, 2.5);
  // OPTIMISATION: cap blur at 1.5px (was 2.4px) — blur is one of the most
  // expensive CSS filters; even 1px less is ~15% cheaper on fill-rate limited GPUs
  const blurPx     = edgeFactor * 1.5 + intensity * 0.5;
  const brightness = 1 - edgeFactor * 0.06;

  return (
    <div
      style={{
        filter:     `blur(${blurPx.toFixed(1)}px) brightness(${brightness.toFixed(2)})`,
        // OPTIMISATION: longer transition means fewer intermediate paint calls
        transition: "filter 1.6s cubic-bezier(0.4, 0, 0.2, 1)",
        willChange: "filter",
      }}
    >
      {children}
    </div>
  );
}

// ─── Dynamic Fog ──────────────────────────────────────────────────────────────

function FogLayer({
  opacity, speed, yPos, blur, seed,
}: { opacity: number; speed: number; yPos: string; blur: number; seed: number }) {
  return (
    <div
      aria-hidden
      style={{
        position:   "absolute",
        left:       "-10%",
        width:      "120%",
        top:        yPos,
        height:     "18%",
        pointerEvents: "none",
        filter:     `blur(${blur}px)`,
        opacity,
        animation:  `fogDrift-${seed} ${speed}s linear infinite`,
        background: `radial-gradient(ellipse 80% 50% at 50% 50%, rgba(180,160,130,0.10) 0%, transparent 70%)`,
        willChange: "transform",   // OPTIMISATION: GPU compositing layer
      }}
    />
  );
}

export function DynamicFog() {
  const { intensity } = useEmotionalVector();
  const baseFog = 0.3 + intensity * 0.5;

  // OPTIMISATION: only 2 fog layers (was 4) — each layer = extra CSS filter pass
  const layers = useMemo(() => [
    { opacity: baseFog * 0.55, speed: 30, yPos: "18%",  blur: 10, seed: 1 },
    { opacity: baseFog * 0.35, speed: 45, yPos: "65%",  blur: 16, seed: 3 },
  ], [baseFog]);

  return (
    <div
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 5, overflow: "hidden" }}
    >
      <style>{`
        @keyframes fogDrift-1 { from { transform: translateX(0%);  } to { transform: translateX(15%);  } }
        @keyframes fogDrift-2 { from { transform: translateX(0%);  } to { transform: translateX(-12%); } }
        @keyframes fogDrift-3 { from { transform: translateX(-5%); } to { transform: translateX(18%);  } }
        @keyframes fogDrift-4 { from { transform: translateX(8%);  } to { transform: translateX(-10%); } }
      `}</style>
      {layers.map(l => <FogLayer key={l.seed} {...l} />)}
    </div>
  );
}

// ─── Fire Embers ──────────────────────────────────────────────────────────────

interface Ember {
  id:     number;
  x:      number;
  startY: number;
  size:   number;
  dur:    number;
  delay:  number;
  drift:  number;
  color:  string;
}

/** Seeded pseudo-random — produces consistent values between SSR and client. */
function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

export function FireEmbers({
  count    = 18,
  originX  = "50%",
  intensity = 0.5,
}: {
  count?:     number;
  originX?:   string;
  intensity?: number;
}) {
  const isClient = useIsClient();

  // On SSR and first client render: stable seed-based data.
  // After mount, we switch to Math.random() for natural variation.
  const [useRandom, setUseRandom] = useState(false);
  useEffect(() => { setUseRandom(true); }, []);

  const embers = useMemo<Ember[]>(() => {
    const COLORS = ["#ff9a30", "#ffcc55", "#ff6615", "#ffaa40", "#ff7722"];
    const base   = parseFloat(originX);
    return Array.from({ length: count }, (_, i) => {
      const r = (n: number) => useRandom ? Math.random() : seededRandom(i * 7 + n);
      return {
        id:     i,
        x:      base + (r(0) - 0.5) * 8,
        startY: r(1) * 20,
        size:   1 + r(2) * 2.5,
        dur:    2.5 + r(3) * 3,
        delay:  r(4) * 4,
        drift:  (r(5) - 0.5) * 60,
        color:  COLORS[Math.floor(r(6) * COLORS.length)],
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, originX, useRandom]);

  if (!isClient || intensity < 0.1) return null;

  return (
    <div
      aria-hidden
      style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        height: "100%", pointerEvents: "none", zIndex: 7, overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes emberRise {
          0%   { transform: translateY(0px) translateX(0px) scale(1);   opacity: 0.9; }
          30%  { opacity: 0.7; }
          70%  { opacity: 0.4; }
          100% { transform: translateY(-120px) translateX(var(--drift)) scale(0.2); opacity: 0; }
        }
      `}</style>
      {embers.map(e => (
        <div
          key={e.id}
          style={{
            position:     "absolute",
            left:         `${e.x}%`,
            bottom:       `${e.startY}px`,
            width:        `${e.size}px`,
            height:       `${e.size}px`,
            borderRadius: "50%",
            background:   e.color,
            boxShadow:    `0 0 ${e.size * 3}px ${e.color}`,
            opacity:      intensity * 0.85,
            animation:    `emberRise ${e.dur}s ease-out ${e.delay}s infinite`,
            "--drift":    `${e.drift}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ─── Cloth Tear ────────────────────────────────────────────────────────────────

export function ClothTear({ active }: { active: boolean }) {
  const ref = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const path = ref.current;
    if (active) {
      path.style.transition = "none";
      path.setAttribute("d", "M400 0 L400 800");
      requestAnimationFrame(() => {
        path.style.transition = "d 1.2s cubic-bezier(0.4, 0, 0.2, 1)";
        path.setAttribute("d",
          "M0 0 C80 80, 120 120, 60 200 S0 280, 80 360 S160 440, 40 520 S-40 600, 60 700 L60 800 " +
          "M800 0 C720 80, 680 120, 740 200 S800 280, 720 360 S640 440, 760 520 S840 600, 740 700 L740 800"
        );
      });
    }
  }, [active]);

  return (
    <svg
      aria-hidden
      viewBox="0 0 800 800"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        position: "fixed", inset: 0, width: "100vw", height: "100vh",
        pointerEvents: "none", zIndex: 98,
        opacity: active ? 1 : 0, transition: "opacity 0.5s ease",
      }}
    >
      <path ref={ref} d="M400 0 L400 800"
        stroke="rgba(20,12,4,0.8)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
      <path d="M400 0 L400 800"
        stroke="rgba(0,0,0,0.3)" strokeWidth="8" fill="none" vectorEffect="non-scaling-stroke"
        style={{ filter: "blur(3px)" }} />
    </svg>
  );
}

// ─── Water Droplets (hydration-safe) ──────────────────────────────────────────

interface Droplet {
  id:     number;
  x:      number;
  y:      number;
  size:   number;
  speed:  number;
  delay:  number;  // ← moved inside data, NOT inline in JSX
}

export function WaterDroplets({ count = 12 }: { count?: number }) {
  const isClient = useIsClient();
  const [useRandom, setUseRandom] = useState(false);
  useEffect(() => { setUseRandom(true); }, []);

  const droplets = useMemo<Droplet[]>(() => {
    return Array.from({ length: count }, (_, i) => {
      const r = (n: number) => useRandom ? Math.random() : seededRandom(i * 11 + n);
      return {
        id:    i,
        x:     10 + r(0) * 80,
        y:     r(1) * 60,
        size:  8 + r(2) * 20,
        speed: 8 + r(3) * 16,
        delay: r(4) * 10,   // ← stable seed or Math.random(), but NOT inline
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, useRandom]);

  // Don't render particles during SSR / hydration
  if (!isClient) return null;

  return (
    <div
      aria-hidden
      style={{
        position: "fixed", top: 0, left: 0, right: 0, height: "100vh",
        pointerEvents: "none", zIndex: 3, overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes dropletSlide {
          0%   { transform: translateY(0);    opacity: 0.7; }
          60%  { opacity: 0.5; }
          100% { transform: translateY(80vh); opacity: 0;   }
        }
      `}</style>
      {droplets.map(d => (
        <div
          key={d.id}
          style={{
            position:       "absolute",
            left:           `${d.x}%`,
            top:            `${d.y}%`,
            width:          `${d.size}px`,
            height:         `${d.size * 1.6}px`,
            borderRadius:   "50% 50% 50% 50% / 40% 40% 60% 60%",
            background:     "radial-gradient(ellipse at 35% 35%, rgba(255,255,255,0.25), rgba(150,180,220,0.08) 60%, transparent)",
            backdropFilter: "blur(0.5px)",
            boxShadow:      "inset 0 1px 2px rgba(255,255,255,0.2), 0 1px 3px rgba(0,0,0,0.3)",
            animation:      `dropletSlide ${d.speed}s ease-in ${d.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Master FX Component ──────────────────────────────────────────────────────

export function AdvancedFX() {
  const currentScene = useExperienceStore(s => s.currentScene);
  const { intensity } = useEmotionalVector();
  const { particleMult, reducedFX, webglEnabled } = usePerformance();

  const [tearActive, setTearActive] = useState(false);
  const prevScene = useRef(currentScene);

  useEffect(() => {
    if (currentScene !== prevScene.current) {
      prevScene.current = currentScene;
      if (currentScene === "dissolution" || currentScene === "coda") {
        setTearActive(true);
        setTimeout(() => setTearActive(false), 2000);
      }
    }
  }, [currentScene]);

  // OPTIMISATION: lower base particle counts
  const dropletCount = Math.max(2, Math.round(8 * particleMult));
  const emberCount   = Math.max(3, Math.round(12 * particleMult));

  return (
    <>
      {!reducedFX && (
        <div
          style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 4 }}
          aria-hidden
        >
          <DynamicFog />
        </div>
      )}

      <WaterDroplets count={dropletCount} />

      {!reducedFX && (
        <div
          style={{
            position: "fixed", bottom: "15vh", left: 0, right: 0,
            height: "25vh", pointerEvents: "none", zIndex: 6,
          }}
          aria-hidden
        >
          <FireEmbers count={emberCount} originX="42%" intensity={intensity * 0.6 + 0.2} />
          <FireEmbers count={emberCount} originX="58%" intensity={intensity * 0.6 + 0.2} />
        </div>
      )}

      <ClothTear active={tearActive} />
    </>
  );
}
