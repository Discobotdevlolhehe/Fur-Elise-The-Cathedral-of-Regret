"use client";

import { useEffect, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useExperienceStore } from "@/lib/store";
import type { SceneId } from "@/types";

// Scene configuration with narrative metadata
export const SCENE_CONFIG = {
  overture: {
    id:          "overture" as SceneId,
    label:       "Overture",
    description: "The curtain rises on darkness. A cathedral breathes.",
    color:       "#0a0806",
    textColor:   "#c9a84c",
    musicCue:    "intro",
    ambience:    0.1,
  },
  threshold: {
    id:          "threshold" as SceneId,
    label:       "The Threshold",
    description: "You stand before the door of the archive.",
    color:       "#120d09",
    textColor:   "#e8d5b0",
    musicCue:    "threshold",
    ambience:    0.3,
  },
  "letter-opening": {
    id:          "letter-opening" as SceneId,
    label:       "The Letter",
    description: "Elise — if you are reading this, then time has not yet consumed my shame.",
    color:       "#1a1108",
    textColor:   "#f2d9b0",
    musicCue:    "andante",
    ambience:    0.6,
  },
  confession: {
    id:          "confession" as SceneId,
    label:       "Confession",
    description: "The ink trembles. The hand that wrote this was not steady.",
    color:       "#1f1208",
    textColor:   "#f9edd8",
    musicCue:    "allegretto",
    ambience:    0.8,
  },
  memory: {
    id:          "memory" as SceneId,
    label:       "The Memory",
    description: "I remember the evening you played it back to me.",
    color:       "#160e08",
    textColor:   "#e8c07e",
    musicCue:    "adagio",
    ambience:    0.7,
  },
  dissolution: {
    id:          "dissolution" as SceneId,
    label:       "Dissolution",
    description: "The letter begins to come apart in your hands.",
    color:       "#0d0906",
    textColor:   "#917f6b",
    musicCue:    "diminuendo",
    ambience:    0.4,
  },
  coda: {
    id:          "coda" as SceneId,
    label:       "Coda",
    description: "Silence. Then, faintly — the first three notes.",
    color:       "#080604",
    textColor:   "#5c3912",
    musicCue:    "coda",
    ambience:    0.15,
  },
} as const;

// ─── Scene transition orchestrator ──────────────────────────────────────────

export function useSceneManager() {
  const { currentScene, setCurrentScene } = useExperienceStore();

  const transitionTo = useCallback((nextScene: SceneId) => {
    if (nextScene === currentScene) return;

    const config = SCENE_CONFIG[nextScene];

    // Animate background color of the root
    gsap.to("body", {
      backgroundColor: config.color,
      duration:        1.8,
      ease:            "slow-burn",
    });

    setCurrentScene(nextScene);
  }, [currentScene, setCurrentScene]);

  // Register all scroll-based scene transitions
  useEffect(() => {
    const triggers: ReturnType<typeof ScrollTrigger.create>[] = [];

    Object.values(SCENE_CONFIG).forEach((scene) => {
      const trigger = ScrollTrigger.create({
        trigger:    `[data-scene="${scene.id}"]`,
        start:      "top center",
        end:        "bottom center",
        onEnter:    () => transitionTo(scene.id),
        onEnterBack:() => transitionTo(scene.id),
      });
      triggers.push(trigger);
    });

    return () => triggers.forEach(t => t.kill());
  }, [transitionTo]);

  return {
    currentScene,
    currentConfig: SCENE_CONFIG[currentScene],
    transitionTo,
  };
}
