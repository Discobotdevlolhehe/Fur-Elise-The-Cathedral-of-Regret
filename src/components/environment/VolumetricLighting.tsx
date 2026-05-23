"use client";

import { useCandlePhysics } from "@/lib/physics/candlePhysics";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";

/**
 * VolumetricLighting
 *
 * A full-viewport overlay that composites warm candlelight pools
 * dynamically — no WebGL, pure CSS/DOM, reacts to the physics engine.
 *
 * Stacks on top of content with mix-blend-mode: screen to
 * add light without obscuring text.
 */
export function VolumetricLighting() {
  const flames  = useCandlePhysics();
  const { intensity, hesitation } = useEmotionalVector();

  const warmth = 0.08 + intensity * 0.06 + hesitation * 0.03;

  // Four candle positions (mirrors DOMCandles layout)
  const positions = [
    { x: "calc(50% - 4.5rem)",  y: "5.5rem",  scale: 1   }, // near left
    { x: "calc(50% + 4.5rem)",  y: "5.5rem",  scale: 1   }, // near right
    { x: "calc(50% - 14rem)",   y: "7rem",    scale: 0.6 }, // far left
    { x: "calc(50% + 14rem)",   y: "7rem",    scale: 0.6 }, // far right
  ];

  return (
    <div
      style={{
        position:       "absolute",
        inset:          0,
        pointerEvents:  "none",
        zIndex:         4,
        overflow:       "hidden",
      }}
      aria-hidden
    >
      {positions.map((pos, i) => {
        const flame = flames[i];
        if (!flame) return null;
        const size  = (200 + flame.glowSize * 3) * pos.scale;
        const alpha = (warmth + flame.glowAlpha * 0.5) * pos.scale;

        return (
          <div
            key={i}
            style={{
              position:     "absolute",
              left:         pos.x,
              top:          pos.y,
              width:        `${size}px`,
              height:       `${size * 1.6}px`,
              marginLeft:   `-${size / 2}px`,
              borderRadius: "50%",
              background:   `radial-gradient(
                ellipse at 50% 30%,
                rgba(255,175,50,${alpha}) 0%,
                rgba(255,120,20,${alpha * 0.5}) 25%,
                rgba(200,80,10,${alpha * 0.2}) 50%,
                transparent 70%
              )`,
              transform:    `translateX(${flame.tiltZ * 0.8}px)`,
              transition:   "transform 0.12s linear, width 0.4s ease, height 0.4s ease",
              mixBlendMode: "screen",
              willChange:   "transform",
            }}
          />
        );
      })}

      {/* Ambient floor glow — pool of warm light from candles */}
      <div
        style={{
          position:     "absolute",
          bottom:       0,
          left:         "50%",
          transform:    "translateX(-50%)",
          width:        "140%",
          height:       "35%",
          background:   `radial-gradient(ellipse at 50% 100%, rgba(180,100,20,${0.06 + intensity * 0.04}) 0%, transparent 65%)`,
          mixBlendMode: "screen",
          pointerEvents:"none",
        }}
      />

      {/* Ceiling reflection — faint gold above candles */}
      <div
        style={{
          position:     "absolute",
          top:          0,
          left:         "50%",
          transform:    "translateX(-50%)",
          width:        "80%",
          height:       "20%",
          background:   `radial-gradient(ellipse at 50% 0%, rgba(255,180,60,${0.03 + intensity * 0.02}) 0%, transparent 70%)`,
          mixBlendMode: "screen",
          pointerEvents:"none",
        }}
      />
    </div>
  );
}
