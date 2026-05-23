"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useExperienceStore } from "@/lib/store";

export function OpeningCurtain() {
  const curtainRef       = useRef<HTMLDivElement>(null);
  const textRef          = useRef<HTMLDivElement>(null);
  const [gone, setGone]  = useState(false);
  const setCurtainLifted = useExperienceStore(s => s.setCurtainLifted);

  useEffect(() => {
    if (!curtainRef.current || !textRef.current) return;

    // ── Hard-timeout safety net ───────────────────────────────────────────
    // If GSAP's onComplete ever fails (hot-reload, re-render mid-tween,
    // reduced-motion, hidden tab) the curtain MUST still lift.
    // Total animation = 0.5 delay + 2 fade-in + 2 hold + 1.2 fade-out
    //                 + 2.4 rise = ~8.1s.  Give it 10s then force-dismiss.
    const safetyTimer = setTimeout(lift, 10_000);

    function lift() {
      clearTimeout(safetyTimer);
      setCurtainLifted(true);
      setGone(true);
    }

    const tl = gsap.timeline({ delay: 0.5 });

    // Fade in title text
    tl.fromTo(
      textRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 2, ease: "power2.out" }
    );

    // Hold
    tl.to({}, { duration: 2 });

    // Fade out text
    tl.to(textRef.current, { opacity: 0, duration: 1.2, ease: "power2.in" });

    // Curtain rises
    tl.to(
      curtainRef.current,
      {
        scaleY:          0,
        duration:        2.4,
        ease:            "power4.inOut",
        transformOrigin: "top center",
        onComplete:      lift,
      },
      "-=0.2"
    );

    return () => {
      tl.kill();
      clearTimeout(safetyTimer);
    };
  }, [setCurtainLifted]);

  // Respect prefers-reduced-motion — skip straight to lifted state
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setCurtainLifted(true);
      setGone(true);
    }
  }, [setCurtainLifted]);

  if (gone) return null;

  return (
    <div
      ref={curtainRef}
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{
        background: `
          repeating-linear-gradient(
            90deg,
            rgba(10,6,4,0.98) 0px,
            rgba(14,9,5,0.97) 2px,
            rgba(8,5,3,0.99)  4px,
            rgba(12,8,5,0.96) 8px,
            rgba(6,4,2,1)     12px,
            rgba(10,6,4,0.98) 16px
          )
        `,
        transformOrigin: "top center",
      }}
    >
      {/* Gold top border */}
      <div
        className="absolute top-0 left-0 right-0 h-6"
        style={{
          background:   "linear-gradient(to bottom, rgba(201,168,76,0.4) 0%, transparent 100%)",
          borderBottom: "1px solid rgba(201,168,76,0.2)",
        }}
      />

      {/* Curtain fold texture */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `repeating-linear-gradient(
            90deg,
            transparent 0px,
            transparent 14px,
            rgba(0,0,0,0.15) 15px,
            rgba(0,0,0,0.15) 16px
          )`,
        }}
      />

      {/* Title */}
      <div ref={textRef} className="relative z-10 text-center px-8" style={{ opacity: 0 }}>
        <p
          className="gold-ornament mb-6"
          style={{ letterSpacing: "0.35em", fontSize: "0.6rem" }}
        >
          Ludwig van Beethoven presents
        </p>
        <h1
          className="text-6xl md:text-8xl mb-4"
          style={{
            fontFamily: "var(--font-display), Georgia, serif",
            color:      "#c9a84c",
            fontStyle:  "italic",
            fontWeight: 400,
            textShadow: "0 0 60px rgba(201,168,76,0.3), 0 2px 4px rgba(0,0,0,0.8)",
            lineHeight:  1.1,
          }}
        >
          Für Elise
        </h1>
        <div className="ornamental-divider my-4">
          <span style={{ color: "rgba(201,168,76,0.4)", fontSize: "0.9rem" }}>✦</span>
        </div>
        <p
          style={{
            fontFamily:    "var(--font-body), Georgia, serif",
            fontStyle:     "italic",
            color:         "rgba(242,217,176,0.6)",
            fontSize:      "1.1rem",
            letterSpacing: "0.08em",
          }}
        >
          The Cathedral of Regret
        </p>

        {/* Skip button — always available after 2s */}
        <button
          suppressHydrationWarning
          onClick={() => {
            setCurtainLifted(true);
            setGone(true);
          }}
          style={{
            marginTop:     "2.5rem",
            display:       "block",
            marginInline:  "auto",
            background:    "transparent",
            border:        "none",
            color:         "rgba(201,168,76,0.3)",
            fontSize:      "0.55rem",
            letterSpacing: "0.25em",
            textTransform: "uppercase",
            cursor:        "none",
            fontFamily:    "serif",
            animation:     "fadeInSlow 1s ease 2.5s both",
          }}
        >
          enter
        </button>
      </div>

      {/* Bottom border */}
      <div
        className="absolute bottom-0 left-0 right-0 h-4"
        style={{
          background: "linear-gradient(to top, rgba(201,168,76,0.2) 0%, transparent 100%)",
          borderTop:  "1px solid rgba(201,168,76,0.1)",
        }}
      />

      <style jsx>{`
        @keyframes fadeInSlow {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
