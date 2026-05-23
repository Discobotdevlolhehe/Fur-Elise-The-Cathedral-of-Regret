"use client";

import React, { useId, useEffect, useRef } from "react";

interface InkBleedFilterProps {
  /** 0–1 intensity. At 0 the filter is invisible. */
  intensity?: number;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Wraps children in an SVG filter that displaces pixels to simulate
 * wet ink spreading through parchment fibres — and continuously wavers
 * by animating the turbulence baseFrequency over time.
 *
 * Uses feTurbulence + feDisplacementMap — GPU-accelerated in all
 * modern browsers, zero canvas overhead.
 */
export function InkBleedFilter({
  intensity = 0,
  children,
  className,
  style,
}: InkBleedFilterProps) {
  const id = useId().replace(/:/g, "");
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const rafRef  = useRef<number>(0);
  const tRef    = useRef<number>(0);

  // Map 0–1 intensity to pixel displacement scale
  const scale = intensity * 6;
  const baseFreqBase = 0.018 + intensity * 0.012;
  const shadowOpacity = intensity * 0.35;

  // Animate turbulence baseFrequency gently to create the wavering/living ink feel
  // Skip on reduced-motion (accessibility) or low-end hardware
  useEffect(() => {
    if (scale <= 0.05) return;
    if (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let running = true;

    function tick(ts: number) {
      if (!running) return;
      tRef.current = ts * 0.0004;
      const t = tRef.current;
      // Slow sinusoidal waver — feels like ink settling in wet paper
      const fx = (baseFreqBase + Math.sin(t * 0.7) * 0.004).toFixed(4);
      const fy = (baseFreqBase + Math.cos(t * 0.5) * 0.003).toFixed(4);
      turbRef.current?.setAttribute("baseFrequency", `${fx} ${fy}`);
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [scale, baseFreqBase]);

  // When intensity is negligible, render a transparent passthrough
  if (scale <= 0.05 && shadowOpacity <= 0.01) {
    return <>{children}</>;
  }

  return (
    <span
      className={className}
      style={{
        display: "contents",
        ...style,
      }}
    >
      <svg
        style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
        aria-hidden
      >
        <defs>
          <filter
            id={`ink-bleed-${id}`}
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency={baseFreqBase.toFixed(4)}
              numOctaves={4}
              seed={42}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={scale}
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feGaussianBlur in="displaced" stdDeviation={intensity * 0.8} result="blur" />
            <feBlend in="displaced" in2="blur" mode="multiply" />
          </filter>
        </defs>
      </svg>

      <span
        style={{
          display:    "block",
          filter:     `url(#ink-bleed-${id})`,
          willChange: "filter",
          ...(shadowOpacity > 0.01 && {
            textShadow: `0 0 ${intensity * 6}px rgba(26,18,9,${shadowOpacity})`,
          }),
        }}
      >
        {children}
      </span>
    </span>
  );
}
