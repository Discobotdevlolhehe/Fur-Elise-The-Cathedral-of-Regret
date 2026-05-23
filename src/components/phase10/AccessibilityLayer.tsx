"use client";

/**
 * Phase 10 — Accessibility Layer
 *
 * Provides:
 *  - Skip-to-content link (focusable, visually hidden until :focus)
 *  - ARIA live region for scene announcements
 *  - Keyboard navigation handler (arrows scroll between scenes)
 *  - Reduced-motion compliance banner
 *  - Focus-visible ring override so gold ring is visible on dark bg
 */

import { useEffect, useRef, useState } from "react";
import { useExperienceStore } from "@/lib/store";

// ─── Skip Link ────────────────────────────────────────────────────────────────

export function SkipLink() {
  return (
    <a
      href="#experience"
      style={{
        position:    "absolute",
        top:         "1rem",
        left:        "1rem",
        zIndex:      9999,
        padding:     "0.5rem 1rem",
        background:  "rgba(201,168,76,0.95)",
        color:       "#080604",
        fontFamily:  "serif",
        fontSize:    "0.8rem",
        fontWeight:  700,
        borderRadius:"2px",
        textDecoration: "none",
        transform:   "translateY(-300%)",
        transition:  "transform 0.15s ease",
      }}
      onFocus={e => { (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(0)"; }}
      onBlur={e  => { (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(-300%)"; }}
    >
      Skip to experience
    </a>
  );
}

// ─── Scene Announcer (ARIA live) ──────────────────────────────────────────────

const SCENE_LABELS: Record<string, string> = {
  overture:        "Opening: Overture",
  threshold:       "Scene: The Threshold",
  "letter-opening":"Scene: The Letter Opens",
  confession:      "Scene: Confession",
  memory:          "Scene: The Memory",
  dissolution:     "Scene: Dissolution",
  coda:            "Scene: Coda — The Final Note",
};

export function SceneAnnouncer() {
  const currentScene = useExperienceStore(s => s.currentScene);
  const [msg, setMsg] = useState("");
  const prev = useRef(currentScene);

  useEffect(() => {
    if (currentScene !== prev.current) {
      prev.current = currentScene;
      const label = SCENE_LABELS[currentScene] ?? currentScene;
      setMsg(label);
      // Clear after 3s so the live region is ready for the next announcement
      const t = setTimeout(() => setMsg(""), 3000);
      return () => clearTimeout(t);
    }
  }, [currentScene]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic
      style={{
        position: "absolute",
        width:    "1px",
        height:   "1px",
        overflow: "hidden",
        clip:     "rect(0,0,0,0)",
        whiteSpace: "nowrap",
      }}
    >
      {msg}
    </div>
  );
}

// ─── Keyboard Navigation ──────────────────────────────────────────────────────

const SCENE_SCROLL_TARGETS: Record<string, number> = {
  overture:        0.01,
  threshold:       0.09,
  "letter-opening":0.19,
  confession:      0.39,
  memory:          0.59,
  dissolution:     0.76,
  coda:            0.93,
};

const SCENE_ORDER = Object.keys(SCENE_SCROLL_TARGETS);

export function KeyboardNavigation() {
  const currentScene   = useExperienceStore(s => s.currentScene);
  const [helpVisible, setHelpVisible] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Only intercept if not in an input / textarea
      if ((e.target as HTMLElement).tagName === "INPUT" ||
          (e.target as HTMLElement).tagName === "TEXTAREA") return;

      const idx = SCENE_ORDER.indexOf(currentScene);

      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        const next = SCENE_ORDER[Math.min(idx + 1, SCENE_ORDER.length - 1)];
        const target = SCENE_SCROLL_TARGETS[next] ?? 0;
        const totalH = document.body.scrollHeight - window.innerHeight;
        window.scrollTo({ top: target * totalH, behavior: "smooth" });
      }
      if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        const prev = SCENE_ORDER[Math.max(idx - 1, 0)];
        const target = SCENE_SCROLL_TARGETS[prev] ?? 0;
        const totalH = document.body.scrollHeight - window.innerHeight;
        window.scrollTo({ top: target * totalH, behavior: "smooth" });
      }
      if (e.key === "Home") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (e.key === "End") {
        e.preventDefault();
        window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
      }
      if (e.key === "?") {
        setHelpVisible(v => !v);
      }
      if (e.key === "Escape") {
        setHelpVisible(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentScene]);

  if (!helpVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Keyboard shortcuts"
      style={{
        position:    "fixed",
        bottom:      "2rem",
        left:        "50%",
        transform:   "translateX(-50%)",
        zIndex:      200,
        background:  "rgba(8,6,4,0.96)",
        border:      "1px solid rgba(201,168,76,0.25)",
        borderRadius:"4px",
        padding:     "1.5rem 2rem",
        minWidth:    "280px",
        fontFamily:  "serif",
        color:       "rgba(242,217,176,0.7)",
        fontSize:    "0.75rem",
        lineHeight:  2,
        letterSpacing:"0.05em",
      }}
    >
      <p style={{ fontWeight: 700, marginBottom: "0.5rem", color: "rgba(201,168,76,0.8)" }}>
        Keyboard Navigation
      </p>
      {[
        ["↑ / PageUp",   "Previous scene"],
        ["↓ / PageDown", "Next scene"],
        ["Home",         "Return to the beginning"],
        ["End",          "Skip to the Coda"],
        ["?",            "Toggle this help"],
        ["Esc",          "Close"],
      ].map(([k, v]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: "2rem" }}>
          <kbd style={{ fontFamily: "monospace", color: "rgba(201,168,76,0.6)" }}>{k}</kbd>
          <span>{v}</span>
        </div>
      ))}
      <button
        onClick={() => setHelpVisible(false)}
        style={{
          marginTop: "1rem",
          background: "transparent",
          border:    "none",
          color:     "rgba(201,168,76,0.4)",
          fontSize:  "0.65rem",
          cursor:    "none",
          fontFamily:"serif",
          letterSpacing:"0.1em",
          textTransform:"uppercase",
        }}
      >
        Close
      </button>
    </div>
  );
}

// ─── Reduced Motion Notice ────────────────────────────────────────────────────

export function ReducedMotionNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) setShow(true);
  }, []);

  if (!show) return null;

  return (
    <div
      role="note"
      style={{
        position:   "fixed",
        top:        "1rem",
        right:      "1rem",
        zIndex:     250,
        background: "rgba(8,6,4,0.9)",
        border:     "1px solid rgba(201,168,76,0.2)",
        padding:    "0.5rem 0.8rem",
        fontFamily: "serif",
        fontSize:   "0.6rem",
        color:      "rgba(180,150,90,0.5)",
        letterSpacing:"0.08em",
        borderRadius:"2px",
        maxWidth:   "220px",
      }}
    >
      Reduced motion mode — animations simplified per your preference.
    </div>
  );
}

// ─── Master Accessibility Layer ───────────────────────────────────────────────

export function AccessibilityLayer() {
  return (
    <>
      <SkipLink />
      <SceneAnnouncer />
      <KeyboardNavigation />
      <ReducedMotionNotice />
    </>
  );
}
