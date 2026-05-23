/**
 * Phase 4 — Music Engine
 *
 * Fur Elise played live via Tone.js, shaped in real-time by the
 * emotional vector (hesitation, scrollFrenzy, readingDepth).
 *
 * Architecture:
 *  - A PolySynth generates the piano notes
 *  - A Reverb + Delay wet/dry mix responds to scene depth
 *  - Tempo (BPM) shifts with scroll speed
 *  - Harmonic layering unlocks as readingDepth climbs
 *  - All parameters smoothly interpolate via Tone signals
 */

import type { EmotionalVector } from "@/lib/emotional/engine";
import type { SceneId } from "@/types";

// ─── Für Elise melodic sequences ─────────────────────────────────────────────

/** The iconic opening motif — repeated A theme */
const A_THEME: Array<[string, string]> = [
  ["E5", "16n"], ["D#5", "16n"], ["E5", "16n"], ["D#5", "16n"],
  ["E5", "16n"], ["B4", "16n"], ["D5", "16n"], ["C5", "16n"],
  ["A4", "8n"], ["0", "16n"],   // rest
  ["C4", "16n"], ["E4", "16n"], ["A4", "16n"],
  ["B4", "8n"], ["0", "16n"],
  ["E4", "16n"], ["G#4", "16n"], ["B4", "16n"],
  ["C5", "8n"], ["0", "16n"],
  ["E4", "16n"], ["E5", "16n"], ["D#5", "16n"],
  ["E5", "16n"], ["D#5", "16n"], ["E5", "16n"],
  ["B4", "16n"], ["D5", "16n"], ["C5", "16n"],
  ["A4", "8n"], ["0", "16n"],
  ["C4", "16n"], ["E4", "16n"], ["A4", "16n"],
  ["B4", "8n"], ["0", "16n"],
  ["E4", "16n"], ["C5", "16n"], ["B4", "16n"],
  ["A4", "4n"],
];

/** The B-theme — more lyrical, unlocked at readingDepth > 0.35 */
const B_THEME: Array<[string, string]> = [
  ["B4", "16n"], ["C5", "16n"], ["D5", "16n"], ["E5", "8n"],
  ["G4", "16n"], ["F5", "16n"], ["E5", "8n"],
  ["F4", "16n"], ["E5", "16n"], ["D5", "8n"],
  ["C4", "16n"], ["D5", "16n"], ["C5", "8n"],
  ["B3", "8n"],  ["0", "8n"],
];

/** The coda / dissolution theme — sparse, broken */
const CODA_THEME: Array<[string, string]> = [
  ["E5", "4n"], ["0", "4n"], ["D#5", "4n"], ["0", "4n"],
  ["E5", "2n"], ["0", "2n"],
  ["A4", "4n"], ["0", "8n"], ["B4", "4n"], ["0", "8n"],
  ["E4", "1n"],
];

/** Left-hand bass accompaniment cells (root positions) */
const BASS_CELLS: Array<[string[], string]> = [
  [["A2", "E3"], "4n"],
  [["E2", "B2"], "4n"],
  [["A2", "C3"], "4n"],
  [["E2", "B2"], "4n"],
];

// ─── Scene → music configuration map ─────────────────────────────────────────

interface SceneMusicConfig {
  bpm:        number;
  reverbWet:  number;
  delayWet:   number;
  volume:     number;  // dB
  theme:      "A" | "B" | "coda" | "silence";
  filterFreq: number;  // low-pass cutoff Hz
}

const SCENE_MUSIC: Record<SceneId, SceneMusicConfig> = {
  overture:        { bpm: 58,  reverbWet: 0.7, delayWet: 0.15, volume: -18, theme: "silence", filterFreq: 800  },
  threshold:       { bpm: 60,  reverbWet: 0.6, delayWet: 0.10, volume: -12, theme: "A",       filterFreq: 1200 },
  "letter-opening":{ bpm: 62,  reverbWet: 0.5, delayWet: 0.08, volume: -8,  theme: "A",       filterFreq: 2400 },
  confession:      { bpm: 68,  reverbWet: 0.4, delayWet: 0.05, volume: -6,  theme: "B",       filterFreq: 4000 },
  memory:          { bpm: 56,  reverbWet: 0.65,delayWet: 0.18, volume: -9,  theme: "B",       filterFreq: 3200 },
  dissolution:     { bpm: 50,  reverbWet: 0.8, delayWet: 0.30, volume: -12, theme: "coda",    filterFreq: 1600 },
  coda:            { bpm: 44,  reverbWet: 0.9, delayWet: 0.40, volume: -20, theme: "coda",    filterFreq: 600  },
};

// ─── Emotion → parameter mapping ─────────────────────────────────────────────

function emotionToBpmOffset(v: EmotionalVector): number {
  // Fast scroll → accelerate slightly; hesitation → decelerate
  return v.scrollFrenzy * 12 - v.hesitation * 8;
}

function emotionToVelocity(v: EmotionalVector): number {
  // [0.2 … 0.9]
  return 0.2 + v.intensity * 0.7;
}

function emotionToReverbExtra(v: EmotionalVector): number {
  // Hesitation adds cathedral-ghost reverb
  return v.hesitation * 0.25;
}

// ─── Engine class ─────────────────────────────────────────────────────────────

type Listener = (state: AudioEngineState) => void;

export interface AudioEngineState {
  isPlaying:    boolean;
  isLoaded:     boolean;
  bpm:          number;
  currentTheme: string;
  volume:       number;
}

class AudioEngine {
  private Tone:      typeof import("tone") | null = null;
  private synth:     import("tone").PolySynth | null = null;
  private bassSynth: import("tone").PolySynth | null = null;
  private reverb:    import("tone").Reverb | null = null;
  private delay:     import("tone").FeedbackDelay | null = null;
  private filter:    import("tone").Filter | null = null;
  private limiter:   import("tone").Limiter | null = null;
  private seq:       import("tone").Sequence | null = null;
  private bassSeq:   import("tone").Sequence | null = null;
  private vol:       import("tone").Volume | null = null;

  private isBooted    = false;
  private isPlaying   = false;
  private isLoaded    = false;
  private noteIdx     = 0;
  private bassIdx     = 0;
  private currentScene: SceneId = "overture";
  private currentEmotion: EmotionalVector = {
    scrollFrenzy: 0, hesitation: 0, readingDepth: 0, intensity: 0,
  };

  private listeners: Set<Listener> = new Set();

  // ── Public API ───────────────────────────────────────────────────────────

  async boot() {
    if (this.isBooted) return;
    this.isBooted = true;

    // Dynamic import to avoid SSR issues
    this.Tone = await import("tone");
    const T = this.Tone;

    // Signal chain: synth → filter → reverb → delay → vol → limiter → out
    this.limiter   = new T.Limiter(-2).toDestination();
    this.vol       = new T.Volume(-12).connect(this.limiter);
    this.delay     = new T.FeedbackDelay("8n", 0.35).connect(this.vol);
    this.reverb    = new T.Reverb({ decay: 4.5, wet: 0.55 }).connect(this.delay);
    this.filter    = new T.Filter(2400, "lowpass").connect(this.reverb);

    // Piano-like synth with slow attack and natural decay
    this.synth = new T.PolySynth(T.Synth, {
      oscillator: { type: "triangle" },
      envelope: {
        attack:  0.02,
        decay:   0.6,
        sustain: 0.3,
        release: 1.8,
      },
      volume: -4,
    }).connect(this.filter);

    // Softer bass synth
    this.bassSynth = new T.PolySynth(T.Synth, {
      oscillator: { type: "sine" },
      envelope: {
        attack:  0.04,
        decay:   0.8,
        sustain: 0.4,
        release: 2.2,
      },
      volume: -14,
    }).connect(this.filter);

    // Build the Sequence
    this.buildSequences();

    this.isLoaded = true;
    this.emit();
  }

  private buildSequences() {
    if (!this.Tone || !this.synth || !this.bassSynth) return;
    const T = this.Tone;

    const allNotes = [...A_THEME];
    let notePtr = 0;

    this.seq?.dispose();
    this.seq = new T.Sequence((time, note) => {
      void note; // index-driven below
    }, Array.from({ length: allNotes.length }, (_, i) => i), "16n");

    // Use a Part instead so we can control timing exactly
    this.seq.dispose();

    const part = new T.Part((time, event: { note: string; dur: string }) => {
      if (!this.synth || event.note === "0") return;
      const velocity = emotionToVelocity(this.currentEmotion);
      this.synth.triggerAttackRelease(event.note, event.dur, time, velocity);
    }, this.buildPart(A_THEME));

    part.loop      = true;
    part.loopEnd   = "8m";
    (this.seq as unknown) = part;

    // Bass part (loops every 4 beats)
    this.bassSeq?.dispose();
    const bassPart = new T.Part((time, event: { notes: string[]; dur: string }) => {
      if (!this.bassSynth) return;
      this.bassSynth.triggerAttackRelease(event.notes, event.dur, time, 0.45);
    }, this.buildBassPart());

    bassPart.loop    = true;
    bassPart.loopEnd = "4m";
    (this.bassSeq as unknown) = bassPart;
  }

  private buildPart(theme: Array<[string, string]>): Array<{ time: string; note: string; dur: string }> {
    const T = this.Tone!;
    let ticks = 0;
    return theme.map(([note, dur]) => {
      const timeStr = `${ticks}i`;
      ticks += T.Time(dur).toTicks();
      return { time: timeStr, note, dur };
    });
  }

  private buildBassPart(): Array<{ time: string; notes: string[]; dur: string }> {
    const T = this.Tone!;
    let ticks = 0;
    return BASS_CELLS.map(([notes, dur]) => {
      const timeStr = `${ticks}i`;
      ticks += T.Time(dur).toTicks();
      return { time: timeStr, notes, dur };
    });
  }

  async start() {
    if (!this.Tone || !this.isLoaded) return;
    await this.Tone.start();
    (this.seq as unknown as import("tone").Part)?.start(0);
    (this.bassSeq as unknown as import("tone").Part)?.start(0);
    this.Tone.getTransport().start();
    this.isPlaying = true;
    this.emit();
  }

  stop() {
    if (!this.Tone) return;
    this.Tone.getTransport().stop();
    this.isPlaying = false;
    this.emit();
  }

  setScene(scene: SceneId) {
    if (!this.Tone || scene === this.currentScene) return;
    this.currentScene = scene;
    this.applySceneConfig();
  }

  setEmotion(v: EmotionalVector) {
    this.currentEmotion = v;
    this.applyEmotionRealtime();
  }

  setVolume(db: number) {
    if (this.vol) this.vol.volume.rampTo(db, 0.5);
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  getState(): AudioEngineState {
    return {
      isPlaying:    this.isPlaying,
      isLoaded:     this.isLoaded,
      bpm:          this.Tone?.getTransport().bpm.value ?? 60,
      currentTheme: SCENE_MUSIC[this.currentScene].theme,
      volume:       this.vol?.volume.value ?? -12,
    };
  }

  destroy() {
    this.stop();
    (this.seq as unknown as import("tone").Part)?.dispose();
    (this.bassSeq as unknown as import("tone").Part)?.dispose();
    this.synth?.dispose();
    this.bassSynth?.dispose();
    this.reverb?.dispose();
    this.delay?.dispose();
    this.filter?.dispose();
    this.vol?.dispose();
    this.limiter?.dispose();
    this.isBooted = false;
    this.isLoaded = false;
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private applySceneConfig() {
    if (!this.Tone) return;
    const cfg = SCENE_MUSIC[this.currentScene];
    const T   = this.Tone;

    T.getTransport().bpm.rampTo(cfg.bpm, 4);
    if (this.reverb) this.reverb.wet.rampTo(
      Math.min(1, cfg.reverbWet + emotionToReverbExtra(this.currentEmotion)), 2
    );
    if (this.delay) this.delay.wet.rampTo(cfg.delayWet, 2);
    if (this.vol)   this.vol.volume.rampTo(cfg.volume, 3);
    if (this.filter) this.filter.frequency.rampTo(cfg.filterFreq, 3);

    this.emit();
  }

  private applyEmotionRealtime() {
    if (!this.Tone) return;
    const cfg = SCENE_MUSIC[this.currentScene];
    const T   = this.Tone;

    const targetBpm = cfg.bpm + emotionToBpmOffset(this.currentEmotion);
    T.getTransport().bpm.rampTo(Math.max(36, Math.min(100, targetBpm)), 1.5);

    if (this.reverb) {
      const wet = Math.min(1, cfg.reverbWet + emotionToReverbExtra(this.currentEmotion));
      this.reverb.wet.rampTo(wet, 0.8);
    }
  }

  private emit() {
    const s = this.getState();
    this.listeners.forEach(fn => fn(s));
  }
}

export const audioEngine = new AudioEngine();
