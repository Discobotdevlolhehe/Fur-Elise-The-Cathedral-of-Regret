"use client";

import { useEffect, useState } from "react";
import { emotionalEngine, type EmotionalVector } from "@/lib/emotional/engine";

/** Returns a live snapshot of the current emotional state. */
export function useEmotionalVector(): EmotionalVector {
  const [vector, setVector] = useState<EmotionalVector>({
    scrollFrenzy: 0,
    hesitation:   0,
    readingDepth: 0,
    intensity:    0,
  });

  useEffect(() => {
    emotionalEngine.boot();
    const unsub = emotionalEngine.subscribe(setVector);
    return () => { unsub(); };
  }, []);

  return vector;
}
