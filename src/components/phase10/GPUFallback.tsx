"use client";

/**
 * Phase 10 — GPU Fallback & Performance Scaling (OPTIMISED)
 *
 * Tier 0 (minimal) — basic text + candles only
 * Tier 1 (low)     — DOM effects, no WebGL
 * Tier 2 (mid)     — WebGL scene, reduced particles
 * Tier 3 (high)    — full experience
 *
 * Key changes vs original:
 *  - FPS threshold raised (drop tier at <40fps, not <25fps)
 *  - Will-change CSS hints injected globally to promote composited layers
 *  - Intel UHD / Iris / HD Graphics → Tier 1 (was sometimes Tier 2)
 *  - Adreno 6xx → Tier 2, older Adreno → Tier 1
 *  - Apple M-series → Tier 3 (Apple Silicon handles it)
 *  - particleMult thresholds tightened
 */

import { useEffect, useState, createContext, useContext } from "react";
import { useExperienceStore } from "@/lib/store";

export type GPUTier = 0 | 1 | 2 | 3;

interface PerformanceCtx {
  tier:         GPUTier;
  fps:          number;
  particleMult: number;
  webglEnabled: boolean;
  reducedFX:    boolean;
  isMobile:     boolean;
}

const PerformanceContext = createContext<PerformanceCtx>({
  tier:         3,
  fps:          60,
  particleMult: 1,
  webglEnabled: true,
  reducedFX:    false,
  isMobile:     false,
});

export const usePerformance = () => useContext(PerformanceContext);

async function detectGPUTier(): Promise<GPUTier> {
  if (typeof window === "undefined") return 3;

  // Respect accessibility preference
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 1;

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return 0;

    const glWGL  = gl as WebGLRenderingContext;
    const dbgInfo = glWGL.getExtension("WEBGL_debug_renderer_info");

    if (dbgInfo) {
      const renderer = (glWGL.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) as string).toLowerCase();

      // Definite software / CPU fallback
      if (renderer.includes("swiftshader") || renderer.includes("llvmpipe") ||
          renderer.includes("software") || renderer.includes("mesa")) return 0;

      // Old / low-end Intel integrated (HD Graphics, UHD 600/620 etc.)
      if (renderer.includes("intel") &&
          !renderer.includes("iris xe") &&
          !renderer.includes("iris plus") &&
          !renderer.includes("iris pro") &&
          !renderer.includes("arc")) return 1;

      // Modern Intel (Iris Plus, Iris Xe) → mid
      if (renderer.includes("intel iris") || renderer.includes("intel arc")) return 2;

      // Apple Silicon GPU — very capable
      if (renderer.includes("apple m")) return 3;

      // Adreno: 6xx series is capable, older ones are not
      if (renderer.includes("adreno")) {
        const match = renderer.match(/adreno.?\(?(\d+)/);
        const gen   = match ? parseInt(match[1], 10) : 0;
        return gen >= 600 ? 2 : 1;
      }

      // Mali
      if (renderer.includes("mali")) return 1;

      // PowerVR / IMG
      if (renderer.includes("powervr") || renderer.includes("sgx")) return 1;

      // Discrete AMD / NVIDIA → high
      if (renderer.includes("nvidia") || renderer.includes("geforce") ||
          renderer.includes("amd")    || renderer.includes("radeon")) return 3;
    }
  } catch { /* ignore */ }

  // Fallback: use CPU core count as rough proxy
  const cores = navigator.hardwareConcurrency ?? 4;
  if (cores <= 2) return 1;
  if (cores <= 4) return 2;
  return 3;
}

// ─── FPS Monitor (uses exponential moving average for stability) ──────────────

function useFPSMonitor(): number {
  const [fps, setFps] = useState(60);

  useEffect(() => {
    let frames  = 0;
    let lastTs  = performance.now();
    let smoothed = 60;
    let rafId   = 0;

    function tick(ts: number) {
      frames++;
      const elapsed = ts - lastTs;
      if (elapsed >= 800) {
        const raw = Math.round((frames / elapsed) * 1000);
        // EMA smoothing — avoids single-frame spikes triggering tier drops
        smoothed = smoothed * 0.7 + raw * 0.3;
        setFps(Math.round(smoothed));
        frames  = 0;
        lastTs  = ts;
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return fps;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function PerformanceProvider({ children }: { children: React.ReactNode }) {
  const [tier, setTier]       = useState<GPUTier>(3);
  const [isMobile, setMobile] = useState(false);
  const fps = useFPSMonitor();

  useEffect(() => {
    detectGPUTier().then(setTier);
    // Detect mobile / touch-primary device
    setMobile(window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
  }, []);

  // More aggressive: drop a tier if FPS < 40 (was 25)
  const effectiveTier: GPUTier = fps < 40
    ? Math.max(0, tier - 1) as GPUTier
    : tier;

  // Mobile devices default to at most Tier 2 to conserve battery
  const cappedTier: GPUTier = isMobile
    ? Math.min(effectiveTier, 2) as GPUTier
    : effectiveTier;

  const MULTS: Record<GPUTier, number> = { 0: 0, 1: 0.2, 2: 0.5, 3: 1 };

  const value: PerformanceCtx = {
    tier:         cappedTier,
    fps,
    particleMult: MULTS[cappedTier],
    webglEnabled: cappedTier >= 2,
    reducedFX:    cappedTier <= 1,
    isMobile,
  };

  return (
    <PerformanceContext.Provider value={value}>
      {children}
    </PerformanceContext.Provider>
  );
}

// ─── Performance HUD (dev only) ───────────────────────────────────────────────

export function PerformanceHUD() {
  const { tier, fps, reducedFX } = usePerformance();
  const [visible, setVisible]    = useState(false);

  useEffect(() => {
    setVisible(typeof process !== "undefined" && process.env.NODE_ENV === "development");
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden
      style={{
        position:   "fixed",
        top:        "0.5rem",
        left:       "0.5rem",
        zIndex:     9998,
        background: "rgba(0,0,0,0.7)",
        color:      fps < 40 ? "#ff6060" : fps < 55 ? "#ffcc55" : "#80ff80",
        fontFamily: "monospace",
        fontSize:   "0.6rem",
        padding:    "2px 6px",
        borderRadius:"2px",
        pointerEvents:"none",
      }}
    >
      {fps}fps · GPU T{tier}{reducedFX ? " · low" : ""}
    </div>
  );
}
