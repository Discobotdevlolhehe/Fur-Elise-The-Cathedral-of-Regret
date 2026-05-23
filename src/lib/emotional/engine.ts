/**
 * Emotional Typography Engine — Phase 2
 *
 * Tracks user behaviour in real-time and emits a composite
 * "emotional vector" that drives text deformation, ink
 * bleeding intensity, and candlelight responsiveness.
 */

export interface EmotionalVector {
  /** 0–1: how fast the user is scrolling (decays over time) */
  scrollFrenzy: number;
  /** 0–1: how long the cursor has been still over text */
  hesitation: number;
  /** 0–1: cumulative reading depth through the letter */
  readingDepth: number;
  /** 0–1: overall emotional intensity composite */
  intensity: number;
}

type Listener = (v: EmotionalVector) => void;

class EmotionalEngine {
  private vector: EmotionalVector = {
    scrollFrenzy: 0,
    hesitation:   0,
    readingDepth: 0,
    intensity:    0,
  };

  private listeners: Set<Listener> = new Set();
  private lastScrollY    = 0;
  private lastScrollT    = 0;
  private lastCursorMove = Date.now();
  private cursorStillTimer: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;
  private isBooted = false;

  // ── Public API ─────────────────────────────────────────────────────────────

  boot() {
    if (this.isBooted || typeof window === "undefined") return;
    this.isBooted = true;

    window.addEventListener("scroll",    this.onScroll,    { passive: true });
    window.addEventListener("mousemove", this.onMouseMove, { passive: true });
    window.addEventListener("touchmove", this.onTouchMove, { passive: true });

    this.tick();
  }

  destroy() {
    if (!this.isBooted) return;
    window.removeEventListener("scroll",    this.onScroll);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("touchmove", this.onTouchMove);
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.cursorStillTimer) clearTimeout(this.cursorStillTimer);
    this.isBooted = false;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    fn(this.vector);
    return () => this.listeners.delete(fn);
  }

  getVector(): EmotionalVector {
    return { ...this.vector };
  }

  // ── Private handlers ───────────────────────────────────────────────────────

  private onScroll = () => {
    const now   = Date.now();
    const dy    = Math.abs(window.scrollY - this.lastScrollY);
    const dt    = Math.max(1, now - this.lastScrollT);
    const speed = dy / dt; // px/ms

    this.vector.scrollFrenzy = Math.min(1, this.vector.scrollFrenzy + speed * 0.08);

    this.lastScrollY = window.scrollY;
    this.lastScrollT = now;

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll > 0) {
      this.vector.readingDepth = window.scrollY / maxScroll;
    }
  };

  private onMouseMove = () => {
    this.lastCursorMove = Date.now();
    this.vector.hesitation = Math.max(0, this.vector.hesitation - 0.15);

    if (this.cursorStillTimer) clearTimeout(this.cursorStillTimer);
    this.cursorStillTimer = setTimeout(() => {
      // Cursor still for 1.2 s → build hesitation
    }, 1200);
  };

  private onTouchMove = () => this.onMouseMove();

  private tick = () => {
    // Decay frenzy
    this.vector.scrollFrenzy = Math.max(0, this.vector.scrollFrenzy - 0.012);

    // Hesitation climbs while cursor is still
    const stillFor = (Date.now() - this.lastCursorMove) / 1000;
    if (stillFor > 1.2) {
      this.vector.hesitation = Math.min(1, stillFor / 8);
    }

    // Composite
    this.vector.intensity =
      this.vector.scrollFrenzy * 0.35 +
      this.vector.hesitation   * 0.30 +
      this.vector.readingDepth * 0.35;

    this.emit();
    this.rafId = requestAnimationFrame(this.tick);
  };

  private emit() {
    const snapshot = { ...this.vector };
    this.listeners.forEach(fn => fn(snapshot));
  }
}

export const emotionalEngine = new EmotionalEngine();
