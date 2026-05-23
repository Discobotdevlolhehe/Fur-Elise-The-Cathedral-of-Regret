"use client";

import { useEffect, useState, useCallback } from "react";
import { audioEngine, type AudioEngineState } from "@/lib/audio/engine";
import { useExperienceStore } from "@/lib/store";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import type { SceneId } from "@/types";

export function useAudioEngine() {
  const [state, setState] = useState<AudioEngineState>({
    isPlaying:    false,
    isLoaded:     false,
    bpm:          60,
    currentTheme: "silence",
    volume:       -12,
  });

  const audioEnabled  = useExperienceStore(s => s.audioEnabled);
  const currentScene  = useExperienceStore(s => s.currentScene);
  const toggleAudio   = useExperienceStore(s => s.toggleAudio);
  const emotionalVec  = useEmotionalVector();

  // Boot the engine once
  useEffect(() => {
    audioEngine.boot().catch(console.error);
    const unsub = audioEngine.subscribe(setState);

    // Browsers require a user gesture before AudioContext can start.
    // Attempt autoplay immediately; if blocked, retry on the first interaction.
    const tryStart = () => {
      if (useExperienceStore.getState().audioEnabled) {
        audioEngine.start().catch(console.error);
      }
    };
    const onInteraction = () => {
      tryStart();
      ["click","keydown","touchstart","scroll"].forEach(evt =>
        window.removeEventListener(evt, onInteraction)
      );
    };
    ["click","keydown","touchstart","scroll"].forEach(evt =>
      window.addEventListener(evt, onInteraction, { passive: true, once: true })
    );
    // Also try immediately after a short delay (works if page loaded mid-gesture)
    const t = setTimeout(tryStart, 1200);

    return () => {
      unsub();
      clearTimeout(t);
      ["click","keydown","touchstart","scroll"].forEach(evt =>
        window.removeEventListener(evt, onInteraction)
      );
    };
  }, []);

  // Mirror audioEnabled → play/stop
  useEffect(() => {
    if (!state.isLoaded) return;
    if (audioEnabled && !state.isPlaying) {
      audioEngine.start().catch(console.error);
    } else if (!audioEnabled && state.isPlaying) {
      audioEngine.stop();
    }
  }, [audioEnabled, state.isLoaded, state.isPlaying]);

  // Wire current scene to music engine
  useEffect(() => {
    audioEngine.setScene(currentScene as SceneId);
  }, [currentScene]);

  // Feed emotional vector to music engine each frame
  useEffect(() => {
    audioEngine.setEmotion(emotionalVec);
  }, [emotionalVec]);

  const handleToggle = useCallback(async () => {
    toggleAudio();
  }, [toggleAudio]);

  const handleVolumeChange = useCallback((db: number) => {
    audioEngine.setVolume(db);
  }, []);

  return {
    ...state,
    audioEnabled,
    emotionalVec,
    toggleAudio: handleToggle,
    setVolume:   handleVolumeChange,
  };
}
