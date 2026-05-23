"use client";

/**
 * Phase 8 — AI + Narrative Systems
 *
 * Features:
 *  - EmotionallyAdaptiveText: rewrites letter passages in Shakespearean/
 *    Victorian prose based on user's reading pace, visit history, and
 *    emotional state. Calls Anthropic API directly from the browser.
 *
 *  - WhisperedNarration: generates contextual AI narration for each
 *    paragraph, rendered as ghostly floating text fragments.
 *
 *  - AIVoiceSynthesis: uses Web Speech API (SpeechSynthesis) with
 *    dramatic pitch/rate to simulate Victorian narration.
 *
 *  - AlternatePassageGenerator: produces AI-authored alternate endings
 *    or interjections that appear after N visits.
 *
 * The AI prompt is carefully crafted to produce emotionally calibrated,
 * period-appropriate prose that never breaks the Victorian atmosphere.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import { useExperienceStore }  from "@/lib/store";

// ─── Anthropic API call ───────────────────────────────────────────────────────

async function callClaude(
  prompt:     string,
  systemMsg:  string,
  maxTokens:  number = 300,
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model:      "claude-sonnet-4-20250514",
      max_tokens: maxTokens,
      system:     systemMsg,
      messages:   [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  return data.content
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("");
}

// ─── Shared system prompt ─────────────────────────────────────────────────────

const BEETHOVEN_SYSTEM = `You are Ludwig van Beethoven's voice — or rather, an imaginative reconstruction of it — writing to Elise Barensfeld in the late 1820s.

Your prose must:
- Sound authentically Victorian/Romantic-era: formal but emotionally raw
- Use period-appropriate vocabulary and sentence structures
- Never use modern phrasing or idioms
- Maintain Beethoven's specific voice: passionate, self-critical, prone to long subordinate clauses, musical metaphors
- Be emotionally precise — never vague or flowery for its own sake
- Stay within 2-4 sentences unless specifically asked for more

Do not explain, preamble, or break character. Respond only with the requested prose.`;

// ─── Emotionally Adaptive Text ────────────────────────────────────────────────

export interface AdaptiveTextProps {
  /** The original passage text */
  originalText:  string;
  /** Unique identifier for this passage */
  passageId:     string;
  /** Emotional register to target */
  register?:     "grief" | "longing" | "apology" | "resignation" | "tenderness";
  className?:    string;
  style?:        React.CSSProperties;
}

export function EmotionallyAdaptiveText({
  originalText,
  passageId,
  register    = "longing",
  className,
  style,
}: AdaptiveTextProps) {
  const [displayText, setDisplayText] = useState(originalText);
  const [isRewriting, setIsRewriting] = useState(false);
  const [hasRewritten, setHasRewritten] = useState(false);
  const rewrittenRef = useRef<string | null>(null);

  const { intensity, readingDepth, hesitation } = useEmotionalVector();
  const { visitCount, decayLevel }              = useExperienceStore();

  // Trigger rewrite when user has been reading slowly (high hesitation)
  // and is on a return visit
  const shouldRewrite =
    !hasRewritten &&
    visitCount >= 2 &&
    hesitation > 0.6 &&
    readingDepth > 0.3;

  const doRewrite = useCallback(async () => {
    if (isRewriting || hasRewritten || rewrittenRef.current) return;
    setIsRewriting(true);

    const emotionalContext = [
      visitCount >= 5     ? "This is a haunted, much-revisited letter; let that weight show."  : "",
      decayLevel > 0.5    ? "The ink has bled. The page has aged. The words carry that decay."  : "",
      intensity > 0.7     ? "Write at maximum emotional intensity — this is a breaking point."  : "",
      register === "grief"  ? "The dominant emotion is grief. Not self-pity, but grief."         : "",
      register === "apology"? "This is an apology that knows it may not be enough."              : "",
    ].filter(Boolean).join(" ");

    const prompt = `Rewrite this passage in Beethoven's voice, calibrated to the emotional state below.
Original: "${originalText}"
Emotional context: ${emotionalContext || "Standard reading — moderate longing and regret."}
Target register: ${register}
Rewrite (same meaning, different emotional calibration, 1–3 sentences):`;

    try {
      const rewritten = await callClaude(prompt, BEETHOVEN_SYSTEM, 200);
      rewrittenRef.current = rewritten.trim();
      setHasRewritten(true);

      // Fade out old text, fade in new
      setIsRewriting(false);
      setTimeout(() => setDisplayText(rewritten.trim()), 100);
    } catch {
      setIsRewriting(false);
    }
  }, [originalText, register, visitCount, decayLevel, intensity, isRewriting, hasRewritten]);

  useEffect(() => {
    if (shouldRewrite) doRewrite();
  }, [shouldRewrite, doRewrite]);

  return (
    <span
      className={className}
      style={{
        transition: "opacity 1.5s ease",
        opacity:    isRewriting ? 0.4 : 1,
        fontStyle:  hasRewritten ? "italic" : undefined,
        ...style,
      }}
      title={hasRewritten ? `Original: "${originalText}"` : undefined}
    >
      {displayText}
      {hasRewritten && (
        <span
          style={{
            display:    "inline-block",
            marginLeft: "0.4em",
            fontSize:   "0.55em",
            opacity:    0.35,
            verticalAlign: "super",
            fontStyle:  "normal",
            letterSpacing: "0.05em",
          }}
          title="This passage has been emotionally rewritten"
        >
          ✦
        </span>
      )}
    </span>
  );
}

// ─── Whispered Narration ──────────────────────────────────────────────────────

interface WhisperLine {
  id:    string;
  text:  string;
  x:     number; // % from left
  y:     number; // % from top
  angle: number; // degrees
}

export function WhisperedNarration({
  trigger,
  context,
}: {
  trigger:  boolean; // mounts when true
  context:  string;  // e.g. "the salutation of the letter"
}) {
  const [lines, setLines] = useState<WhisperLine[]>([]);
  const [loading, setLoading] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!trigger || fetchedRef.current || loading) return;
    fetchedRef.current = true;
    setLoading(true);

    const prompt = `Generate 3 very short whispered thoughts (4–8 words each) that might float in the margins near ${context} of Beethoven's apology letter to Elise. These should feel like half-formed thoughts — fragments of the unsaid.

Respond only with a JSON array of strings, no preamble:
["thought one", "thought two", "thought three"]`;

    callClaude(prompt, BEETHOVEN_SYSTEM, 100)
      .then(raw => {
        const cleaned = raw.replace(/```json|```/g, "").trim();
        const parsed: string[] = JSON.parse(cleaned);
        setLines(parsed.map((text, i) => ({
          id:    `w${i}`,
          text,
          x:     5 + Math.random() * 20,
          y:     20 + i * 28 + Math.random() * 8,
          angle: (Math.random() - 0.5) * 6,
        })));
      })
      .catch(() => {
        // Fallback whispers if API unavailable
        setLines([
          { id: "w0", text: "she will not read this",    x: 6,  y: 22, angle: -2 },
          { id: "w1", text: "the third bar — remember",  x: 8,  y: 50, angle:  3 },
          { id: "w2", text: "too late. too late now.",   x: 5,  y: 76, angle: -1 },
        ]);
      })
      .finally(() => setLoading(false));
  }, [trigger, context, loading]);

  if (!trigger || lines.length === 0) return null;

  return (
    <div
      aria-hidden
      style={{
        position:      "absolute",
        inset:         0,
        pointerEvents: "none",
        zIndex:        9,
        overflow:      "hidden",
      }}
    >
      {lines.map((line, i) => (
        <div
          key={line.id}
          style={{
            position:    "absolute",
            left:        `${line.x}%`,
            top:         `${line.y}%`,
            transform:   `rotate(${line.angle}deg)`,
            fontSize:    "0.62rem",
            fontFamily:  "var(--font-body, serif)",
            fontStyle:   "italic",
            color:       "rgba(80,50,20,0.35)",
            letterSpacing: "0.08em",
            whiteSpace:  "nowrap",
            animation:   `whisperFade 3s ease-out ${i * 0.8 + 1}s both`,
          }}
        >
          {line.text}
        </div>
      ))}
      <style>{`
        @keyframes whisperFade {
          from { opacity: 0; transform: translateX(-6px) rotate(var(--r, 0deg)); }
          30%  { opacity: 1; }
          to   { opacity: 0.4; transform: translateX(0)   rotate(var(--r, 0deg)); }
        }
      `}</style>
    </div>
  );
}

// ─── AI Voice Narration (Web Speech API) ──────────────────────────────────────

export function useVictorianVoice() {
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    return () => synthRef.current?.cancel();
  }, []);

  const speak = useCallback((text: string, intensity: number = 0.5) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const utt      = new SpeechSynthesisUtterance(text);
    const voices   = synthRef.current.getVoices();
    // Prefer a deep UK English voice for authenticity
    const preferred = voices.find(v =>
      v.lang.startsWith("en-GB") && v.name.toLowerCase().includes("male")
    ) ?? voices.find(v => v.lang.startsWith("en")) ?? voices[0];

    if (preferred) utt.voice = preferred;
    utt.rate   = 0.72 - intensity * 0.12; // slower when emotionally intense
    utt.pitch  = 0.8  - intensity * 0.15;
    utt.volume = 0.6;

    synthRef.current.speak(utt);
  }, []);

  const stop = useCallback(() => synthRef.current?.cancel(), []);

  return { speak, stop };
}

// ─── Alternate Passage Generator ──────────────────────────────────────────────

/**
 * After 3+ visits, a hidden "alternate ending" paragraph is unlocked.
 * The AI generates a darker, more desperate version of the postscript.
 */
export function AlternatePostscript() {
  const visitCount = useExperienceStore(s => s.visitCount);
  const [text, setText] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (visitCount < 3 || fetchedRef.current) return;
    fetchedRef.current = true;

    const prompt = `Write an alternate version of the postscript to Beethoven's letter to Elise — the version he almost sent but couldn't. It should be darker, more desperate, and reveal something he couldn't say in the official letter. 2-3 sentences. Victorian prose only.`;

    callClaude(prompt, BEETHOVEN_SYSTEM, 150)
      .then(raw => {
        setText(raw.trim());
        // Delay visibility — feels discovered, not immediate
        setTimeout(() => setVisible(true), 8000);
      })
      .catch(() => {
        setText("P.P.S. — I hear the theme each evening now. It does not comfort me. It accuses.");
        setTimeout(() => setVisible(true), 8000);
      });
  }, [visitCount]);

  if (!text || visitCount < 3) return null;

  return (
    <div
      style={{
        marginTop:  "2.5rem",
        opacity:    visible ? 1 : 0,
        transform:  visible ? "none" : "translateY(8px)",
        transition: "opacity 3s ease, transform 3s ease",
        paddingLeft: "1.5rem",
        borderLeft: "1px solid rgba(120,80,40,0.2)",
      }}
    >
      <p
        style={{
          fontFamily:    "var(--font-body, serif)",
          fontStyle:     "italic",
          fontSize:      "0.82rem",
          color:         "rgba(100,60,20,0.6)",
          lineHeight:    1.8,
          letterSpacing: "0.02em",
        }}
      >
        {text}
      </p>
      <div
        style={{
          marginTop:  "0.4rem",
          fontSize:   "0.58rem",
          opacity:    0.3,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          fontFamily: "var(--font-body, serif)",
        }}
      >
        recovered fragment — visit {visitCount}
      </div>
    </div>
  );
}

// ─── Emotionally Adaptive Scene Narrator ──────────────────────────────────────

/**
 * Generates a short narrator line that appears at scene entry
 * and changes based on how many times this scene has been visited.
 */
export function SceneNarrator({
  sceneId,
  visitCount,
}: {
  sceneId:    string;
  visitCount: number;
}) {
  const [narration, setNarration] = useState("");
  const [visible,   setVisible]   = useState(false);
  const prevScene = useRef("");

  useEffect(() => {
    if (sceneId === prevScene.current) return;
    prevScene.current = sceneId;
    setVisible(false);

    const prompt = `Generate a single sentence of Gothic/Victorian narrator voice (12-18 words) to introduce the "${sceneId}" section of Beethoven's apology letter. Visit number: ${visitCount}. On later visits, the tone should be more haunted and knowing. Respond only with the narrator sentence.`;

    callClaude(prompt, `You are the omniscient narrator of a Gothic Victorian chamber piece. Your voice is measured, melancholic, never melodramatic. Speak as if reading stage directions for a ghost story.`, 60)
      .then(raw => {
        setNarration(raw.trim().replace(/^"|"$/g, ""));
        setVisible(true);
        setTimeout(() => setVisible(false), 5000);
      })
      .catch(() => {});
  }, [sceneId, visitCount]);

  if (!narration) return null;

  return (
    <div
      aria-live="polite"
      style={{
        position:   "fixed",
        bottom:     "12vh",
        left:       "50%",
        transform:  "translateX(-50%)",
        textAlign:  "center",
        zIndex:     50,
        pointerEvents: "none",
        opacity:    visible ? 1 : 0,
        transition: "opacity 1.5s ease",
        maxWidth:   "42ch",
      }}
    >
      <span
        style={{
          fontSize:      "0.72rem",
          fontFamily:    "var(--font-body, serif)",
          fontStyle:     "italic",
          letterSpacing: "0.12em",
          color:         "rgba(180,150,100,0.55)",
          textTransform: "lowercase",
        }}
      >
        {narration}
      </span>
    </div>
  );
}

// ─── Master Phase 8 Component ──────────────────────────────────────────────────

export function AISystem() {
  const currentScene = useExperienceStore(s => s.currentScene);
  const visitCount   = useExperienceStore(s => s.visitCount);

  return (
    <>
      <SceneNarrator sceneId={currentScene} visitCount={visitCount} />
    </>
  );
}
