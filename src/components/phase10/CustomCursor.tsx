"use client";

/**
 * Phase 10 — Victorian Quill Cursor
 *
 * Replaces the default cursor with a hand-drawn quill pen that
 * tilts based on movement direction and leaves a fading ink-trail.
 * Disabled on touch devices (where CSS cursor:none doesn't apply).
 */

import { useEffect, useRef, useState } from "react";
import { useIsClient } from "@/hooks/useIsClient";

interface Trail {
  x:   number;
  y:   number;
  age: number;   // 0..1 (0=new, 1=dead)
  id:  number;
}

export function CustomCursor() {
  const isClient     = useIsClient();
  const [pos, setPos]   = useState({ x: -100, y: -100 });
  const [tilt, setTilt] = useState(0);        // degrees
  const [isHover, setHover] = useState(false);
  const [trail, setTrail]   = useState<Trail[]>([]);
  const trailId  = useRef(0);
  const lastPos  = useRef({ x: -100, y: -100 });
  const [touchDevice, setTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect touch primary device — hide custom cursor on those
    if (window.matchMedia("(pointer: coarse)").matches) {
      setTouchDevice(true);
      return;
    }

    // Inject a <style> tag that forces cursor:none on everything.
    // This beats inline style={{ cursor }} on React elements because
    // we target `html *` with !important — highest specificity short of inline.
    const styleEl = document.createElement("style");
    styleEl.id = "quill-cursor-hide";
    styleEl.textContent = `html *, html *::before, html *::after { cursor: none !important; }`;
    document.head.appendChild(styleEl);


    function onMove(e: MouseEvent) {
      const dx   = e.clientX - lastPos.current.x;
      const dy   = e.clientY - lastPos.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      setPos({ x: e.clientX, y: e.clientY });

      if (dist > 3) {
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        setTilt(Math.max(-35, Math.min(35, angle * 0.5)));
      }

      lastPos.current = { x: e.clientX, y: e.clientY };

      // OPTIMISATION: larger threshold (12px vs 8px) → fewer trail points created
      if (dist > 12) {
        const id = trailId.current++;
        // OPTIMISATION: cap trail at 8 points (was 12)
        setTrail(prev => [...prev.slice(-8), { x: e.clientX, y: e.clientY, age: 0, id }]);
      }
    }

    function onOver(e: MouseEvent) {
      const el = e.target as HTMLElement;
      const interactive = el.tagName === "A" || el.tagName === "BUTTON" ||
        !!el.closest("a, button, [role=button]");
      setHover(interactive);
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      if (document.head.contains(styleEl)) document.head.removeChild(styleEl);
    };
  }, []);

  // Age the trail
  useEffect(() => {
    const id = setInterval(() => {
      setTrail(prev => {
        const next = prev
          .map(t => ({ ...t, age: t.age + 0.08 }))
          .filter(t => t.age < 1);
        return next;
      });
    }, 50);
    return () => clearInterval(id);
  }, []);

  if (!isClient || touchDevice) return null;

  return (
    <>
      {/* Ink trail dots */}
      {trail.map(t => (
        <div
          key={t.id}
          aria-hidden
          style={{
            position:     "fixed",
            left:         t.x,
            top:          t.y,
            width:        `${3 - t.age * 2}px`,
            height:       `${3 - t.age * 2}px`,
            borderRadius: "50%",
            background:   `rgba(26,18,9,${(1 - t.age) * 0.35})`,
            transform:    "translate3d(-50%, -50%, 0)",   // OPTIMISATION: GPU layer
            willChange:   "opacity",
            pointerEvents:"none",
            zIndex:       9990,
          }}
        />
      ))}

      {/* The quill cursor */}
      <div
        aria-hidden
        style={{
          position:     "fixed",
          left:         pos.x,
          top:          pos.y,
          zIndex:       9995,
          pointerEvents:"none",
          transform:    `translate(-4px, -20px) rotate(${tilt}deg)`,
          transition:   "transform 0.12s ease",
          width:        "28px",
          height:       "40px",
          opacity:      isHover ? 0.9 : 0.75,
        }}
      >
        <svg
          viewBox="0 0 28 40"
          xmlns="http://www.w3.org/2000/svg"
          style={{ width: "100%", height: "100%" }}
        >
          {/* Feather body */}
          <path
            d="M14 2 C20 5, 26 12, 22 20 C18 28, 14 32, 14 38 C14 38, 13 32, 9 24 C5 16, 8 5, 14 2Z"
            fill="rgba(242,217,176,0.85)"
            stroke="rgba(100,70,30,0.5)"
            strokeWidth="0.5"
          />
          {/* Feather spine */}
          <line x1="14" y1="3" x2="14" y2="38"
            stroke="rgba(100,70,30,0.4)" strokeWidth="0.7" />
          {/* Barbs */}
          {[8, 12, 16, 20, 24, 28].map(y => (
            <g key={y}>
              <line x1="14" y1={y} x2={8 + (y > 18 ? 2 : 0)} y2={y - 2}
                stroke="rgba(100,70,30,0.25)" strokeWidth="0.4" />
              <line x1="14" y1={y} x2={20 - (y > 18 ? 2 : 0)} y2={y - 2}
                stroke="rgba(100,70,30,0.25)" strokeWidth="0.4" />
            </g>
          ))}
          {/* Nib */}
          <path
            d="M13 36 L14 40 L15 36 Q14.5 37, 14 38 Q13.5 37, 13 36Z"
            fill="rgba(26,18,9,0.9)"
          />
          {/* Hover sparkle */}
          {isHover && (
            <circle cx="14" cy="3" r="2"
              fill="rgba(201,168,76,0.7)"
              style={{ animation: "quillGlow 0.6s ease-in-out infinite alternate" }}
            />
          )}
        </svg>
      </div>

      <style>{`
        @keyframes quillGlow {
          from { opacity: 0.4; r: 1.5px; }
          to   { opacity: 0.9; r: 3px;   }
        }
      `}</style>
    </>
  );
}
