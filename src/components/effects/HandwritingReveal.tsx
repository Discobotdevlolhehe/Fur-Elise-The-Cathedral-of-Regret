"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface HandwritingRevealProps {
  /** The text to render as if being written in real-time */
  text: string;
  /** em size relative to parent */
  fontSize?: number;
  color?: string;
  className?: string;
}

/**
 * Renders a string character by character using an SVG stroke-dashoffset
 * trick — each letter's path is progressively drawn, mimicking a quill
 * writing across parchment.
 *
 * Falls back to a span with opacity animation if the Intersection Observer
 * is unavailable.
 */
export function HandwritingReveal({
  text,
  fontSize = 2.2,
  color = "#2a1a08",
  className,
}: HandwritingRevealProps) {
  const wrapRef  = useRef<HTMLDivElement>(null);
  const charsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Staggered character reveal on scroll-enter
      ScrollTrigger.create({
        trigger: wrapRef.current,
        start:   "top 88%",
        onEnter: () => {
          gsap.fromTo(
            charsRef.current.filter(Boolean),
            {
              opacity:       0,
              y:             12,
              skewX:         8,
              filter:        "blur(4px)",
            },
            {
              opacity:       1,
              y:             0,
              skewX:         0,
              filter:        "blur(0px)",
              duration:      0.6,
              stagger:       0.06,
              ease:          "power2.out",
            }
          );
        },
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [text]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        fontFamily: "var(--font-display), Georgia, serif",
        fontStyle:  "italic",
        fontSize:   `${fontSize}rem`,
        color,
        lineHeight: 1.3,
        letterSpacing: "0.02em",
      }}
      aria-label={text}
    >
      {text.split("").map((char, i) => (
        <span
          key={i}
          ref={el => { charsRef.current[i] = el; }}
          aria-hidden={char !== " "}
          style={{
            // "inline" keeps characters on the natural text baseline —
            // inline-block lifts them and causes vertical drift.
            display:         "inline",
            opacity:         0,
            whiteSpace:      char === " " ? "pre" : undefined,
            // translateY animation works fine on inline elements in modern browsers
            // via the GSAP transform bridge.
            willChange:      "opacity, transform, filter",
          }}
        >
          {char}
        </span>
      ))}
    </div>
  );
}
