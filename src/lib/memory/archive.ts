/**
 * Phase 5 — Memory Archive
 *
 * Manages all persistent decay state:
 *  - Reads/writes visit history from localStorage
 *  - Generates deterministic margin annotations per visit
 *  - Produces procedural memory fragments (ghost text)
 *  - Computes stain spread positions that grow over visits
 *  - Provides time-sensitive content (content changes after days)
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface MarginNote {
  id:        string;
  text:      string;
  side:      "left" | "right";
  top:       number;     // % from top of letter
  rotation:  number;     // degrees
  opacity:   number;     // 0–1, grows with visits
  ink:       string;     // CSS color — fades with age
  hand:      "neat" | "trembling" | "ghost";
}

export interface MemoryFragment {
  id:        string;
  text:      string;
  position:  { x: number; y: number };  // % viewport
  opacity:   number;
  blur:      number;   // px
  scale:     number;
}

export interface InkStain {
  id:     string;
  x:      number;  // %
  y:      number;  // %
  radius: number;  // vw
  alpha:  number;
  color:  string;
}

export interface DecayManifest {
  visitCount:       number;
  daysSinceFirst:   number;
  daysSinceLast:    number;
  decayLevel:       number;   // 0–1
  marginNotes:      MarginNote[];
  memoryFragments:  MemoryFragment[];
  inkStains:        InkStain[];
  wiltedFlowers:    boolean;
  tearStains:       boolean;
  burntEdges:       number;    // 0–1 intensity
  fadedParagraphs:  Set<string>; // paragraph IDs that are extra faded
  postscriptVisible:boolean;
  secretPassage:    string | null;
}

// ─── Deterministic RNG ───────────────────────────────────────────────────────

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

// ─── Margin note pool ────────────────────────────────────────────────────────

const MARGIN_NOTE_POOL = [
  // First visit notes (neat, confident)
  { text: "lire avec soin",        hand: "neat"      as const },
  { text: "cf. letter of Apr. 27", hand: "neat"      as const },
  { text: "NB — the third bar",    hand: "neat"      as const },
  { text: "her handwriting?",      hand: "neat"      as const },

  // Subsequent visit notes (more agitated)
  { text: "he knew",               hand: "trembling" as const },
  { text: "the minor turn — yes",  hand: "trembling" as const },
  { text: "why did she wait",      hand: "trembling" as const },
  { text: "three notes. always three.", hand: "trembling" as const },
  { text: "Beethoven wept here, I think", hand: "trembling" as const },

  // Late visit notes (ghost — barely legible)
  { text: "forgive",               hand: "ghost"     as const },
  { text: "E♭ → E — hear it",      hand: "ghost"     as const },
  { text: "she never replied",     hand: "ghost"     as const },
  { text: "the ink remembers",     hand: "ghost"     as const },
  { text: "you have read this before", hand: "ghost"  as const },
];

// ─── Memory fragment pool ────────────────────────────────────────────────────

const FRAGMENT_POOL = [
  "A figure at a piano. The candle almost out.",
  "Her name written and crossed out. Written again.",
  "The manuscript folded into something smaller than shame.",
  "Rain on a Vienna window. 1827.",
  "Keys pressed in the dark so no one would hear.",
  "A letter sealed. Never sent. Found inside the score.",
  "The sound of the third note repeated. Repeated. Repeated.",
  "She played it back to him. He could not look at her.",
  "There is no forgiveness in music. Only memory.",
];

// ─── Stain generator ─────────────────────────────────────────────────────────

function generateStains(visitCount: number, seed: number): InkStain[] {
  const rng    = seededRng(seed + 99);
  const count  = Math.min(visitCount * 2, 12);
  const stains: InkStain[] = [];

  for (let i = 0; i < count; i++) {
    const type = rng();
    stains.push({
      id:     `stain-${i}`,
      x:      10 + rng() * 80,
      y:      5  + rng() * 90,
      radius: 0.3 + rng() * 2.5 * (visitCount / 10),
      alpha:  0.04 + rng() * 0.12,
      color:  type < 0.7
        ? `rgba(${40 + rng() * 20},${20 + rng() * 15},${5 + rng() * 10}`
        : `rgba(${80 + rng() * 40},${60 + rng() * 30},${20 + rng() * 15}`,
    });
  }

  return stains;
}

// ─── Core builder ────────────────────────────────────────────────────────────

function buildManifest(
  visitCount:     number,
  firstVisitAt:   number,
  lastVisitAt:    number,
): DecayManifest {
  const now           = Date.now();
  const daysSinceFirst = (now - firstVisitAt) / 86_400_000;
  const daysSinceLast  = (now - lastVisitAt)  / 86_400_000;
  const rng           = seededRng(visitCount * 31337 + Math.floor(daysSinceFirst));

  // Decay is driven by visits + time
  const visitFactor = Math.min(visitCount / 8, 1);
  const timeFactor  = Math.min(daysSinceFirst / 60, 1);
  const decayLevel  = Math.min(visitFactor * 0.55 + timeFactor * 0.45, 1);

  // How many margin notes to show (max 6 across all visits)
  const noteCount   = Math.min(visitCount + 1, MARGIN_NOTE_POOL.length, 6);
  const marginNotes: MarginNote[] = Array.from({ length: noteCount }, (_, i) => {
    const pool  = MARGIN_NOTE_POOL[i % MARGIN_NOTE_POOL.length];
    const r     = seededRng(i * 9999 + visitCount);
    const ageFactor = i / Math.max(noteCount - 1, 1);
    return {
      id:       `note-${i}`,
      text:     pool.text,
      side:     r() > 0.5 ? "left" : "right",
      top:      10 + r() * 80,
      rotation: (r() - 0.5) * 14,
      opacity:  Math.min(0.15 + ageFactor * 0.4 + decayLevel * 0.3, 0.9),
      ink:      pool.hand === "ghost"
        ? `rgba(120,100,70,${0.2 + rng() * 0.15})`
        : pool.hand === "trembling"
        ? `rgba(80,50,20,${0.35 + rng() * 0.2})`
        : `rgba(40,25,8,${0.5 + rng() * 0.25})`,
      hand:     pool.hand,
    };
  });

  // Memory fragments — appear after 2+ visits, multiply over time
  const fragmentCount = Math.min(Math.max(0, visitCount - 1), 4);
  const memoryFragments: MemoryFragment[] = Array.from({ length: fragmentCount }, (_, i) => {
    const r = seededRng(i * 7777 + visitCount + 1);
    return {
      id:      `frag-${i}`,
      text:    FRAGMENT_POOL[i % FRAGMENT_POOL.length],
      position:{ x: 5 + r() * 90, y: 10 + r() * 80 },
      opacity: 0.02 + r() * 0.06 * decayLevel,
      blur:    2 + r() * 6,
      scale:   0.85 + r() * 0.3,
    };
  });

  // Ink stains
  const inkStains = generateStains(visitCount, visitCount * 1234);

  // Which paragraphs are extra faded (simulate ink fading over time)
  const fadedParagraphs = new Set<string>();
  if (visitCount >= 3) fadedParagraphs.add("p5");
  if (visitCount >= 5) { fadedParagraphs.add("p3"); fadedParagraphs.add("aside"); }
  if (visitCount >= 8) { fadedParagraphs.add("p1"); fadedParagraphs.add("p6");   }

  // Secret passage appears after 5 visits AND 7+ days
  const secretPassage = (visitCount >= 5 && daysSinceFirst >= 7)
    ? "P.P.S. — I knew you would come back. I always hoped you would."
    : null;

  return {
    visitCount,
    daysSinceFirst,
    daysSinceLast,
    decayLevel,
    marginNotes,
    memoryFragments,
    inkStains,
    wiltedFlowers:   decayLevel > 0.3,
    tearStains:      visitCount >= 2,
    burntEdges:      Math.min(decayLevel * 1.4, 1),
    fadedParagraphs,
    postscriptVisible: visitCount >= 1,
    secretPassage,
  };
}

// ─── Storage helpers ──────────────────────────────────────────────────────────

interface PersistedData {
  visitCount:   number;
  firstVisitAt: number;
  lastVisitAt:  number;
}

const STORAGE_KEY = "fur-elise-memory-v2";

function readStorage(): PersistedData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedData) : null;
  } catch { return null; }
}

function writeStorage(data: PersistedData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* noop */ }
}

// ─── Public API ───────────────────────────────────────────────────────────────

let _manifest: DecayManifest | null = null;

/** Call once on client mount. Returns the decay manifest and persists visit. */
export function initMemoryArchive(): DecayManifest {
  if (_manifest) return _manifest;

  const now      = Date.now();
  const existing = readStorage();

  if (!existing) {
    writeStorage({ visitCount: 1, firstVisitAt: now, lastVisitAt: now });
    _manifest = buildManifest(1, now, now);
  } else {
    const next: PersistedData = {
      visitCount:   existing.visitCount + 1,
      firstVisitAt: existing.firstVisitAt,
      lastVisitAt:  now,
    };
    writeStorage(next);
    _manifest = buildManifest(next.visitCount, next.firstVisitAt, existing.lastVisitAt);
  }

  return _manifest;
}

/** Retrieve the current manifest without incrementing visit count. */
export function getMemoryManifest(): DecayManifest | null {
  return _manifest;
}

/** Reset all decay (dev utility). */
export function resetDecay() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  _manifest = null;
}
