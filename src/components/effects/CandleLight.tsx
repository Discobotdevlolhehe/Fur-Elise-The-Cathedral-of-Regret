"use client";

import { useEffect, useRef } from "react";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";

interface CandleLightProps {
  /** Where the candle sits — top portion of letter scene */
  intensity?: number;
}

/**
 * Renders a warm candlelight radial glow that:
 * - Flickers naturally via CSS keyframes
 * - Shifts laterally in response to cursor X position
 * - Blooms with emotional intensity (scroll depth × hesitation)
 *
 * Pure DOM + CSS transforms — no canvas, no Three.js overhead.
 */
export function CandleLight({ intensity = 0 }: CandleLightProps) {
  const flameRef = useRef<HTMLDivElement>(null);
  const haloRef  = useRef<HTMLDivElement>(null);
  const { hesitation, scrollFrenzy, intensity: emotionalIntensity } = useEmotionalVector();

  // Track cursor X and shift the flame
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onMove = (e: MouseEvent) => {
      if (!flameRef.current || !haloRef.current) return;
      const cx  = window.innerWidth / 2;
      const dx  = (e.clientX - cx) / cx; // –1 … +1
      const tiltX = dx * 8; // degrees
      const offsetX = dx * 12; // px lateral shift

      flameRef.current.style.transform = `translateX(calc(-50% + ${offsetX}px)) rotate(${tiltX}deg)`;
      haloRef.current.style.transform  = `translateX(calc(-50% + ${offsetX * 0.4}px))`;
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Bloom size reacts to emotional state
  const bloom = 1 + emotionalIntensity * 0.6 + hesitation * 0.4;
  const flicker = scrollFrenzy > 0.3 ? "candleFlickerAgitated 0.3s ease-in-out infinite" : "candleFlicker 3s ease-in-out infinite";

  return (
    <div
      style={{
        position:       "absolute",
        top:            0,
        left:           "50%",
        transform:      "translateX(-50%)",
        width:          "1px",
        height:         "140px",
        pointerEvents:  "none",
        zIndex:         5,
      }}
      aria-hidden
    >
      {/* Candle stick */}
      <div style={{
        position:   "absolute",
        bottom:     0,
        left:       "50%",
        transform:  "translateX(-50%)",
        width:      "6px",
        height:     "60px",
        background: "linear-gradient(to bottom, #d4b896, #a8845a)",
        borderRadius: "2px 2px 1px 1px",
        boxShadow:  "inset -1px 0 0 rgba(0,0,0,0.15)",
      }} />

      {/* Wick */}
      <div style={{
        position:   "absolute",
        bottom:     58,
        left:       "50%",
        transform:  "translateX(-50%)",
        width:      "1px",
        height:     "6px",
        background: "#2a1a08",
      }} />

      {/* Outer halo — large, soft, responds to cursor */}
      <div
        ref={haloRef}
        style={{
          position:      "absolute",
          bottom:        52,
          left:          "50%",
          transform:     "translateX(-50%)",
          width:         `${300 * bloom}px`,
          height:        `${300 * bloom}px`,
          background:    "radial-gradient(ellipse at 50% 80%, rgba(255,160,40,0.10) 0%, rgba(255,100,0,0.04) 35%, transparent 70%)",
          borderRadius:  "50%",
          transition:    "width 0.8s ease, height 0.8s ease",
          willChange:    "transform, width, height",
        }}
      />

      {/* Inner warm corona */}
      <div style={{
        position:     "absolute",
        bottom:       52,
        left:         "50%",
        transform:    "translateX(-50%)",
        width:        "80px",
        height:       "80px",
        background:   "radial-gradient(ellipse at 50% 75%, rgba(255,200,80,0.22) 0%, transparent 70%)",
        borderRadius: "50%",
        animation:    flicker,
      }} />

      {/* Flame body */}
      <div
        ref={flameRef}
        style={{
          position:       "absolute",
          bottom:         58,
          left:           "50%",
          transform:      "translateX(-50%)",
          width:          "10px",
          height:         "22px",
          background:     "radial-gradient(ellipse at 50% 85%, #fff7e0 0%, #ffb830 35%, #ff6000 70%, transparent 100%)",
          borderRadius:   "50% 50% 30% 30% / 60% 60% 40% 40%",
          animation:      flicker,
          filter:         "blur(0.5px)",
          willChange:     "transform",
          transition:     "transform 0.15s ease-out",
        }}
      />

      {/* Flame tip flare */}
      <div style={{
        position:     "absolute",
        bottom:       74,
        left:         "50%",
        transform:    "translateX(-50%)",
        width:        "4px",
        height:       "10px",
        background:   "radial-gradient(ellipse at 50% 100%, rgba(200,240,255,0.9) 0%, transparent 100%)",
        borderRadius: "50%",
        animation:    flicker,
        filter:       "blur(0.5px)",
      }} />

      <style jsx>{`
        @keyframes candleFlicker {
          0%,100% { opacity: 0.95; transform: translateX(-50%) scaleX(1)   scaleY(1); }
          20%      { opacity: 0.80; transform: translateX(calc(-50% - 1px)) scaleX(0.95) scaleY(0.97); }
          40%      { opacity: 1;    transform: translateX(calc(-50% + 1px)) scaleX(1.04) scaleY(1.03); }
          60%      { opacity: 0.88; transform: translateX(-50%) scaleX(0.97) scaleY(0.98); }
          80%      { opacity: 0.98; transform: translateX(calc(-50% + 0.5px)) scaleX(1.01) scaleY(1.01); }
        }
        @keyframes candleFlickerAgitated {
          0%,100% { opacity: 0.7; transform: translateX(calc(-50% - 2px)) scaleX(0.9) scaleY(0.93); }
          33%     { opacity: 1;   transform: translateX(calc(-50% + 3px)) scaleX(1.08) scaleY(1.05); }
          66%     { opacity: 0.8; transform: translateX(-50%) scaleX(0.96) scaleY(0.97); }
        }
      `}</style>
    </div>
  );
}
