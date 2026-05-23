"use client";

import { useExperienceStore } from "@/lib/store";
import { SCENE_CONFIG } from "@/lib/scenes/manager";

export function SceneProgress() {
  const { currentScene, scrollProgress } = useExperienceStore();

  const scenes = Object.values(SCENE_CONFIG);
  const currentIdx = scenes.findIndex(s => s.id === currentScene);

  return (
    <div
      className="fixed right-8 top-1/2 -translate-y-1/2 z-[40] flex flex-col gap-3 items-center"
      aria-label="Scene navigation"
      role="navigation"
    >
      {scenes.map((scene, i) => {
        const isActive  = scene.id === currentScene;
        const isPast    = i < currentIdx;

        return (
          <div
            key={scene.id}
            className="relative group flex items-center gap-3"
            title={scene.label}
          >
            {/* Hover label */}
            <span
              className="absolute right-6 whitespace-nowrap gold-ornament opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ fontSize: "0.6rem", letterSpacing: "0.2em" }}
            >
              {scene.label}
            </span>

            {/* Dot */}
            <div
              style={{
                width:        isActive ? "6px"  : "4px",
                height:       isActive ? "6px"  : "4px",
                borderRadius: "50%",
                backgroundColor: isActive
                  ? "rgba(201,168,76,0.9)"
                  : isPast
                  ? "rgba(201,168,76,0.4)"
                  : "rgba(201,168,76,0.15)",
                border:      isActive ? "1px solid rgba(201,168,76,0.6)" : "none",
                boxShadow:   isActive ? "0 0 8px rgba(201,168,76,0.4)" : "none",
                transition:  "all 0.5s ease",
              }}
            />
          </div>
        );
      })}

      {/* Scroll progress line */}
      <div
        className="mt-2"
        style={{
          width:           "1px",
          height:          "60px",
          background:      "rgba(201,168,76,0.1)",
          position:        "relative",
          overflow:        "hidden",
        }}
      >
        <div
          style={{
            position:   "absolute",
            top:        0,
            left:       0,
            width:      "100%",
            height:     `${scrollProgress * 100}%`,
            background: "rgba(201,168,76,0.5)",
            transition: "height 0.1s linear",
          }}
        />
      </div>
    </div>
  );
}
