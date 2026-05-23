"use client";

import { useEffect } from "react";
import { initLenis }          from "@/lib/animation/controller";
import { hydrateDecayState }  from "@/lib/store";
import { emotionalEngine }    from "@/lib/emotional/engine";
import { initMemoryArchive }  from "@/lib/memory/archive";
import { audioEngine }        from "@/lib/audio/engine";

interface ExperienceProviderProps {
  children: React.ReactNode;
}

export function ExperienceProvider({ children }: ExperienceProviderProps) {
  useEffect(() => {
    // Smooth scroll engine
    initLenis();

    // Phase 3 legacy: hydrate decay into Zustand store
    hydrateDecayState();

    // Phase 5: init full memory archive system
    initMemoryArchive();

    // Boot the emotional engine — listens to scroll / cursor globally
    emotionalEngine.boot();

    // Phase 4: pre-load the audio engine (doesn't start playback yet)
    audioEngine.boot().catch(console.error);

    return () => {
      emotionalEngine.destroy();
      audioEngine.destroy();
    };
  }, []);

  return <>{children}</>;
}
