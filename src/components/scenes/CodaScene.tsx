"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function CodaScene() {
  const containerRef  = useRef<HTMLDivElement>(null);
  const notesRef      = useRef<HTMLDivElement>(null);
  const silenceRef    = useRef<HTMLParagraphElement>(null);
  const captionRef    = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start:   "top 70%",
        onEnter: () => {
          const tl = gsap.timeline();

          tl.fromTo(silenceRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 3, ease: "power1.inOut" }
          );

          tl.fromTo(notesRef.current,
            { opacity: 0, letterSpacing: "0.5em" },
            { opacity: 1, letterSpacing: "0.15em", duration: 2.5, ease: "power2.out" },
            "-=1"
          );

          tl.fromTo(captionRef.current,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 2, ease: "power1.out" },
            "-=0.8"
          );
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      data-scene="coda"
      className="scene-container"
      style={{
        minHeight:  "100vh",
        background: "radial-gradient(ellipse at 50% 50%, rgba(14,9,5,0.6) 0%, #060402 80%)",
        position:   "relative",
      }}
    >
      {/* Coda-specific inner vignette — punches through the global ones */}
      <div
        aria-hidden
        style={{
          position:      "absolute",
          inset:         0,
          background:    "radial-gradient(ellipse 60% 55% at center, transparent 0%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
          zIndex:        1,
        }}
      />

      {/* Content — above local vignette AND above CinematicCamera's z-90 overlay */}
      <div
        style={{
          textAlign:  "center",
          position:   "relative",
          zIndex:     200,
          padding:    "0 2rem",
        }}
      >
        <p
          ref={silenceRef}
          style={{
            fontFamily:    "var(--font-body), Georgia, serif",
            fontStyle:     "italic",
            color:         "rgba(201,168,76,0.55)",
            fontSize:      "0.8rem",
            letterSpacing: "0.4em",
            textTransform: "uppercase",
            marginBottom:  "3rem",
            opacity:       0,
          }}
        >
          Silence
        </p>

        <div
          ref={notesRef}
          style={{
            fontFamily:    "var(--font-display), Georgia, serif",
            fontStyle:     "italic",
            fontSize:      "clamp(2rem, 5vw, 3.5rem)",
            color:         "rgba(201,168,76,0.7)",
            letterSpacing: "0.15em",
            opacity:       0,
            textShadow:    "0 0 40px rgba(201,168,76,0.15)",
          }}
        >
          E  ·  D♯  ·  E
        </div>

        <p
          ref={captionRef}
          style={{
            marginTop:     "3rem",
            fontFamily:    "var(--font-body), Georgia, serif",
            fontStyle:     "italic",
            color:         "rgba(242,217,176,0.35)",
            fontSize:      "0.875rem",
            letterSpacing: "0.1em",
            opacity:       0,
          }}
        >
          The first three notes. Over and over.
        </p>
      </div>
    </section>
  );
}
