import { ExperienceProvider }       from "@/components/layout/ExperienceProvider";
import { OpeningCurtain }           from "@/components/ui/OpeningCurtain";
import { SceneProgress }            from "@/components/ui/SceneProgress";
import { OvertureScene }            from "@/components/scenes/OvertureScene";
import { LetterScene }              from "@/components/scenes/LetterScene";
import { CodaScene }                from "@/components/scenes/CodaScene";
import { CathedralEnvironment }     from "@/components/environment/CathedralEnvironment";
// Phase 4
import { AudioControls }            from "@/components/audio/AudioControls";
// Phase 5
import { MemoryFragments }          from "@/components/memory/MarginNotes";
// Phase 6
import { CinematicCamera }          from "@/components/cinematic/CinematicCamera";
import { CinematicFX }              from "@/components/cinematic/SceneFlash";
// Phase 7 — Advanced Visual FX
import { AdvancedFX }               from "@/components/fx/AdvancedFX";
// Phase 8 — AI Narrative System
import { AISystem }                 from "@/components/ai/NarrativeSystem";
// Phase 9 — Phantom Presence
import { PhantomPresence }          from "@/components/ghost/PhantomPresence";
// Phase 10 — Final Experience Polish
import {
  LoadingCinematic,
  AccessibilityLayer,
  PerformanceProvider,
  PerformanceHUD,
  CustomCursor,
  MobileAdapter,
  HDRRendering,
} from "@/components/phase10";

export default function Home() {
  return (
    // Phase 10: GPU/performance context wraps everything
    <PerformanceProvider>
      <ExperienceProvider>

        {/* ── Phase 10: Accessibility & loading ───────────────────── */}
        <AccessibilityLayer />
        <LoadingCinematic />
        <MobileAdapter />
        <HDRRendering />
        <CustomCursor />
        <PerformanceHUD />   {/* dev-only FPS overlay */}

        {/* Theatrical opening curtain */}
        <OpeningCurtain />

        {/* Fixed UI chrome */}
        <SceneProgress />

        {/* Phase 4: Audio controls (fixed, bottom-right) */}
        <AudioControls />

        {/* Phase 5: Ghost memory fragments (fixed overlay, behind everything) */}
        <MemoryFragments />

        {/* Phase 6: Cinematic FX — transition flash + chromatic aberration */}
        <CinematicFX />

        {/* Phase 7: Advanced visual FX — fog, embers, cloth tear, water droplets */}
        <AdvancedFX />

        {/* Phase 8: AI narrator — floating scene narration lines */}
        <AISystem />

        {/* Phase 6: Cinematic camera rig wraps the whole scene stack */}
        <CinematicCamera>
          {/* Phase 3: Global cathedral environment (WebGL + rain + fog) */}
          <CathedralEnvironment />

          {/* Global vignette — sits above WebGL, below content */}
          <div className="vignette-overlay" style={{ zIndex: 15 }} />

          {/* ─── Scene Stack ──────────────────────────────────────── */}
          <main id="experience" style={{ position: "relative", zIndex: 10 }}>

            {/* Scene 1: Overture */}
            <OvertureScene />

            {/* Transition spacer */}
            <div style={{ height: "15vh" }} />

            {/* Scenes 2–6: The Letter */}
            <LetterScene />

            {/* Transition spacer */}
            <div style={{ height: "15vh" }} />

            {/* Scene 7: Coda */}
            <CodaScene />

          </main>

          {/* Phase 9: Phantom presence — ghost cursors, piano keys, memory wall */}
          <PhantomPresence />
        </CinematicCamera>

      </ExperienceProvider>
    </PerformanceProvider>
  );
}
