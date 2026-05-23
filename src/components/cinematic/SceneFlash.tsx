"use client";

import { SceneTransitionFlash, ChromaticAberration } from "./CinematicCamera";
import { useExperienceStore } from "@/lib/store";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";

export function CinematicFX() {
  const currentScene = useExperienceStore(s => s.currentScene);
  const { intensity } = useEmotionalVector();

  // Chromatic aberration kicks in during dissolution/coda + emotional peaks
  const aberrationIntensity =
    (currentScene === "dissolution" || currentScene === "coda")
      ? intensity * 0.6
      : 0;

  return (
    <>
      <SceneTransitionFlash sceneId={currentScene} />
      <ChromaticAberration intensity={aberrationIntensity} />
    </>
  );
}
