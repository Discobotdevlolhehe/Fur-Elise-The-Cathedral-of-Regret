"use client";

/**
 * Phase 9 — Multiplayer Ghost Mode UI
 *
 * Components:
 *  - PhantomCursors       — replays previous visitors' cursor paths
 *  - GhostPianoKeys       — piano keys that press themselves from prior visit audio
 *  - FootprintTrail       — faint scroll-path footprints from past sessions
 *  - MemoryWall           — persistent anonymous annotation system
 *  - GhostAnnotations     — floating emotional annotations from past visitors
 *  - PhantomPresence      — master wrapper that mounts all ghost features
 */

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import { useExperienceStore }   from "@/lib/store";
import {
  loadPhantomSessions,
  loadMemoryWall,
  addMemoryWallEntry,
  phantomRecorder,
  type PhantomSession,
  type MemoryWallEntry,
} from "@/lib/ghost/engine";

// ─── Phantom Cursor ───────────────────────────────────────────────────────────

interface GhostCursor {
  session: PhantomSession;
  pointIndex: number;
  x: number;
  y: number;
  opacity: number;
}

export function PhantomCursors() {
  const [ghosts, setGhosts] = useState<GhostCursor[]>([]);

  useEffect(() => {
    const sessions = loadPhantomSessions();
    if (sessions.length === 0) return;

    // Only show the 2 most recent phantom sessions as cursors
    const recent = sessions.slice(-2);
    const initial: GhostCursor[] = recent
      .filter(s => s.cursorPath.length > 0)
      .map(s => ({
        session:    s,
        pointIndex: 0,
        x: s.cursorPath[0].x,
        y: s.cursorPath[0].y,
        opacity: 0,
      }));

    setGhosts(initial);

    const interval = setInterval(() => {
      setGhosts(prev => prev.map(g => {
        const path = g.session.cursorPath;
        const next = (g.pointIndex + 1) % path.length;
        const pt   = path[next];
        // Ghost fades in, then fades over time
        const age  = (Date.now() - g.session.timestamp) / (1000 * 60 * 60 * 24);
        const fade = Math.max(0.05, 0.35 - age * 0.04);
        return {
          ...g,
          pointIndex: next,
          x:          pt.x,
          y:          pt.y,
          opacity:    fade,
        };
      }));
    }, 400); // slow, dreamlike playback

    return () => clearInterval(interval);
  }, []);

  if (ghosts.length === 0) return null;

  return (
    <div
      aria-hidden
      style={{
        position:      "fixed",
        inset:         0,
        pointerEvents: "none",
        zIndex:        85,
        overflow:      "hidden",
      }}
    >
      {ghosts.map((g, i) => (
        <div
          key={g.session.id}
          style={{
            position:   "absolute",
            left:       `${g.x * 100}%`,
            top:        `${g.y * 100}%`,
            transform:  "translate(-50%, -50%)",
            opacity:    g.opacity,
            transition: "left 0.4s ease, top 0.4s ease, opacity 1s ease",
            width:      "12px",
            height:     "20px",
          }}
        >
          {/* Ghost cursor SVG */}
          <svg viewBox="0 0 12 20" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 0 L0 14 L4 10 L7 18 L9 17 L6 9 L10 9 Z"
              fill={i === 0 ? "rgba(180,140,80,0.6)" : "rgba(120,100,60,0.4)"}
              stroke="none"
            />
          </svg>
          {/* Subtle halo */}
          <div style={{
            position:     "absolute",
            top:          "50%",
            left:         "50%",
            transform:    "translate(-50%,-50%)",
            width:        "30px",
            height:       "30px",
            borderRadius: "50%",
            background:   "radial-gradient(circle, rgba(180,140,80,0.15) 0%, transparent 70%)",
            animation:    "ghostPulse 3s ease-in-out infinite",
          }} />
        </div>
      ))}
      <style>{`
        @keyframes ghostPulse {
          0%, 100% { transform: translate(-50%,-50%) scale(1);   opacity: 1;   }
          50%       { transform: translate(-50%,-50%) scale(1.4); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

// ─── Ghost Piano Keys ─────────────────────────────────────────────────────────

const FUR_ELISE_SEQUENCE = [
  // Simplified Für Elise theme as note indices (0=E4, relative)
  4, 3, 4, 3, 4, 0, 3, 1, 2, 5, 7, 8, 7, 5, 4
];

export function GhostPianoKeys({ visible }: { visible: boolean }) {
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const seqRef = useRef(0);
  const sessions = useMemo(() => loadPhantomSessions(), []);

  useEffect(() => {
    if (!visible || sessions.length === 0) return;

    // Play the ghost sequence slowly, representing phantom pianist
    const interval = setInterval(() => {
      const key = FUR_ELISE_SEQUENCE[seqRef.current % FUR_ELISE_SEQUENCE.length];
      setActiveKey(key);
      seqRef.current++;
      setTimeout(() => setActiveKey(null), 200);
    }, 800);

    return () => clearInterval(interval);
  }, [visible, sessions.length]);

  if (!visible) return null;

  const keys = Array.from({ length: 15 }, (_, i) => i);

  return (
    <div
      aria-hidden
      style={{
        position:      "fixed",
        bottom:        "8vh",
        left:          "50%",
        transform:     "translateX(-50%)",
        display:       "flex",
        gap:           "2px",
        zIndex:        80,
        pointerEvents: "none",
        opacity:       0.5,
      }}
    >
      {keys.map(i => (
        <div
          key={i}
          style={{
            width:         "18px",
            height:        "60px",
            background:    activeKey === i
              ? "rgba(255, 200, 80, 0.8)"
              : "rgba(40, 25, 10, 0.6)",
            border:        "1px solid rgba(180,140,80,0.2)",
            borderRadius:  "0 0 3px 3px",
            transition:    "background 0.12s ease",
            boxShadow:     activeKey === i
              ? "0 0 12px rgba(255,180,50,0.6)"
              : "none",
          }}
        />
      ))}
      {sessions.length > 0 && (
        <div style={{
          position:   "absolute",
          bottom:     "calc(100% + 8px)",
          left:       "50%",
          transform:  "translateX(-50%)",
          fontSize:   "0.55rem",
          letterSpacing: "0.15em",
          color:      "rgba(180,140,80,0.4)",
          whiteSpace: "nowrap",
          fontFamily: "serif",
          fontStyle:  "italic",
        }}>
          a phantom plays
        </div>
      )}
    </div>
  );
}

// ─── Footprint Trail ──────────────────────────────────────────────────────────

export function FootprintTrail() {
  const sessions = useMemo(() => loadPhantomSessions(), []);

  const footprints = useMemo(() => {
    if (sessions.length === 0) return [];
    const recent = sessions.slice(-2);
    return recent.flatMap((s, si) =>
      s.lingeredAt.map((progress, i) => {
        // Deterministic x offset using session index + lingered index
        const seed = (si * 997 + i * 31 + 42) & 0xffffffff;
        const xOff = ((seed % 100) / 100 - 0.5) * 8;
        return {
          id:      `${s.id}-${i}`,
          y:       progress * 100,
          x:       48 + xOff,
          opacity: Math.max(0.05, 0.3 - (s.visitNumber * 0.04)),
          age:     sessions.length - sessions.indexOf(s),
        };
      })
    );
  }, [sessions]);

  if (footprints.length === 0) return null;

  return (
    <div
      aria-hidden
      style={{
        position:      "absolute",
        left:          0,
        top:           0,
        width:         "100%",
        height:        "100%",
        pointerEvents: "none",
        zIndex:        7,
        overflow:      "hidden",
      }}
    >
      {footprints.map(fp => (
        <div
          key={fp.id}
          style={{
            position:     "absolute",
            left:         `${fp.x}%`,
            top:          `${fp.y}%`,
            width:        "6px",
            height:       "9px",
            borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
            background:   `rgba(120, 80, 30, ${fp.opacity})`,
            transform:    `rotate(${Math.random() > 0.5 ? 12 : -12}deg)`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Memory Wall ──────────────────────────────────────────────────────────────

export function MemoryWall({ visible }: { visible: boolean }) {
  const [entries, setEntries]   = useState<MemoryWallEntry[]>([]);
  const [inputMode, setInput]   = useState(false);
  const [draft,     setDraft]   = useState("");

  useEffect(() => {
    if (visible) setEntries(loadMemoryWall());
  }, [visible]);

  const submit = useCallback(() => {
    if (!draft.trim()) return;
    addMemoryWallEntry(draft.trim());
    setEntries(loadMemoryWall());
    setDraft("");
    setInput(false);
  }, [draft]);

  if (!visible) return null;

  return (
    <div
      style={{
        position:   "fixed",
        right:      "2vw",
        top:        "20vh",
        width:      "clamp(160px, 16vw, 220px)",
        zIndex:     75,
        pointerEvents: "auto",
      }}
    >
      {/* Wall entries */}
      <div style={{ position: "relative", minHeight: "8rem" }}>
        {entries.map(e => (
          <div
            key={e.id}
            style={{
              position:    "absolute",
              left:        `${(e.x - 60) * 0.8}%`,
              top:         `${(e.y - 20) * 1.2}px`,
              fontSize:    "0.6rem",
              fontFamily:  "serif",
              fontStyle:   "italic",
              color:       `rgba(160,110,50,${e.opacity})`,
              letterSpacing: "0.04em",
              whiteSpace:  "nowrap",
              transform:   `rotate(${(Math.random() - 0.5) * 8}deg)`,
              maxWidth:    "14ch",
              overflow:    "hidden",
              textOverflow:"ellipsis",
            }}
          >
            {e.text}
          </div>
        ))}
      </div>

      {/* Annotation prompt */}
      <div style={{ marginTop: "1rem", textAlign: "center" }}>
        {!inputMode ? (
          <button
            onClick={() => setInput(true)}
            style={{
              fontSize:     "0.55rem",
              letterSpacing:"0.1em",
              textTransform:"uppercase",
              color:        "rgba(180,140,80,0.4)",
              background:   "transparent",
              border:       "none",
              cursor:       "none",
              fontFamily:   "serif",
              fontStyle:    "italic",
            }}
          >
            leave a mark
          </button>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <input
              autoFocus
              maxLength={60}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") submit(); if (e.key === "Escape") setInput(false); }}
              placeholder="your thought here..."
              style={{
                background:  "transparent",
                border:      "none",
                borderBottom:"1px solid rgba(180,140,80,0.25)",
                color:       "rgba(200,160,90,0.7)",
                fontSize:    "0.62rem",
                fontFamily:  "serif",
                fontStyle:   "italic",
                outline:     "none",
                width:       "100%",
                padding:     "2px 0",
              }}
            />
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button onClick={() => setInput(false)} style={{ fontSize: "0.55rem", color: "rgba(180,140,80,0.3)", background: "transparent", border: "none", cursor: "none" }}>cancel</button>
              <button onClick={submit}                style={{ fontSize: "0.55rem", color: "rgba(180,140,80,0.6)", background: "transparent", border: "none", cursor: "none" }}>inscribe</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Ghost Echo Sound ─────────────────────────────────────────────────────────

export function useGhostPianoEcho() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playGhostNote = useCallback((frequency: number, volume: number = 0.04) => {
    if (typeof window === "undefined") return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx  = audioCtxRef.current;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      const rev  = ctx.createConvolver();

      osc.type      = "sine";
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 4);
    } catch {}
  }, []);

  return { playGhostNote };
}

// ─── Master Phase 9 Component ──────────────────────────────────────────────────

export function PhantomPresence() {
  const currentScene   = useExperienceStore(s => s.currentScene);
  const visitCount     = useExperienceStore(s => s.visitCount);
  const [booted, setBooted] = useState(false);

  const showGhosts = visitCount >= 2;
  const showPiano  = currentScene === "coda" || currentScene === "dissolution";
  const showWall   = currentScene === "memory" || currentScene === "dissolution";

  useEffect(() => {
    phantomRecorder.boot();
    setBooted(true);
    return () => phantomRecorder.destroy();
  }, []);

  if (!booted) return null;

  return (
    <>
      {/* Phantom cursors from prior visits */}
      {showGhosts && <PhantomCursors />}

      {/* Ghost piano keys playing themselves */}
      <GhostPianoKeys visible={showPiano && showGhosts} />

      {/* Footprint trail in the letter zone */}
      {showGhosts && (
        <div style={{
          position:      "absolute",
          top:           0,
          left:          0,
          width:         "100%",
          height:        "100%",
          pointerEvents: "none",
          zIndex:        7,
        }}>
          <FootprintTrail />
        </div>
      )}

      {/* Memory wall — always visible from visit 1 */}
      <MemoryWall visible={showWall} />
    </>
  );
}
