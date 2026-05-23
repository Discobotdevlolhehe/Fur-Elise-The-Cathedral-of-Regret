"use client";

import { useEffect, useRef, useState } from "react";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";

/**
 * CandlePhysics
 *
 * Manages the real-time state of multiple candles.
 * Inputs: cursor position, microphone amplitude, bass frequencies.
 * Output: per-candle FlameState consumed by DOM candles + Three.js candles.
 */

export interface FlameState {
  id:        number;
  tiltX:     number;   // degrees
  tiltZ:     number;   // degrees
  scaleX:    number;   // 0.7 – 1.3
  scaleY:    number;
  opacity:   number;
  glowSize:  number;   // px
  glowAlpha: number;
}

// Candle definitions — relative positions on screen (0–1)
const CANDLE_DEFS = [
  { id: 0, weight: 1.0 }, // centre left
  { id: 1, weight: 0.8 }, // centre right
  { id: 2, weight: 0.6 }, // far left bg
  { id: 3, weight: 0.6 }, // far right bg
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

class CandlePhysicsEngine {
  private flames: FlameState[];
  private targets: FlameState[];
  private listeners: Set<(f: FlameState[]) => void> = new Set();
  private rafId: number | null = null;
  private time = 0;
  private micAmplitude = 0;
  private bassAmplitude = 0;
  private cursorDX = 0;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private isBooted = false;

  constructor() {
    this.flames  = CANDLE_DEFS.map(c => this.defaultFlame(c.id));
    this.targets = CANDLE_DEFS.map(c => this.defaultFlame(c.id));
  }

  private defaultFlame(id: number): FlameState {
    return { id, tiltX: 0, tiltZ: 0, scaleX: 1, scaleY: 1, opacity: 0.95, glowSize: 80, glowAlpha: 0.18 };
  }

  boot() {
    if (this.isBooted) return;
    this.isBooted = true;
    window.addEventListener("mousemove", this.onCursor, { passive: true });
    this.tick();
  }

  destroy() {
    if (!this.isBooted) return;
    this.isBooted = false;
    window.removeEventListener("mousemove", this.onCursor);
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.stopMic();
  }

  subscribe(fn: (f: FlameState[]) => void) {
    this.listeners.add(fn);
    fn([...this.flames]);
    return () => this.listeners.delete(fn);
  }

  async requestMic(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      const ctx     = new AudioContext();
      const source  = ctx.createMediaStreamSource(stream);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      source.connect(this.analyser);
      return true;
    } catch {
      return false;
    }
  }

  stopMic() {
    this.micStream?.getTracks().forEach(t => t.stop());
    this.micStream = null;
    this.analyser  = null;
    this.freqData  = null;
  }

  // Inject emotional intensity from outside (from scroll engine)
  setEmotionalIntensity(v: number) {
    this.bassAmplitude = v;
  }

  private onCursor = (e: MouseEvent) => {
    this.cursorDX = (e.clientX / window.innerWidth - 0.5) * 2; // –1 … +1
  };

  private readMic() {
    if (!this.analyser || !this.freqData) return;
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    for (let i = 0; i < this.freqData.length; i++) sum += this.freqData[i];
    const avg = sum / (this.freqData.length * 255);
    this.micAmplitude = avg;
    // Bass: first few bins
    const bassSum = this.freqData[0] + this.freqData[1] + this.freqData[2];
    this.bassAmplitude = Math.max(this.bassAmplitude, bassSum / (3 * 255));
  }

  private lastTickTime = 0;
  private readonly TICK_INTERVAL = 1000 / 30; // OPTIMISATION: 30fps physics (not 60)

  private tick = (now: number = performance.now()) => {
    // Only run physics logic every ~33ms (30fps)
    if (now - this.lastTickTime >= this.TICK_INTERVAL) {
      this.lastTickTime = now;
      this.time += 0.033;
      this.readMic();

    for (let i = 0; i < CANDLE_DEFS.length; i++) {
      const w   = CANDLE_DEFS[i].weight;
      const t   = this.time;
      const seed = i * 1.37;

      // Organic noise for natural flicker
      const noise =
        Math.sin(t * 6.7  + seed)       * 0.04 +
        Math.sin(t * 11.3 + seed * 2.1) * 0.025 +
        Math.sin(t * 3.2  + seed * 0.7) * 0.015;

      // Cursor: candles tilt in cursor direction
      const cursorTilt = this.cursorDX * 9 * w;

      // Mic response: agitation
      const micJolt = this.micAmplitude * 20;

      // Bass frequencies: bloom
      const bassBloom = this.bassAmplitude * 1.4;

      const tgt = this.targets[i];
      tgt.tiltZ   = cursorTilt + noise * 6;
      tgt.tiltX   = Math.sin(t * 4.1 + seed) * 2 + micJolt * 0.5;
      tgt.scaleX  = 1 + noise * 0.6 + micJolt * 0.06;
      tgt.scaleY  = 1 + noise * 0.3 + bassBloom * 0.12;
      tgt.opacity = 0.88 + noise * 0.08 + micJolt * 0.04;
      tgt.glowSize  = 80 + bassBloom * 60 + micJolt * 30;
      tgt.glowAlpha = 0.15 + bassBloom * 0.12 + micJolt * 0.06;
    }

    // Lerp current toward target
    for (let i = 0; i < this.flames.length; i++) {
      const f = this.flames[i];
      const t = this.targets[i];
      f.tiltX   = lerp(f.tiltX,   t.tiltX,   0.12);
      f.tiltZ   = lerp(f.tiltZ,   t.tiltZ,   0.08);
      f.scaleX  = lerp(f.scaleX,  t.scaleX,  0.10);
      f.scaleY  = lerp(f.scaleY,  t.scaleY,  0.10);
      f.opacity = lerp(f.opacity, t.opacity, 0.08);
      f.glowSize  = lerp(f.glowSize,  t.glowSize,  0.06);
      f.glowAlpha = lerp(f.glowAlpha, t.glowAlpha, 0.06);
    }

      this.emit();
    } // end throttle gate

    this.rafId = requestAnimationFrame(this.tick);
  };

  private emit() {
    const snapshot = this.flames.map(f => ({ ...f }));
    this.listeners.forEach(fn => fn(snapshot));
  }
}

export const candlePhysics = new CandlePhysicsEngine();

// ─── React hook ───────────────────────────────────────────────────────────────

export function useCandlePhysics(): FlameState[] {
  const [flames, setFlames] = useState<FlameState[]>(() =>
    Array.from({ length: 4 }, (_, i) => ({
      id: i, tiltX: 0, tiltZ: 0,
      scaleX: 1, scaleY: 1,
      opacity: 0.95, glowSize: 80, glowAlpha: 0.18,
    }))
  );

  const vector = useEmotionalVector();

  useEffect(() => {
    candlePhysics.setEmotionalIntensity(vector.intensity);
  }, [vector.intensity]);

  useEffect(() => {
    candlePhysics.boot();
    const unsub = candlePhysics.subscribe(setFlames);
    return () => { unsub(); };
  }, []);

  return flames;
}

// ─── Mic permission hook ──────────────────────────────────────────────────────

export function useMicPermission() {
  const [granted, setGranted] = useState(false);

  const request = async () => {
    const ok = await candlePhysics.requestMic();
    setGranted(ok);
  };

  return { granted, request };
}
