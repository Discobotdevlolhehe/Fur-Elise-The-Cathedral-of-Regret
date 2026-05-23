"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";
import { useExperienceStore } from "@/lib/store";

// Register GSAP plugins once
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, CustomEase);

  // Define cinematic easing curves
  CustomEase.create("theatrical",  "M0,0 C0.22,1 0.36,1 1,1");
  CustomEase.create("slow-burn",   "M0,0 C0.4,0 0.2,1 1,1");
  CustomEase.create("ink-spread",  "M0,0 C0.12,0 0.39,0 0.42,0.44 0.53,0.70 0.58,1 1,1");
}

// Singleton Lenis instance
let lenisInstance: Lenis | null = null;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function initLenis(): Lenis {
  if (lenisInstance) return lenisInstance;

  lenisInstance = new Lenis({
    duration:   1.8,
    easing:     (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: "vertical",
    smoothWheel: true,
    wheelMultiplier: 0.8,
    touchMultiplier: 1.5,
  });

  // Wire Lenis to GSAP ticker
  gsap.ticker.add((time: number) => {
    lenisInstance?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Wire Lenis scroll to ScrollTrigger
  lenisInstance.on("scroll", ScrollTrigger.update);

  return lenisInstance;
}

export function destroyLenis() {
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

// ─── Scroll progress tracker ────────────────────────────────────────────────

export function initScrollTracker(container: HTMLElement) {
  const setScrollProgress = useExperienceStore.getState().setScrollProgress;

  const totalHeight = container.scrollHeight - window.innerHeight;

  const handler = () => {
    const progress = window.scrollY / totalHeight;
    setScrollProgress(progress);
  };

  window.addEventListener("scroll", handler, { passive: true });
  return () => window.removeEventListener("scroll", handler);
}

// ─── Scene entrance animations ───────────────────────────────────────────────

export const cinematicReveal = (element: Element | string, delay = 0) => {
  return gsap.fromTo(
    element,
    { opacity: 0, y: 40, filter: "blur(8px)" },
    {
      opacity: 1, y: 0, filter: "blur(0px)",
      duration: 2,
      delay,
      ease: "theatrical",
    }
  );
};

export const inkReveal = (element: Element | string, delay = 0) => {
  return gsap.fromTo(
    element,
    { clipPath: "inset(0 100% 0 0)", opacity: 0 },
    {
      clipPath: "inset(0 0% 0 0)", opacity: 1,
      duration: 1.8,
      delay,
      ease: "ink-spread",
    }
  );
};

export const dramaticEntrance = (elements: Element[] | string, stagger = 0.15) => {
  return gsap.fromTo(
    elements,
    { opacity: 0, y: 60, rotateX: 8, filter: "blur(4px)" },
    {
      opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)",
      duration: 1.6,
      stagger,
      ease: "theatrical",
    }
  );
};

export const dissolveOut = (element: Element | string, delay = 0) => {
  return gsap.to(element, {
    opacity: 0,
    filter: "blur(12px)",
    y: -30,
    duration: 1.4,
    delay,
    ease: "slow-burn",
  });
};

// ─── ScrollTrigger scene builders ────────────────────────────────────────────

export function buildSceneTrigger({
  trigger,
  start = "top 80%",
  end = "bottom 20%",
  onEnter,
  onLeave,
  onEnterBack,
}: {
  trigger: string | Element;
  start?: string;
  end?: string;
  onEnter?: () => void;
  onLeave?: () => void;
  onEnterBack?: () => void;
}) {
  return ScrollTrigger.create({
    trigger,
    start,
    end,
    onEnter,
    onLeave,
    onEnterBack,
  });
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAnimationController() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    lenisRef.current = initLenis();
    return () => {
      // Don't destroy on unmount of individual components
      // Only destroy on full app teardown
    };
  }, []);

  return {
    gsap,
    lenis: lenisRef.current,
    cinematicReveal,
    inkReveal,
    dramaticEntrance,
    dissolveOut,
    buildSceneTrigger,
  };
}
