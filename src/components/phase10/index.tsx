"use client";

/**
 * Phase 10 — Final Experience Polish
 *
 * Master export that wires together all Phase 10 sub-systems:
 *  - LoadingCinematic   : theatrical loading screen
 *  - AccessibilityLayer : skip links, ARIA, keyboard navigation
 *  - PerformanceProvider: GPU tier detection + FPS monitoring
 *  - CustomCursor       : Victorian quill pen cursor
 *  - MobileAdapter      : touch, viewport, portrait/landscape
 *  - HDRRendering       : wide-gamut colours + film grain
 */

export { LoadingCinematic }        from "./LoadingCinematic";
export { AccessibilityLayer }      from "./AccessibilityLayer";
export { PerformanceProvider, PerformanceHUD } from "./GPUFallback";
export { CustomCursor }            from "./CustomCursor";
export { MobileAdapter }           from "./MobileAdapter";
export { HDRRendering, FilmGrain, ChromaticVignette } from "./HDRRendering";
