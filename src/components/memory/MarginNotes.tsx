"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useMemoryArchive } from "@/hooks/useMemoryArchive";

/**
 * MarginNotes — Phase 5
 *
 * Renders handwritten-style annotations in the margins of the letter.
 * Notes accumulate with each visit. Older notes are more faded / ghostly.
 */
export function MarginNotes() {
  const manifest  = useMemoryArchive();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!manifest || !containerRef.current) return;
    const els = containerRef.current.querySelectorAll(".margin-note");
    els.forEach((el, i) => {
      gsap.fromTo(el,
        { opacity: 0, x: el.getAttribute("data-side") === "left" ? -15 : 15 },
        {
          opacity:  parseFloat(el.getAttribute("data-opacity") ?? "0.5"),
          x:        0,
          duration: 2.5,
          delay:    9 + i * 0.8,
          ease:     "power3.out",
        }
      );
    });
  }, [manifest]);

  if (!manifest || manifest.marginNotes.length === 0) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position:      "absolute",
        inset:         0,
        pointerEvents: "none",
        zIndex:        8,
        overflow:      "hidden",
      }}
    >
      {manifest.marginNotes.map((note) => {
        const isLeft = note.side === "left";
        return (
          <div
            key={note.id}
            className="margin-note"
            data-side={note.side}
            data-opacity={note.opacity}
            style={{
              position:   "absolute",
              top:        `${note.top}%`,
              left:       isLeft ? "0" : "auto",
              right:      isLeft ? "auto" : "0",
              width:      "clamp(60px, 8vw, 110px)",
              opacity:    0,           // GSAP will animate this
              transform:  `rotate(${note.rotation}deg)`,
              transformOrigin: isLeft ? "right center" : "left center",
              padding:    "0.2rem 0.4rem",
            }}
          >
            <span
              style={{
                fontFamily:    note.hand === "neat"
                  ? "Georgia, serif"
                  : "cursive, Georgia, serif",
                fontSize:      note.hand === "ghost" ? "0.5rem" : "0.58rem",
                fontStyle:     "italic",
                color:         note.ink,
                lineHeight:    1.4,
                display:       "block",
                textAlign:     isLeft ? "right" : "left",
                letterSpacing: note.hand === "ghost" ? "0.04em" : "0.01em",
                filter:        note.hand === "ghost" ? "blur(0.4px)" : "none",
                // Trembling: fake wavy via text-shadow
                textShadow:    note.hand === "trembling"
                  ? "0.3px 0.2px 0 currentColor"
                  : "none",
              }}
            >
              {note.text}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * MemoryFragments — Phase 5
 *
 * Ghost text impressions from prior visits, floating over the experience.
 * These are procedurally generated and grow in number with each visit.
 */
export function MemoryFragments() {
  const manifest = useMemoryArchive();

  if (!manifest || manifest.memoryFragments.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position:      "fixed",
        inset:         0,
        pointerEvents: "none",
        zIndex:        2,
        overflow:      "hidden",
      }}
    >
      {manifest.memoryFragments.map((frag) => (
        <p
          key={frag.id}
          style={{
            position:   "absolute",
            left:       `${frag.position.x}%`,
            top:        `${frag.position.y}%`,
            transform:  `translate(-50%, -50%) scale(${frag.scale})`,
            opacity:    frag.opacity,
            filter:     `blur(${frag.blur}px)`,
            fontFamily: "Georgia, serif",
            fontStyle:  "italic",
            fontSize:   "0.7rem",
            color:      "rgba(201,168,76,0.8)",
            maxWidth:   "200px",
            lineHeight: 1.6,
            textAlign:  "center",
            userSelect: "none",
          }}
        >
          {frag.text}
        </p>
      ))}
    </div>
  );
}

/**
 * InkStains — Phase 5
 *
 * Procedural ink-stain blobs that multiply across visits.
 * Rendered as SVG blobs on top of the parchment.
 */
export function InkStains() {
  const manifest = useMemoryArchive();
  if (!manifest || manifest.inkStains.length === 0) return null;

  return (
    <svg
      aria-hidden="true"
      style={{
        position:      "absolute",
        inset:         0,
        width:         "100%",
        height:        "100%",
        pointerEvents: "none",
        zIndex:        3,
        overflow:      "visible",
      }}
    >
      <defs>
        <filter id="stain-blur">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed="8" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
      </defs>
      {manifest.inkStains.map((stain) => (
        <ellipse
          key={stain.id}
          cx={`${stain.x}%`}
          cy={`${stain.y}%`}
          rx={`${stain.radius}vw`}
          ry={`${stain.radius * 0.65}vw`}
          fill={`${stain.color},${stain.alpha})`}
          filter="url(#stain-blur)"
          style={{ mixBlendMode: "multiply" }}
        />
      ))}
    </svg>
  );
}

/**
 * SecretPostscript — Phase 5
 *
 * After 5 visits AND 7 days, a hidden postscript appears.
 */
export function SecretPostscript() {
  const manifest = useMemoryArchive();
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!manifest?.secretPassage || !ref.current) return;
    gsap.fromTo(ref.current,
      { opacity: 0, y: 10, filter: "blur(4px)" },
      { opacity: 0.6, y: 0, filter: "blur(0px)", duration: 3, delay: 2, ease: "power2.out" }
    );
  }, [manifest]);

  if (!manifest?.secretPassage) return null;

  return (
    <p
      ref={ref}
      style={{
        fontFamily:    "Georgia, serif",
        fontStyle:     "italic",
        fontSize:      "0.85rem",
        color:         "rgba(180,140,80,0.6)",
        marginTop:     "2rem",
        paddingTop:    "1.5rem",
        borderTop:     "1px solid rgba(201,168,76,0.1)",
        lineHeight:    1.9,
        opacity:       0,
        letterSpacing: "0.01em",
      }}
    >
      {manifest.secretPassage}
    </p>
  );
}
