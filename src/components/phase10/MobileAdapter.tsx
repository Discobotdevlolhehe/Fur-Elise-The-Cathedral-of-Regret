"use client";

/**
 * Phase 10 — Mobile Cinematic Adaptation
 *
 * On narrow viewports (< 768px) the experience adapts:
 *  - Touch-based scene navigation with swipe gestures
 *  - Simplified particle counts
 *  - Portrait-optimised typography scaling
 *  - Haptic feedback on scene transitions (where supported)
 *  - Mobile-safe viewport height (avoids the 100vh browser-chrome trap)
 */

import { useEffect, useState, useCallback } from "react";
import { useExperienceStore } from "@/lib/store";
import { useIsClient }        from "@/hooks/useIsClient";

// ─── Mobile Viewport Fix ──────────────────────────────────────────────────────

export function MobileViewportFix() {
  useEffect(() => {
    function setVH() {
      // Sets --vh to the true 1% of the visual viewport (minus browser chrome)
      const vh = window.visualViewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty("--vh", `${vh * 0.01}px`);
    }
    setVH();
    window.visualViewport?.addEventListener("resize", setVH);
    window.addEventListener("resize", setVH);
    return () => {
      window.visualViewport?.removeEventListener("resize", setVH);
      window.removeEventListener("resize", setVH);
    };
  }, []);

  return null;
}

// ─── Haptic Scene Pulse ───────────────────────────────────────────────────────

export function useHapticPulse() {
  const currentScene = useExperienceStore(s => s.currentScene);

  useEffect(() => {
    if (!("vibrate" in navigator)) return;
    // Short 20ms pulse on scene change
    navigator.vibrate(20);
  }, [currentScene]);
}

function HapticBridge() {
  useHapticPulse();
  return null;
}

// ─── Portrait Layout Notice ───────────────────────────────────────────────────

export function PortraitNotice() {
  const isClient = useIsClient();
  const [show, setShow] = useState(false);

  useEffect(() => {
    function check() {
      // Show notice on landscape phones (height < 500 and width > height)
      setShow(window.innerWidth < 768 && window.innerWidth > window.innerHeight && window.innerHeight < 450);
    }
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!isClient || !show) return null;

  return (
    <div
      role="note"
      aria-live="polite"
      style={{
        position:   "fixed",
        inset:      0,
        zIndex:     9999,
        background: "rgba(8,6,4,0.97)",
        display:    "flex",
        flexDirection:"column",
        alignItems: "center",
        justifyContent:"center",
        gap:        "1rem",
        fontFamily: "serif",
        fontStyle:  "italic",
        color:      "rgba(201,168,76,0.7)",
        fontSize:   "0.9rem",
        letterSpacing:"0.08em",
        textAlign:  "center",
        padding:    "2rem",
      }}
    >
      <span style={{ fontSize: "2rem" }}>✦</span>
      <p>For the fullest experience,<br/>please hold your device in portrait.</p>
    </div>
  );
}

// ─── Touch Swipe Navigation ───────────────────────────────────────────────────

export function TouchNavigation() {
  const isClient = useIsClient();
  const [isMobile, setMobile] = useState(false);

  useEffect(() => {
    setMobile(window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 768);
  }, []);

  const touchStart = useCallback((e: TouchEvent) => {
    (window as Window & { _swipeY?: number })._swipeY = e.touches[0].clientY;
  }, []);

  const touchEnd = useCallback((e: TouchEvent) => {
    const startY = (window as Window & { _swipeY?: number })._swipeY;
    if (startY === undefined) return;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dy) < 40) return;   // min swipe distance

    const delta = dy < 0 ? 150 : -150;
    window.scrollBy({ top: delta, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchend",   touchEnd,   { passive: true });
    return () => {
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchend",   touchEnd);
    };
  }, [isMobile, touchStart, touchEnd]);

  return null;
}

// ─── Master Mobile Adapter ────────────────────────────────────────────────────

export function MobileAdapter() {
  return (
    <>
      <MobileViewportFix />
      <HapticBridge />
      <PortraitNotice />
      <TouchNavigation />
    </>
  );
}
