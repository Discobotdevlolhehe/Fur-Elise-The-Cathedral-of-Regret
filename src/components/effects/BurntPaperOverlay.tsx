"use client";

import { useEmotionalVector } from "@/hooks/useEmotionalVector";

interface BurntPaperOverlayProps {
  /** 0–1 base decay from prior visits */
  decayLevel?: number;
}

/**
 * Layered CSS overlays that simulate paper aging:
 * - Brown oxidisation stains spread with readingDepth
 * - Burnt char edges deepen with hesitation
 * - Ink fade modulates with scrollFrenzy
 * - A subtle paper-fibre texture from an inline SVG filter
 */
export function BurntPaperOverlay({ decayLevel = 0 }: BurntPaperOverlayProps) {
  const { hesitation, readingDepth, scrollFrenzy } = useEmotionalVector();

  const stainOpacity  = Math.min(0.18, (readingDepth  * 0.12 + decayLevel * 0.08));
  const burnIntensity = Math.min(0.55, (hesitation    * 0.30 + decayLevel * 0.25));
  const ghostOpacity  = Math.min(0.12, (scrollFrenzy  * 0.10 + decayLevel * 0.05));

  return (
    <>
      {/* Brown oxidisation stains — spread inward as you read deeper */}
      <div
        aria-hidden
        style={{
          position:      "absolute",
          inset:         0,
          pointerEvents: "none",
          borderRadius:  "inherit",
          background:    `
            radial-gradient(ellipse at 20% 15%, rgba(139,80,20,${stainOpacity * 1.4}) 0%, transparent 35%),
            radial-gradient(ellipse at 80% 70%, rgba(120,65,10,${stainOpacity})       0%, transparent 30%),
            radial-gradient(ellipse at 55% 88%, rgba(160,90,25,${stainOpacity * 0.8}) 0%, transparent 25%),
            radial-gradient(ellipse at 10% 60%, rgba(100,55,15,${stainOpacity * 0.6}) 0%, transparent 20%)
          `,
          transition:    "background 1.2s ease",
          willChange:    "background",
          zIndex:        2,
        }}
      />

      {/* Char burnt edges — thicken with hesitation / decay */}
      <div
        aria-hidden
        style={{
          position:      "absolute",
          inset:         0,
          pointerEvents: "none",
          borderRadius:  "inherit",
          boxShadow:     `
            inset  8px  0 ${20 + burnIntensity * 30}px rgba(30, 12,  0, ${burnIntensity * 0.5}),
            inset -8px  0 ${20 + burnIntensity * 30}px rgba(30, 12,  0, ${burnIntensity * 0.5}),
            inset  0   12px ${24 + burnIntensity * 36}px rgba(40, 15,  0, ${burnIntensity * 0.6}),
            inset  0  -12px ${24 + burnIntensity * 36}px rgba(20,  8,  0, ${burnIntensity * 0.4})
          `,
          transition:    "box-shadow 2s ease",
          willChange:    "box-shadow",
          zIndex:        3,
        }}
      />

      {/* Paper fibre ghosting — active when scrolling fast (ink smears) */}
      {ghostOpacity > 0.01 && (
        <div
          aria-hidden
          style={{
            position:        "absolute",
            inset:           0,
            pointerEvents:   "none",
            borderRadius:    "inherit",
            background:      `repeating-linear-gradient(
              92deg,
              transparent,
              transparent 6px,
              rgba(180,130,60,${ghostOpacity}) 6px,
              rgba(180,130,60,${ghostOpacity}) 7px
            )`,
            opacity:         scrollFrenzy * 0.4,
            mixBlendMode:    "multiply",
            transition:      "opacity 0.4s ease",
            zIndex:          4,
          }}
        />
      )}

      {/* Wax drip ghost at top — purely atmospheric */}
      <div
        aria-hidden
        style={{
          position:       "absolute",
          top:            "-2px",
          left:           "50%",
          transform:      "translateX(-50%)",
          width:          "12px",
          height:         `${6 + decayLevel * 20}px`,
          background:     "linear-gradient(to bottom, rgba(180,30,30,0.55), rgba(180,30,30,0.1))",
          borderRadius:   "0 0 50% 50%",
          pointerEvents:  "none",
          transition:     "height 2s ease",
          zIndex:         5,
        }}
      />
    </>
  );
}
