// Scene system types
export type SceneId =
  | "overture"
  | "threshold"
  | "letter-opening"
  | "confession"
  | "memory"
  | "dissolution"
  | "coda";

export type SceneState = "idle" | "entering" | "active" | "exiting" | "complete";

export interface Scene {
  id: SceneId;
  label: string;
  scrollStart: number; // 0–1 normalized scroll position
  scrollEnd: number;
  state: SceneState;
  musicCue?: string;
  ambientIntensity?: number; // 0–1 candle/atmosphere intensity
}

// Animation controller types
export interface AnimationController {
  gsap: typeof import("gsap").gsap;
  lenis: import("lenis").default | null;
  scrollProgress: number; // 0–1
  currentScene: SceneId;
  isPaused: boolean;
}

// Emotional state (used by typography engine in Phase 2)
export interface EmotionalState {
  intensity:    number; // 0–1
  tempo:        number; // scroll speed derived
  hesitation:   number; // cursor dwell time
  readingDepth: number; // how far through the letter
}

// Typography engine
export interface TypographyVariant {
  fontFamily:   string;
  fontSize:     string;
  letterSpacing: string;
  lineHeight:   string;
  opacity:      number;
  transform:    string;
}

// Asset streaming
export interface AssetManifest {
  id:       string;
  src:      string;
  type:     "image" | "audio" | "font" | "shader";
  priority: "critical" | "scene" | "lazy";
  loaded:   boolean;
}

// Global store shape
export interface ExperienceStore {
  // Scene management
  scenes:        Scene[];
  currentScene:  SceneId;
  scrollProgress: number;
  setScrollProgress: (p: number) => void;
  setCurrentScene: (id: SceneId) => void;

  // Emotional state
  emotionalState: EmotionalState;
  updateEmotionalState: (partial: Partial<EmotionalState>) => void;

  // Audio
  audioEnabled:  boolean;
  audioVolume:   number;
  toggleAudio:   () => void;

  // UI
  isLoading:     boolean;
  curtainLifted: boolean;
  setCurtainLifted: (v: boolean) => void;

  // Decay persistence (Phase 5)
  visitCount:    number;
  lastVisit:     number | null;
  decayLevel:    number; // 0–1
}

// GLSL shader uniform types
export interface ShaderUniforms {
  uTime:      { value: number };
  uProgress:  { value: number };
  uIntensity: { value: number };
  uMouse:     { value: [number, number] };
  uResolution:{ value: [number, number] };
}
