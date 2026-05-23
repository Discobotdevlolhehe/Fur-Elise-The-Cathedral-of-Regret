"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FloatingDust }  from "@/components/environment/FloatingDust";
import { VolumetricLighting } from "@/components/environment/VolumetricLighting";
import { CandleRow }     from "@/components/environment/DOMCandles";

// ─── Deterministic seeded RNG (avoids hydration mismatch) ────────────────────
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

interface Particle {
  id: number; left: string; top: string;
  size: number; delay: number; dur: number;
  dx: number; dy: number; dr: number;
}

function generateParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const rng = mulberry32(i * 7919 + 1337);
    return {
      id:    i,
      left:  `${rng() * 100}%`,
      top:   `${rng() * 100}%`,
      size:  rng() * 2 + 1,
      delay: rng() * 8,
      dur:   rng() * 6 + 6,
      dx:    (rng() - 0.5) * 40,
      dy:    -(rng() * 80 + 20),
      dr:    rng() * 360,
    };
  });
}

const DUST_PARTICLES = generateParticles(20);

export function OvertureScene() {
  const containerRef   = useRef<HTMLDivElement>(null);
  const titleRef       = useRef<HTMLDivElement>(null);
  const subRef         = useRef<HTMLParagraphElement>(null);
  const scrollHintRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 6 });

      tl.fromTo(titleRef.current,
        { opacity: 0, filter: "blur(12px)", y: 30 },
        { opacity: 1, filter: "blur(0px)",  y: 0, duration: 2.5, ease: "power3.out" }
      );
      tl.fromTo(subRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1.8, ease: "power2.out" },
        "-=1.5"
      );
      tl.fromTo(scrollHintRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 1.2, ease: "power1.out" },
        "-=0.5"
      );

      ScrollTrigger.create({
        trigger: containerRef.current,
        start:   "top top",
        end:     "bottom top",
        scrub:   1.5,
        onUpdate: (self) => {
          if (!titleRef.current || !subRef.current) return;
          const p = self.progress;
          gsap.set(titleRef.current, { y: p * -80, opacity: 1 - p * 1.4 });
          gsap.set(subRef.current,   { y: p * -50, opacity: 1 - p * 2   });
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      data-scene="overture"
      className="scene-container"
      style={{
        minHeight:  "120vh",
        background: "transparent",
        position:   "relative",
      }}
    >
      {/* Phase 3: Local dust + volumetric layer in overture */}
      <FloatingDust />
      <VolumetricLighting />
      <CandleRow />

      {/* Phase 2 legacy dust particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        {DUST_PARTICLES.map(p => (
          <div
            key={p.id}
            style={{
              position:        "absolute",
              left:            p.left,
              top:             p.top,
              width:           `${p.size}px`,
              height:          `${p.size}px`,
              borderRadius:    "50%",
              backgroundColor: "rgba(201,168,76,0.4)",
              animation:       `dustFloat ${p.dur}s ease-in-out ${p.delay}s infinite`,
              "--dx":          `${p.dx}px`,
              "--dy":          `${p.dy}px`,
              "--dr":          `${p.dr}deg`,
            } as React.CSSProperties}
          />
        ))}
      </div>

      <div ref={titleRef} className="text-center px-8 relative" style={{ opacity: 0, zIndex: 10 }}>
        <p className="gold-ornament mb-8" style={{ letterSpacing: "0.4em" }}>
          A letter recovered from the Beethoven archive ✦ Vienna, 1827
        </p>

        <h2
          style={{
            fontFamily:    "var(--font-display), Georgia, serif",
            fontSize:      "clamp(2.5rem, 6vw, 5rem)",
            color:         "#c9a84c",
            fontStyle:     "italic",
            fontWeight:    400,
            letterSpacing: "0.03em",
            lineHeight:    1.2,
            textShadow:    "0 0 80px rgba(201,168,76,0.25), 0 0 160px rgba(201,168,76,0.1)",
          }}
        >
          To Elise Barensfeld
        </h2>

        <div className="ornamental-divider my-6" style={{ maxWidth: "320px", margin: "1.5rem auto" }}>
          <span style={{ color: "rgba(201,168,76,0.5)" }}>✦</span>
        </div>

        <p
          ref={subRef}
          style={{
            fontFamily: "var(--font-body), Georgia, serif",
            fontStyle:  "italic",
            color:      "rgba(242,217,176,0.5)",
            fontSize:   "1.1rem",
            maxWidth:   "480px",
            margin:     "0 auto",
            lineHeight: 1.9,
            opacity:    0,
          }}
        >
          What follows is a letter found sealed inside the original manuscript.
          It was addressed to no one. It was addressed to everyone.
        </p>
      </div>

      <div
        ref={scrollHintRef}
        className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
        style={{ opacity: 0, zIndex: 10 }}
      >
        <p className="gold-ornament" style={{ letterSpacing: "0.3em" }}>Descend</p>
        <div
          style={{
            width:      "1px",
            height:     "48px",
            background: "linear-gradient(to bottom, rgba(201,168,76,0.6), transparent)",
            animation:  "scrollPulse 2s ease-in-out infinite",
          }}
        />
      </div>

      <style jsx>{`
        @keyframes scrollPulse {
          0%, 100% { transform: scaleY(1);   opacity: 0.6; }
          50%       { transform: scaleY(1.3); opacity: 1;   }
        }
      `}</style>
    </section>
  );
}
