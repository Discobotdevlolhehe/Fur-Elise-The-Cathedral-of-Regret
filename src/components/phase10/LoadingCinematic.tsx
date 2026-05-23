"use client";

/**
 * Phase 10 — Loading Cinematic
 *
 * A theatrical loading screen that appears while assets hydrate.
 * Fades out once the experience store marks isLoading = false.
 * Features film-grain overlay, parchment reveal, and a progress
 * arc drawn in SVG to look like a wax-seal closing.
 */

import { useEffect, useRef, useState } from "react";
import { useExperienceStore } from "@/lib/store";

export function LoadingCinematic() {
  const isLoading    = useExperienceStore(s => s.isLoading);
  const [gone, setGone]     = useState(false);
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut]   = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Simulate loading progress, then check real isLoading state
  useEffect(() => {
    let p = 0;
    intervalRef.current = setInterval(() => {
      p = Math.min(p + (Math.random() * 8 + 3), 90);
      setProgress(p);
      if (!isLoading && p >= 90) {
        setProgress(100);
        clearInterval(intervalRef.current!);
        setTimeout(() => {
          setFadeOut(true);
          setTimeout(() => setGone(true), 1200);
        }, 400);
      }
    }, 120);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isLoading]);

  if (gone) return null;

  // SVG wax-seal arc
  const R = 28;
  const circ = 2 * Math.PI * R;
  const dash = (progress / 100) * circ;

  return (
    <div
      role="status"
      aria-label="Loading the Cathedral of Regret"
      aria-live="polite"
      style={{
        position:   "fixed",
        inset:      0,
        zIndex:     300,
        display:    "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#080604",
        opacity:    fadeOut ? 0 : 1,
        transition: "opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1)",
        pointerEvents: fadeOut ? "none" : "auto",
      }}
    >
      {/* Film grain overlay */}
      <div
        aria-hidden
        style={{
          position:   "absolute",
          inset:      0,
          opacity:    0.04,
          animation:  "grainShift 0.15s steps(1) infinite",
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Wax seal progress ring */}
      <div style={{ position: "relative", width: 72, height: 72, marginBottom: "2rem" }}>
        <svg
          width={72} height={72}
          viewBox="0 0 72 72"
          style={{ transform: "rotate(-90deg)" }}
          aria-hidden
        >
          {/* Track */}
          <circle cx={36} cy={36} r={R}
            fill="none" stroke="rgba(201,168,76,0.1)" strokeWidth="1.5" />
          {/* Progress arc */}
          <circle cx={36} cy={36} r={R}
            fill="none"
            stroke="rgba(201,168,76,0.7)"
            strokeWidth="1.5"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.15s ease" }}
          />
        </svg>
        {/* Seal icon center */}
        <div style={{
          position:  "absolute",
          inset:     0,
          display:   "flex",
          alignItems:"center",
          justifyContent:"center",
          fontSize:  "1.1rem",
          color:     "rgba(201,168,76,0.5)",
        }} aria-hidden>
          ✦
        </div>
      </div>

      {/* Title */}
      <p style={{
        fontFamily:    "IM Fell English, Georgia, serif",
        fontStyle:     "italic",
        color:         "rgba(201,168,76,0.5)",
        fontSize:      "0.7rem",
        letterSpacing: "0.35em",
        textTransform: "uppercase",
        marginBottom:  "0.5rem",
      }}>
        Ludwig van Beethoven
      </p>
      <h1 style={{
        fontFamily:    "IM Fell English, Georgia, serif",
        fontStyle:     "italic",
        color:         "rgba(242,217,176,0.7)",
        fontSize:      "1.8rem",
        fontWeight:    400,
        letterSpacing: "0.08em",
        marginBottom:  "0.3rem",
      }}>
        Für Elise
      </h1>
      <p style={{
        fontFamily: "serif",
        fontStyle:  "italic",
        color:      "rgba(180,150,90,0.35)",
        fontSize:   "0.65rem",
        letterSpacing: "0.2em",
      }}>
        The Cathedral of Regret
      </p>

      <style>{`
        @keyframes grainShift {
          0%  { background-position: 0 0; }
          25% { background-position: -30px -40px; }
          50% { background-position: 10px 60px; }
          75% { background-position: -20px 30px; }
        }
      `}</style>
    </div>
  );
}
