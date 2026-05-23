"use client";

import { forwardRef, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HandwritingReveal }  from "@/components/effects/HandwritingReveal";
import { InkBleedFilter }     from "@/components/effects/InkBleedFilter";
import { BurntPaperOverlay }  from "@/components/effects/BurntPaperOverlay";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import { useExperienceStore } from "@/lib/store";
// Phase 5 — Memory Archive
import { MarginNotes, InkStains, SecretPostscript } from "@/components/memory/MarginNotes";
import { LocalEnvironment }   from "@/components/environment/CathedralEnvironment";

// ─── Letter content ───────────────────────────────────────────────────────────

const LETTER_PARAGRAPHS = [
  { id: "salutation", type: "salutation", text: "Elise —" },
  {
    id:   "p1", type: "body",
    text: "If you are reading this, then I have either found courage at last, or I have died, and someone less cowardly than I has delivered what I could not. Either way, you are owed these words.",
  },
  {
    id:   "p2", type: "body",
    text: "The bagatelle was never meant to be heard. It was written in the hour before dawn on the 27th of April, in the year you told me you would not wait any longer. I sat at the instrument and I played, and I wept, and I did not know whether I wept for you or for myself. I suspect both. I suspect, in the end, they were the same grief wearing different names.",
  },
  {
    id:   "p3", type: "body",
    text: "You asked me once why I could not simply say the thing plainly. You said: Ludwig, you speak to God in your music and you cannot speak to a woman in a room. You were not wrong. I have spent my life translating the untranslatable. It seems I forgot that some things were never meant to be translated at all — only said.",
  },
  {
    id:   "aside", type: "aside",
    text: "(The ink is running. My hands are not what they were. Bear with me.)",
  },
  {
    id:   "p4", type: "body",
    text: "I am sorry. Not for the music — I cannot be sorry for the music — but for every evening I chose the manuscript over your company, for every letter I began and abandoned, for every silence that stretched between us until the distance became its own kind of wall. I built that wall note by note, and I called it devotion, and it was not.",
  },
  {
    id:   "p5", type: "body",
    text: "There is a passage in the second movement — you will know it, the brief turn toward the minor — where the theme arrives and then retreats as if it is not yet ready to be known. That is the closest I have ever come to honesty about what I felt for you. Even in music I was a coward.",
  },
  {
    id:   "p6", type: "body",
    text: "I do not ask your forgiveness. I do not think I have earned the right to ask it. I ask only that you know: the piece was yours. It was always yours. Whatever else I failed to give you, I gave you that. Three notes. Over and over. A man trying to say a name in the only language he knew.",
  },
  { id: "closing",    type: "closing",    text: "With whatever remains of my love —" },
  { id: "signature",  type: "signature",  text: "L." },
  {
    id:   "postscript", type: "postscript",
    text: "P.S. — Burn this if you like. Or do not. I find I have stopped caring which.",
  },
] as const;

type ParaData = (typeof LETTER_PARAGRAPHS)[number];

// ─── Main scene ───────────────────────────────────────────────────────────────

export function LetterScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const paperRef     = useRef<HTMLDivElement>(null);
  const parasRef     = useRef<(HTMLElement | null)[]>([]);
  const decayLevel   = useExperienceStore(s => s.decayLevel);
  const { intensity, hesitation, scrollFrenzy } = useEmotionalVector();

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start:   "top 80%",
        onEnter: () => {
          gsap.fromTo(
            paperRef.current,
            { y: 80, opacity: 0, rotateX: "4deg", filter: "blur(8px)" },
            { y: 0,  opacity: 1, rotateX: "0deg", filter: "blur(0px)",
              duration: 2.4, ease: "power3.out" }
          );
        },
      });

      parasRef.current.forEach((el, i) => {
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start:   "top 87%",
          onEnter: () => {
            gsap.fromTo(el,
              { opacity: 0, y: 22, filter: "blur(4px)", skewY: 0.4 },
              { opacity: 1, y: 0,  filter: "blur(0px)", skewY: 0,
                duration: 1.6, delay: i * 0.04, ease: "power2.out" }
            );
          },
        });
      });

      // Subtle paper rotation — trembling-hands effect
      ScrollTrigger.create({
        trigger: containerRef.current,
        start:   "top top",
        end:     "bottom bottom",
        scrub:   2,
        onUpdate: (self) => {
          if (!paperRef.current) return;
          const rotZ = Math.sin(self.progress * Math.PI * 2) * 0.4;
          gsap.set(paperRef.current, { rotateZ: rotZ });
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const emotionalShadow = `
    0 2px 4px rgba(0,0,0,0.3),
    0 8px 32px rgba(0,0,0,${0.5 + intensity * 0.2}),
    0 32px 80px rgba(0,0,0,${0.6 + hesitation * 0.25}),
    0 0 ${40 + intensity * 80}px rgba(255,180,60,${0.04 + intensity * 0.06}),
    inset 0 0 60px rgba(180,120,20,${0.08 + decayLevel * 0.06})
  `;

  // Baseline 0.18 ensures the wavering/bleed is always softly visible on the letter
  // scrollFrenzy and decayLevel then amplify it further
  const inkBleedIntensity = Math.min(1, 0.18 + scrollFrenzy * 0.55 + decayLevel * 0.35);

  return (
    <section
      ref={containerRef}
      data-scene="letter-opening"
      className="scene-container py-32 px-6"
      style={{
        minHeight:  "220vh",
        background: "transparent",
        position:   "relative",
      }}
    >
      {/* Phase 3: Full local environment (candles, dust, volumetric light) */}
      <LocalEnvironment>
        {/* Letter paper */}
        <div
          ref={paperRef}
          className="letter-paper relative w-full"
          style={{
            opacity: 0,
            perspective: "1200px",
            boxShadow: emotionalShadow,
            transition: "box-shadow 1.5s ease",
            zIndex: 10,
          }}
        >
          <BurntPaperOverlay decayLevel={decayLevel} />

          {/* Phase 5: Ink stains that spread over visits */}
          <InkStains />

          {/* Phase 5: Handwritten margin annotations */}
          <MarginNotes />

          {/* Wax seal */}
          <div className="text-center mb-10" style={{ position: "relative", zIndex: 6 }}>
            <div
              style={{
                display:        "inline-flex",
                alignItems:     "center",
                justifyContent: "center",
                width:          "52px",
                height:         "52px",
                borderRadius:   "50%",
                background:     "radial-gradient(circle, #8b1a1a 0%, #5c0f0f 100%)",
                boxShadow:      "0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)",
                color:          "rgba(242,217,176,0.85)",
                fontFamily:     "var(--font-display), Georgia, serif",
                fontSize:       "1.3rem",
                fontStyle:      "italic",
                filter: decayLevel > 0.3
                  ? `drop-shadow(0 0 ${decayLevel * 4}px rgba(80,0,0,0.6))`
                  : undefined,
              }}
            >
              L
            </div>
          </div>

          <div className="ornamental-divider" style={{ position: "relative", zIndex: 6 }}>
            <span style={{ color: "rgba(139,105,20,0.5)", fontSize: "0.8rem" }}>✦</span>
          </div>

          <div className="mt-8 space-y-6" style={{ position: "relative", zIndex: 6 }}>
            {LETTER_PARAGRAPHS.map((para, i) => (
              <LetterParagraph
                key={para.id}
                para={para}
                ref={el => { parasRef.current[i] = el; }}
                inkBleedIntensity={inkBleedIntensity}
                decayLevel={decayLevel}
              />
            ))}
          </div>

          <SecretPostscript />

          <div className="ornamental-divider mt-12" style={{ position: "relative", zIndex: 6 }}>
            <span style={{ color: "rgba(139,105,20,0.5)", fontSize: "0.8rem" }}>✦</span>
          </div>
        </div>
      </LocalEnvironment>
    </section>
  );
}

// ─── Individual paragraph ─────────────────────────────────────────────────────

interface LetterParagraphProps {
  para: ParaData;
  inkBleedIntensity: number;
  decayLevel: number;
}

const LetterParagraph = forwardRef<HTMLElement, LetterParagraphProps>(
  function LetterParagraph({ para, inkBleedIntensity, decayLevel }, ref) {
    const baseStyle: React.CSSProperties = { fontFamily: "var(--font-body), Georgia, serif", opacity: 0 };
    const inkFade = Math.min(0.35, decayLevel * 0.4);

    if (para.type === "salutation") {
      return (
        <div ref={ref as React.Ref<HTMLDivElement>} style={{ ...baseStyle, marginBottom: "0.5rem" }}>
          <HandwritingReveal text={para.text} fontSize={1.7} color={`rgba(61,37,12,${1 - inkFade})`} />
        </div>
      );
    }

    if (para.type === "aside") {
      return (
        <p
          ref={ref as React.Ref<HTMLParagraphElement>}
          style={{
            ...baseStyle,
            fontStyle:   "italic",
            fontSize:    "0.9rem",
            color:       `rgba(90,60,20,${0.7 - inkFade * 0.5})`,
            paddingLeft: "2rem",
            borderLeft:  `1px solid rgba(139,105,20,${0.2 + inkBleedIntensity * 0.15})`,
            lineHeight:  1.7,
            textAlign:   "left",
          }}
        >
          <InkBleedFilter intensity={inkBleedIntensity * 1.4}>{para.text}</InkBleedFilter>
        </p>
      );
    }

    if (para.type === "closing") {
      return (
        <p
          ref={ref as React.Ref<HTMLParagraphElement>}
          style={{ ...baseStyle, fontStyle: "italic", fontSize: "1.1rem", color: `rgba(61,37,12,${1 - inkFade})`, marginTop: "2rem" }}
        >
          {para.text}
        </p>
      );
    }

    if (para.type === "signature") {
      return (
        <div ref={ref as React.Ref<HTMLDivElement>} style={{ ...baseStyle, marginTop: "0.25rem" }}>
          <HandwritingReveal text={para.text} fontSize={2.8} color={`rgba(42,26,8,${1 - inkFade})`} />
        </div>
      );
    }

    if (para.type === "postscript") {
      return (
        <p
          ref={ref as React.Ref<HTMLParagraphElement>}
          style={{ ...baseStyle, fontStyle: "italic", fontSize: "0.875rem", color: `rgba(90,60,20,${0.65 - inkFade * 0.4})`, marginTop: "1.5rem", lineHeight: 1.8 }}
        >
          {para.text}
        </p>
      );
    }

    return (
      <p
        ref={ref as React.Ref<HTMLParagraphElement>}
        style={{
          ...baseStyle,
          color:      `rgba(42,26,8,${1 - inkFade * 0.7})`,
          fontSize:   "1.05rem",
          lineHeight: 1.95,
          textIndent: "2em",
          textAlign:  "justify",
        }}
      >
        <InkBleedFilter intensity={inkBleedIntensity}>{para.text}</InkBleedFilter>
      </p>
    );
  }
);
