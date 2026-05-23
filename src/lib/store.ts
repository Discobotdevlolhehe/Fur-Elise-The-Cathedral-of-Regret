import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { ExperienceStore, SceneId, EmotionalState, Scene } from "@/types";

const INITIAL_SCENES: Scene[] = [
  { id: "overture",       label: "Overture",        scrollStart: 0,    scrollEnd: 0.08, state: "idle" },
  { id: "threshold",      label: "The Threshold",   scrollStart: 0.08, scrollEnd: 0.18, state: "idle" },
  { id: "letter-opening", label: "The Letter",      scrollStart: 0.18, scrollEnd: 0.38, state: "idle" },
  { id: "confession",     label: "Confession",      scrollStart: 0.38, scrollEnd: 0.58, state: "idle" },
  { id: "memory",         label: "The Memory",      scrollStart: 0.58, scrollEnd: 0.75, state: "idle" },
  { id: "dissolution",    label: "Dissolution",     scrollStart: 0.75, scrollEnd: 0.92, state: "idle" },
  { id: "coda",           label: "Coda",            scrollStart: 0.92, scrollEnd: 1.0,  state: "idle" },
];

const INITIAL_EMOTIONAL_STATE: EmotionalState = {
  intensity:    0,
  tempo:        0,
  hesitation:   0,
  readingDepth: 0,
};

function getDecayLevel(visitCount: number, lastVisit: number | null): number {
  if (visitCount === 0 || !lastVisit) return 0;
  const daysSince = (Date.now() - lastVisit) / (1000 * 60 * 60 * 24);
  const visitFactor = Math.min(visitCount / 10, 1);
  const timeFactor  = Math.min(daysSince / 30, 1);
  return Math.min(visitFactor * 0.6 + timeFactor * 0.4, 1);
}

export const useExperienceStore = create<ExperienceStore>()(
  subscribeWithSelector((set, get) => ({
    // Scene management
    scenes:        INITIAL_SCENES,
    currentScene:  "overture",
    scrollProgress: 0,

    setScrollProgress: (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      const scenes  = get().scenes;
      const active  = scenes.find(s => clamped >= s.scrollStart && clamped < s.scrollEnd);
      set({
        scrollProgress: clamped,
        currentScene:   active?.id ?? "coda",
      });
    },

    setCurrentScene: (id: SceneId) => set({ currentScene: id }),

    // Emotional state
    emotionalState: INITIAL_EMOTIONAL_STATE,
    updateEmotionalState: (partial: Partial<EmotionalState>) =>
      set(state => ({
        emotionalState: { ...state.emotionalState, ...partial },
      })),

    // Audio
    audioEnabled: true,
    audioVolume:  0.7,
    toggleAudio:  () => set(state => ({ audioEnabled: !state.audioEnabled })),

    // UI
    isLoading:     true,
    curtainLifted: false,
    setCurtainLifted: (v: boolean) => set({ curtainLifted: v }),

    // Decay persistence (loaded from localStorage on mount)
    visitCount: 0,
    lastVisit:  null,
    decayLevel: 0,
  }))
);

// Hydrate decay state from localStorage (call once on client mount)
export function hydrateDecayState() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("fur-elise-decay");
    if (!raw) {
      // First visit — still need to clear isLoading
      localStorage.setItem("fur-elise-decay", JSON.stringify({
        visitCount: 1,
        lastVisit:  Date.now(),
      }));
      useExperienceStore.setState({ isLoading: false });
      return;
    }
    const { visitCount, lastVisit } = JSON.parse(raw);
    const newCount = visitCount + 1;
    const decayLevel = getDecayLevel(newCount, lastVisit);
    useExperienceStore.setState({
      visitCount: newCount,
      lastVisit,
      decayLevel,
      isLoading: false,
    });
    localStorage.setItem("fur-elise-decay", JSON.stringify({
      visitCount: newCount,
      lastVisit:  Date.now(),
    }));
  } catch {
    // localStorage unavailable (private mode, etc.)
  }
}
