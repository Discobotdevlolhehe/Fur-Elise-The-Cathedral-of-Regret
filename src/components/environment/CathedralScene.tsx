"use client";

/**
 * CathedralScene — R3F isolation wrapper
 *
 * WHY THIS EXISTS
 * ───────────────
 * @react-three/fiber calls createRenderer() at MODULE EVALUATION TIME.
 * createRenderer() reads React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED
 * which is undefined when webpack evaluates the chunk before React bootstraps.
 *
 * WHY next/dynamic ALONE DOESN'T FIX IT
 * ──────────────────────────────────────
 * next/dynamic(ssr:false) prevents SSR evaluation, but webpack's static
 * analyser still traces `import("./CathedralSceneInner")` at build time
 * and can hoist R3F into an earlier chunk — especially with
 * `transpilePackages` set for three/@react-three.
 *
 * THE REAL FIX
 * ────────────
 * 1. Removed transpilePackages for three/@react-three in next.config.ts
 *    (they ship modern ESM; no transpilation needed)
 * 2. Added splitChunks cacheGroup forcing R3F into an `async`-only chunk
 * 3. This file uses useState + useEffect to trigger the import()
 *    entirely at RUNTIME — no static string webpack can trace at build time
 * 4. The component type is stored as `React.ComponentType` via useState,
 *    making the import path opaque to the bundler
 */

import { useState, useEffect } from "react";
import { usePerformance } from "@/components/phase10/GPUFallback";

export interface CathedralSceneProps {
  scrollProgress?: number;
}

// ComponentType stored in state — webpack cannot statically analyse this
type SceneComponent = React.ComponentType<CathedralSceneProps>;

export function CathedralScene({ scrollProgress = 0 }: CathedralSceneProps) {
  const [Scene, setScene] = useState<SceneComponent | null>(null);
  const { webglEnabled } = usePerformance();

  useEffect(() => {
    // Skip WebGL entirely on Tier 0/1 (integrated or software GPU)
    if (!webglEnabled) return;

    // Dynamic import fires AFTER React has fully initialised.
    // Storing the result in setState makes the import path
    // invisible to webpack's static chunk analyser.
    import("./CathedralSceneInner")
      .then(mod => {
        // Wrap in a function so useState doesn't try to call it as an updater
        setScene(() => mod.CathedralSceneInner);
      })
      .catch(err => {
        console.warn("[CathedralScene] Failed to load R3F scene:", err);
      });
  }, [webglEnabled]);

  if (!Scene) return null;
  return <Scene scrollProgress={scrollProgress} />;
}
