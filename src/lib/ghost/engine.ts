/**
 * Phase 9 — Ghost Presence Engine
 *
 * Architecture:
 *  - Visitor data is stored in localStorage as anonymous "phantoms"
 *  - Each session generates a UUID and records scroll positions + cursor paths
 *  - On next visit, previous session's data replays as ghost overlays
 *  - Shared "memory wall" uses BroadcastChannel for same-origin tab sync
 *    (falls back gracefully if unavailable)
 *
 * Data schema is intentionally minimal for performance and privacy:
 *  - No PII stored
 *  - Session ID is random UUID regenerated per visit
 *  - Only stores scroll percentage + cursor path (downsampled to 20 points)
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PhantomCursorPoint {
  x:  number; // 0–1 normalized
  y:  number; // 0–1 normalized
  t:  number; // ms since session start
}

export interface PhantomSession {
  id:          string;
  visitNumber: number;
  timestamp:   number;
  scrollPath:  number[];                // scroll progress sampled every 2s
  cursorPath:  PhantomCursorPoint[];    // downsampled to 20 pts
  lingeredAt:  number[];                // scroll positions where user paused
  annotation:  string | null;           // anonymous emotional annotation
}

export interface MemoryWallEntry {
  id:        string;
  text:      string;
  x:         number;   // % viewport
  y:         number;   // % viewport
  opacity:   number;   // decays over sessions
  age:       number;   // sessions since written
}

// ─── Storage Keys ─────────────────────────────────────────────────────────────

const PHANTOM_KEY   = "fur-elise-phantoms";
const WALL_KEY      = "fur-elise-memory-wall";
const SESSION_ID    = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
const SESSION_START = Date.now();

// ─── Phantom Recorder ─────────────────────────────────────────────────────────

class PhantomRecorder {
  private cursorSamples:   PhantomCursorPoint[] = [];
  private scrollSamples:   number[] = [];
  private lingeredAt:      number[] = [];
  private lastScrollTime:  number = 0;
  private lastScrollY:     number = 0;
  private sampleInterval:  ReturnType<typeof setInterval> | null = null;
  private active = false;

  boot() {
    if (this.active || typeof window === "undefined") return;
    this.active = true;

    // Cursor sampling — keep every ~20th point for ghost replay
    let sampleCount = 0;
    window.addEventListener("mousemove", (e) => {
      sampleCount++;
      if (sampleCount % 20 !== 0) return;
      this.cursorSamples.push({
        x: e.clientX / window.innerWidth,
        y: e.clientY / window.innerHeight,
        t: Date.now() - SESSION_START,
      });
      if (this.cursorSamples.length > 20) {
        this.cursorSamples.splice(0, this.cursorSamples.length - 20);
      }
    }, { passive: true });

    // Scroll sampling every 2s
    this.sampleInterval = setInterval(() => {
      const progress = window.scrollY / (document.body.scrollHeight - window.innerHeight);
      this.scrollSamples.push(Math.round(progress * 100) / 100);

      // Detect lingering (slow scroll or pause)
      const dy = Math.abs(progress - this.lastScrollY);
      if (dy < 0.01 && this.scrollSamples.length > 1) {
        this.lingeredAt.push(progress);
      }
      this.lastScrollY = progress;
    }, 2000);

    // Save on page exit
    window.addEventListener("beforeunload", () => this.save(), { passive: true });
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.save();
    });
  }

  private save() {
    if (!this.active || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(PHANTOM_KEY);
      const phantoms: PhantomSession[] = raw ? JSON.parse(raw) : [];

      const session: PhantomSession = {
        id:          SESSION_ID,
        visitNumber: phantoms.length + 1,
        timestamp:   SESSION_START,
        scrollPath:  this.scrollSamples.slice(-30),
        cursorPath:  this.cursorSamples.slice(-20),
        lingeredAt:  Array.from(new Set(this.lingeredAt.slice(-10))),
        annotation:  null,
      };

      // Deduplicate by SESSION_ID before pushing (prevents double-save from beforeunload + visibilitychange)
      const deduped = phantoms.filter(p => p.id !== SESSION_ID);
      deduped.push(session);
      // Keep only last 5 phantom sessions
      if (deduped.length > 5) deduped.splice(0, deduped.length - 5);
      const phantomsToSave = deduped;

      localStorage.setItem(PHANTOM_KEY, JSON.stringify(phantomsToSave));
    } catch {
      // localStorage unavailable
    }
  }

  destroy() {
    if (this.sampleInterval) clearInterval(this.sampleInterval);
    this.active = false;
  }
}

export const phantomRecorder = new PhantomRecorder();

// ─── Phantom Reader ────────────────────────────────────────────────────────────

export function loadPhantomSessions(): PhantomSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PHANTOM_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as PhantomSession[];
    // Deduplicate by id (defensive: in case old saves had duplicates)
    const seen = new Set<string>();
    const deduped = all.filter(p => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
    // Exclude current session
    return deduped.filter(p => p.id !== SESSION_ID);
  } catch {
    return [];
  }
}

// ─── Memory Wall ──────────────────────────────────────────────────────────────

export function loadMemoryWall(): MemoryWallEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WALL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addMemoryWallEntry(text: string): MemoryWallEntry {
  const entry: MemoryWallEntry = {
    id:      crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    text:    text.slice(0, 60), // max 60 chars
    x:       10 + Math.random() * 80,
    y:       10 + Math.random() * 80,
    opacity: 0.6,
    age:     0,
  };
  try {
    const wall = loadMemoryWall();
    // Age existing entries
    wall.forEach(e => {
      e.age     += 1;
      e.opacity  = Math.max(0.08, 0.6 - e.age * 0.1);
    });
    // Keep only entries with opacity > 0.05
    const pruned = wall.filter(e => e.opacity > 0.05);
    pruned.push(entry);
    localStorage.setItem(WALL_KEY, JSON.stringify(pruned.slice(-20)));
  } catch {}
  return entry;
}
