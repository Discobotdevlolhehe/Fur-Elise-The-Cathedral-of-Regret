/**
 * Phase 6 — Cinematic Scroll Engine
 *
 * Transforms scroll into cinema.
 *
 * The engine defines a sequence of "shots" — each shot has:
 *  - A scroll range (0–1)
 *  - A camera transform: position offset, scale, rotation
 *  - An easing curve
 *  - Optional letterbox / vignette settings
 *
 * The camera is applied to the main experience wrapper via CSS
 * transforms driven by GSAP ScrollTrigger scrub.
 *
 * Shot types implemented:
 *  - dolly:   forward/backward z-translate illusion (scale)
 *  - pan:     horizontal x-translate
 *  - tilt:    vertical y-translate
 *  - rack:    focus pull (blur in/out)
 *  - reveal:  opacity sweep with scale settle
 *  - hold:    static shot held for emphasis
 */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// ─── Shot definition ──────────────────────────────────────────────────────────

export type ShotType = "dolly" | "pan" | "tilt" | "rack" | "reveal" | "hold";

export interface Shot {
  id:          string;
  type:        ShotType;
  scrollStart: number;   // 0–1
  scrollEnd:   number;
  /** CSS transform values at scrollStart */
  from: CameraState;
  /** CSS transform values at scrollEnd */
  to:   CameraState;
  ease: string;
  /** Show cinematic bars (letterbox) during this shot? */
  letterbox?: boolean;
  /** Override vignette intensity 0–1 */
  vignette?:  number;
}

export interface CameraState {
  x:      number;   // px
  y:      number;   // px
  scale:  number;
  rotate: number;   // deg
  blur:   number;   // px
}

const DEFAULT_CAM: CameraState = { x: 0, y: 0, scale: 1, rotate: 0, blur: 0 };

// ─── Shot sequence ─────────────────────────────────────────────────────────────

export const SHOT_SEQUENCE: Shot[] = [
  {
    id:          "overture-reveal",
    type:        "reveal",
    scrollStart: 0,
    scrollEnd:   0.06,
    from:        { x: 0, y: 30, scale: 1.06, rotate: 0,    blur: 8 },
    to:          { x: 0, y: 0,  scale: 1,    rotate: 0,    blur: 0 },
    ease:        "power3.out",
    letterbox:   true,
    vignette:    0.85,
  },
  {
    id:          "overture-dolly-in",
    type:        "dolly",
    scrollStart: 0.04,
    scrollEnd:   0.12,
    from:        { ...DEFAULT_CAM, scale: 1.0  },
    to:          { ...DEFAULT_CAM, scale: 1.04 },
    ease:        "none",
    letterbox:   false,
    vignette:    0.7,
  },
  {
    id:          "threshold-pan",
    type:        "pan",
    scrollStart: 0.08,
    scrollEnd:   0.18,
    from:        { ...DEFAULT_CAM, x: 0  },
    to:          { ...DEFAULT_CAM, x: -8 },
    ease:        "slow-burn",
    letterbox:   false,
    vignette:    0.6,
  },
  {
    id:          "letter-open-rack",
    type:        "rack",
    scrollStart: 0.15,
    scrollEnd:   0.22,
    from:        { ...DEFAULT_CAM, blur: 3 },
    to:          { ...DEFAULT_CAM, blur: 0 },
    ease:        "power2.inOut",
    letterbox:   true,
    vignette:    0.75,
  },
  {
    id:          "letter-dolly-close",
    type:        "dolly",
    scrollStart: 0.20,
    scrollEnd:   0.38,
    from:        { ...DEFAULT_CAM, scale: 1.0  },
    to:          { ...DEFAULT_CAM, scale: 1.03 },
    ease:        "none",
    vignette:    0.65,
  },
  {
    id:          "confession-tilt",
    type:        "tilt",
    scrollStart: 0.38,
    scrollEnd:   0.50,
    from:        { ...DEFAULT_CAM, y: 0  },
    to:          { ...DEFAULT_CAM, y: -6 },
    ease:        "power1.inOut",
    vignette:    0.55,
  },
  {
    id:          "confession-unsteady",
    type:        "pan",
    scrollStart: 0.50,
    scrollEnd:   0.58,
    from:        { ...DEFAULT_CAM, rotate: 0   },
    to:          { ...DEFAULT_CAM, rotate: 0.3 },
    ease:        "slow-burn",
    vignette:    0.6,
  },
  {
    id:          "memory-pull-back",
    type:        "dolly",
    scrollStart: 0.58,
    scrollEnd:   0.70,
    from:        { ...DEFAULT_CAM, scale: 1.03 },
    to:          { ...DEFAULT_CAM, scale: 0.98 },
    ease:        "power2.inOut",
    letterbox:   true,
    vignette:    0.7,
  },
  {
    id:          "memory-hold",
    type:        "hold",
    scrollStart: 0.70,
    scrollEnd:   0.75,
    from:        { ...DEFAULT_CAM, scale: 0.98 },
    to:          { ...DEFAULT_CAM, scale: 0.98 },
    ease:        "none",
    letterbox:   true,
    vignette:    0.75,
  },
  {
    id:          "dissolution-rack",
    type:        "rack",
    scrollStart: 0.75,
    scrollEnd:   0.88,
    from:        { ...DEFAULT_CAM, blur: 0 },
    to:          { ...DEFAULT_CAM, blur: 2 },
    ease:        "power1.in",
    vignette:    0.8,
  },
  {
    id:          "dissolution-tilt-down",
    type:        "tilt",
    scrollStart: 0.80,
    scrollEnd:   0.92,
    from:        { ...DEFAULT_CAM, y: -6, scale: 0.98 },
    to:          { ...DEFAULT_CAM, y: 0,  scale: 0.96 },
    ease:        "slow-burn",
    vignette:    0.85,
  },
  {
    id:          "coda-fade",
    type:        "reveal",
    scrollStart: 0.92,
    scrollEnd:   1.0,
    from:        { ...DEFAULT_CAM, scale: 0.96, blur: 2 },
    to:          { ...DEFAULT_CAM, scale: 0.94, blur: 5 },
    ease:        "power3.in",
    letterbox:   true,
    vignette:    0.95,
  },
];

// ─── Interpolation ─────────────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getCameraStateAt(progress: number): CameraState & { vignette: number; letterbox: boolean } {
  let x = 0, y = 0, scale = 1, rotate = 0, blur = 0;
  let vignette = 0.6, letterbox = false;

  for (const shot of SHOT_SEQUENCE) {
    if (progress < shot.scrollStart || progress > shot.scrollEnd) continue;

    const range = shot.scrollEnd - shot.scrollStart;
    const local = Math.max(0, Math.min(1,
      range > 0 ? (progress - shot.scrollStart) / range : 1
    ));
    // Apply eased local (approximation — real easing done in GSAP below)
    const t = local;

    x      += lerp(shot.from.x,      shot.to.x,      t);
    y      += lerp(shot.from.y,      shot.to.y,      t);
    scale   = lerp(shot.from.scale,  shot.to.scale,  t);
    rotate += lerp(shot.from.rotate, shot.to.rotate, t);
    blur    = lerp(shot.from.blur,   shot.to.blur,   t);

    if (shot.vignette !== undefined) vignette = shot.vignette;
    if (shot.letterbox) letterbox = true;
  }

  return { x, y, scale, rotate, blur, vignette, letterbox };
}

// ─── Engine class ─────────────────────────────────────────────────────────────

type CameraListener = (state: CameraState & { vignette: number; letterbox: boolean }) => void;

class CinematicScrollEngine {
  private triggers:   ReturnType<typeof ScrollTrigger.create>[] = [];
  private listeners:  Set<CameraListener> = new Set();
  private isBooted  = false;

  boot(experienceEl: HTMLElement) {
    if (this.isBooted) return;
    this.isBooted = true;

    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    // Master scrub: drives camera every scroll tick
    ScrollTrigger.create({
      trigger:  experienceEl,
      start:    "top top",
      end:      "bottom bottom",
      scrub:    1.2,
      onUpdate: (self) => {
        const state = getCameraStateAt(self.progress);
        this.applyCamera(experienceEl, state);
        this.emit(state);
      },
    });

    // Per-shot letterbox triggers
    SHOT_SEQUENCE
      .filter(s => s.letterbox)
      .forEach(shot => {
        const trigger = ScrollTrigger.create({
          trigger:   experienceEl,
          start:     `top+=${shot.scrollStart * 100}% top`,
          end:       `top+=${shot.scrollEnd   * 100}% top`,
          onEnter:       () => this.setLetterbox(true),
          onLeave:       () => this.setLetterbox(false),
          onEnterBack:   () => this.setLetterbox(true),
          onLeaveBack:   () => this.setLetterbox(false),
        });
        this.triggers.push(trigger);
      });
  }

  subscribe(fn: CameraListener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  destroy() {
    this.triggers.forEach(t => t.kill());
    this.triggers = [];
    this.isBooted = false;
  }

  private applyCamera(
    el: HTMLElement,
    state: CameraState & { vignette: number; letterbox: boolean }
  ) {
    el.style.transform = [
      `translateX(${state.x}px)`,
      `translateY(${state.y}px)`,
      `scale(${state.scale})`,
      `rotate(${state.rotate}deg)`,
    ].join(" ");

    el.style.filter  = state.blur > 0 ? `blur(${state.blur}px)` : "";
    el.style.willChange = "transform, filter";
  }

  private setLetterbox(active: boolean) {
    const bars = document.querySelectorAll<HTMLElement>(".letterbox-bar");
    const target = active ? "var(--letterbox-height)" : "0px";
    bars.forEach(bar => { bar.style.height = target; });
  }

  private emit(state: CameraState & { vignette: number; letterbox: boolean }) {
    this.listeners.forEach(fn => fn(state));
  }
}

export const cinematicEngine = new CinematicScrollEngine();
