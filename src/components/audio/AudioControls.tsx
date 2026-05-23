"use client";

import { useEffect, useRef } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";

/**
 * AudioControls — Phase 4
 *
 * A fixed, Victorian-styled audio panel showing:
 *  - A play/mute toggle styled as a wax seal
 *  - Live BPM and theme indicator
 *  - Emotional vector bars (hesitation / frenzy / depth)
 *  - Volume slider (disguised as a manuscript marking)
 *
 * Fades in after curtain lifts.
 */
export function AudioControls() {
  const {
    isLoaded, isPlaying, audioEnabled, bpm, currentTheme,
    emotionalVec, toggleAudio, setVolume,
  } = useAudioEngine();

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!panelRef.current) return;
    // Subtle entrance after 8s (curtain has lifted by then)
    const t = setTimeout(() => {
      if (panelRef.current) {
        panelRef.current.style.opacity  = "1";
        panelRef.current.style.transform = "translateX(0)";
      }
    }, 8500);
    return () => clearTimeout(t);
  }, []);

  const THEME_LABELS: Record<string, string> = {
    silence: "Silentium",
    A:       "Thema Prima",
    B:       "Thema Secunda",
    coda:    "Coda Ultima",
  };

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label="Audio controls"
      style={{
        position:   "fixed",
        bottom:     "2rem",
        right:      "1.5rem",
        zIndex:     50,
        width:      "180px",
        padding:    "1.2rem 1rem",
        background: "linear-gradient(135deg, rgba(10,8,6,0.95), rgba(18,13,9,0.98))",
        border:     "1px solid rgba(201,168,76,0.2)",
        borderRadius: "2px",
        boxShadow:  "0 0 40px rgba(0,0,0,0.8), inset 0 0 20px rgba(201,168,76,0.03)",
        opacity:    0,
        transform:  "translateX(20px)",
        transition: "opacity 1.5s ease, transform 1.5s ease",
      }}
    >
      {/* Panel title */}
      <p style={{
        fontFamily:    "Georgia, serif",
        fontSize:      "0.55rem",
        letterSpacing: "0.3em",
        color:         "rgba(201,168,76,0.5)",
        textTransform: "uppercase",
        marginBottom:  "0.8rem",
        textAlign:     "center",
      }}>
        Musica Perpetua
      </p>

      {/* Wax-seal toggle button */}
      <button
        onClick={() => { void toggleAudio(); }}
        disabled={!isLoaded}
        aria-label={audioEnabled ? "Mute music" : "Play music"}
        style={{
          display:      "block",
          margin:       "0 auto 1rem",
          width:        "48px",
          height:       "48px",
          borderRadius: "50%",
          border:       `2px solid ${audioEnabled ? "rgba(201,168,76,0.6)" : "rgba(201,168,76,0.15)"}`,
          background:   audioEnabled
            ? "radial-gradient(circle at 40% 35%, rgba(201,168,76,0.25), rgba(120,80,20,0.15))"
            : "radial-gradient(circle at 40% 35%, rgba(30,20,10,0.8), rgba(10,8,6,0.9))",
          cursor:       "none",
          transition:   "all 0.6s ease",
          boxShadow:    audioEnabled
            ? "0 0 20px rgba(201,168,76,0.15), inset 0 0 8px rgba(201,168,76,0.1)"
            : "none",
          position:     "relative",
          overflow:     "hidden",
        }}
      >
        {/* Flame icon when playing, silent icon when muted */}
        <span style={{
          position:  "absolute",
          inset:     0,
          display:   "flex",
          alignItems:"center",
          justifyContent: "center",
          fontSize:  "1.1rem",
          color:     audioEnabled ? "rgba(201,168,76,0.9)" : "rgba(201,168,76,0.25)",
          transition:"all 0.4s ease",
        }}>
          {!isLoaded ? "◌" : audioEnabled ? "♩" : "♭"}
        </span>

        {/* Ripple animation when playing */}
        {isPlaying && (
          <span style={{
            position:     "absolute",
            inset:        "-4px",
            borderRadius: "50%",
            border:       "1px solid rgba(201,168,76,0.15)",
            animation:    "audioRipple 2s ease-out infinite",
          }} />
        )}
      </button>

      {/* Theme label */}
      <p style={{
        fontFamily:  "Georgia, serif",
        fontStyle:   "italic",
        fontSize:    "0.62rem",
        color:       "rgba(242,217,176,0.5)",
        textAlign:   "center",
        marginBottom:"0.8rem",
        minHeight:   "1em",
        transition:  "opacity 0.8s ease",
      }}>
        {THEME_LABELS[currentTheme] ?? currentTheme}
      </p>

      {/* BPM indicator */}
      {isPlaying && (
        <p style={{
          fontFamily:    "monospace",
          fontSize:      "0.55rem",
          color:         "rgba(201,168,76,0.3)",
          textAlign:     "center",
          letterSpacing: "0.15em",
          marginBottom:  "0.9rem",
        }}>
          ♩ = {Math.round(bpm)}
        </p>
      )}

      {/* Emotional vector bars */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        {[
          { label: "Hesitation", value: emotionalVec.hesitation,   color: "rgba(180,140,90,0.6)"  },
          { label: "Frenzy",     value: emotionalVec.scrollFrenzy, color: "rgba(220,100,60,0.5)"  },
          { label: "Depth",      value: emotionalVec.readingDepth,  color: "rgba(100,180,160,0.5)" },
        ].map(({ label, value, color }) => (
          <div key={label}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
              <span style={{ fontFamily: "Georgia, serif", fontSize: "0.48rem", color: "rgba(201,168,76,0.35)", letterSpacing: "0.12em" }}>
                {label.toUpperCase()}
              </span>
              <span style={{ fontFamily: "monospace", fontSize: "0.48rem", color: "rgba(201,168,76,0.25)" }}>
                {(value * 100).toFixed(0)}
              </span>
            </div>
            <div style={{
              height:     "2px",
              background: "rgba(201,168,76,0.08)",
              borderRadius: "1px",
              overflow:   "hidden",
            }}>
              <div style={{
                height:     "100%",
                width:      `${value * 100}%`,
                background: color,
                borderRadius: "1px",
                transition: "width 0.3s ease",
              }} />
            </div>
          </div>
        ))}
      </div>

      {/* Volume slider */}
      <div style={{ marginTop: "1rem" }}>
        <p style={{ fontFamily: "Georgia, serif", fontSize: "0.48rem", color: "rgba(201,168,76,0.3)", letterSpacing: "0.12em", marginBottom: "4px" }}>
          VOLUME
        </p>
        <input
          type="range"
          min={-30}
          max={-4}
          defaultValue={-12}
          step={1}
          onChange={e => setVolume(Number(e.target.value))}
          aria-label="Volume"
          style={{
            width:      "100%",
            accentColor:"rgba(201,168,76,0.7)",
            cursor:     "none",
          }}
        />
      </div>

      <style jsx>{`
        @keyframes audioRipple {
          0%   { transform: scale(1);   opacity: 0.6; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
