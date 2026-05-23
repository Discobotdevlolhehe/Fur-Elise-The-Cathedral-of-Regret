"use client";

import { useCandlePhysics, useMicPermission, type FlameState } from "@/lib/physics/candlePhysics";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";

// ─── Single DOM Candle ────────────────────────────────────────────────────────

interface DOMCandleProps {
  flame: FlameState;
  style?: React.CSSProperties;
  scale?: number;
}

export function DOMCandle({ flame, style, scale = 1 }: DOMCandleProps) {
  const h  = 60 * scale;
  const wc = 6  * scale;
  const hf = 22 * scale;
  const wf = 10 * scale;

  return (
    <div
      style={{
        position:      "relative",
        width:         `${wc}px`,
        height:        `${h + hf + 20}px`,
        pointerEvents: "none",
        ...style,
      }}
      aria-hidden
    >
      {/* Outer halo — very soft glow pool */}
      <div
        style={{
          position:     "absolute",
          bottom:       h - 4,
          left:         "50%",
          transform:    "translateX(-50%)",
          width:        `${flame.glowSize * scale}px`,
          height:       `${flame.glowSize * scale}px`,
          borderRadius: "50%",
          background:   `radial-gradient(ellipse at 50% 75%, rgba(255,160,40,${flame.glowAlpha}) 0%, rgba(255,100,0,0.02) 50%, transparent 70%)`,
          transition:   "width 0.4s ease, height 0.4s ease",
        }}
      />

      {/* Inner corona */}
      <div
        style={{
          position:     "absolute",
          bottom:       h + 2,
          left:         "50%",
          transform:    `translateX(-50%) rotate(${flame.tiltZ}deg)`,
          width:        `${60 * scale}px`,
          height:       `${60 * scale}px`,
          borderRadius: "50%",
          background:   `radial-gradient(ellipse at 50% 75%, rgba(255,200,80,${0.18 + flame.glowAlpha * 0.2}) 0%, transparent 70%)`,
          transformOrigin: "bottom center",
        }}
      />

      {/* Flame body */}
      <div
        style={{
          position:        "absolute",
          bottom:          h + 2,
          left:            "50%",
          width:           `${wf}px`,
          height:          `${hf}px`,
          marginLeft:      `-${wf / 2}px`,
          background:      `radial-gradient(ellipse at 50% 85%, #fff7e0 0%, #ffb830 35%, #ff6000 70%, transparent 100%)`,
          borderRadius:    "50% 50% 30% 30% / 60% 60% 40% 40%",
          transform:       `scaleX(${flame.scaleX}) scaleY(${flame.scaleY}) rotate(${flame.tiltZ * 0.7}deg)`,
          transformOrigin: "bottom center",
          filter:          "blur(0.5px)",
          opacity:         flame.opacity,
          transition:      "transform 0.05s linear",
          willChange:      "transform",
        }}
      />

      {/* Flame tip — blue white */}
      <div
        style={{
          position:        "absolute",
          bottom:          h + hf - 2,
          left:            "50%",
          width:           `${4 * scale}px`,
          height:          `${8 * scale}px`,
          marginLeft:      `-${2 * scale}px`,
          background:      "radial-gradient(ellipse at 50% 100%, rgba(200,240,255,0.95) 0%, transparent 100%)",
          borderRadius:    "50%",
          filter:          "blur(0.4px)",
          transform:       `rotate(${flame.tiltZ * 0.5}deg)`,
          transformOrigin: "bottom center",
          opacity:         flame.opacity * 0.9,
        }}
      />

      {/* Candle stick */}
      <div
        style={{
          position:     "absolute",
          bottom:       0,
          left:         "50%",
          transform:    "translateX(-50%)",
          width:        `${wc}px`,
          height:       `${h}px`,
          background:   "linear-gradient(to right, #c4987a, #d4b896, #c4987a)",
          borderRadius: "2px 2px 1px 1px",
          boxShadow:    "inset -2px 0 4px rgba(0,0,0,0.2)",
        }}
      />

      {/* Wick */}
      <div
        style={{
          position:  "absolute",
          bottom:    h - 1,
          left:      "50%",
          transform: "translateX(-50%)",
          width:     "1px",
          height:    `${6 * scale}px`,
          background:"#2a1a08",
        }}
      />

      {/* Wax drip */}
      <div
        style={{
          position:     "absolute",
          bottom:       h - 4,
          left:         "calc(50% + 2px)",
          width:        `${2 * scale}px`,
          height:       `${8 * scale}px`,
          background:   "linear-gradient(to bottom, #d4b896, rgba(212,184,150,0))",
          borderRadius: "0 0 50% 50%",
          opacity:      0.7,
        }}
      />
    </div>
  );
}

// ─── Candle row (2 near + 2 far) ─────────────────────────────────────────────

export function CandleRow() {
  const flames = useCandlePhysics();
  const { intensity } = useEmotionalVector();

  if (flames.length < 4) return null;

  return (
    <div
      style={{
        position:       "absolute",
        top:            0,
        left:           0,
        right:          0,
        display:        "flex",
        justifyContent: "center",
        alignItems:     "flex-end",
        gap:            "2.5rem",
        paddingTop:     "1.5rem",
        pointerEvents:  "none",
        zIndex:         8,
      }}
      aria-hidden
    >
      {/* Far left */}
      <DOMCandle flame={flames[2]} scale={0.65} style={{ opacity: 0.75 }} />
      {/* Near left */}
      <DOMCandle flame={flames[0]} scale={1} />
      {/* Near right */}
      <DOMCandle flame={flames[1]} scale={1} />
      {/* Far right */}
      <DOMCandle flame={flames[3]} scale={0.65} style={{ opacity: 0.75 }} />
    </div>
  );
}

// ─── Mic Permission Button ────────────────────────────────────────────────────

export function MicPermissionButton() {
  const { granted, request } = useMicPermission();

  if (granted) return null;

  return (
    <button
      suppressHydrationWarning
      onClick={request}
      style={{
        position:    "fixed",
        bottom:      "2rem",
        right:       "2rem",
        zIndex:      50,
        background:  "rgba(201,168,76,0.12)",
        border:      "1px solid rgba(201,168,76,0.35)",
        borderRadius:"2px",
        color:       "rgba(242,217,176,0.7)",
        fontFamily:  "var(--font-display), Georgia, serif",
        fontStyle:   "italic",
        fontSize:    "0.7rem",
        letterSpacing:"0.2em",
        padding:     "0.6rem 1.2rem",
        cursor:      "none",
        transition:  "all 0.4s ease",
      }}
      onMouseEnter={e => {
        (e.target as HTMLElement).style.background = "rgba(201,168,76,0.2)";
        (e.target as HTMLElement).style.color = "rgba(242,217,176,1)";
      }}
      onMouseLeave={e => {
        (e.target as HTMLElement).style.background = "rgba(201,168,76,0.12)";
        (e.target as HTMLElement).style.color = "rgba(242,217,176,0.7)";
      }}
    >
      ♪ breathe into the candles
    </button>
  );
}
