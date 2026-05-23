# Für Elise: The Cathedral of Regret

> A hyper-cinematic Victorian web experience where music, memory, atmosphere, and interaction collapse into a single immersive browser narrative.
>
> A browser becomes a cathedral.
> A scroll becomes a descent.

---

# Preview

![Opening Scene](./assets/screenshots/Screenshot%20(195).png)

![Letter Scene](./assets/screenshots/Screenshot%20(196).png)

![Final Letter Section](./assets/screenshots/Screenshot%20(197).png)

---

# Table of Contents

* [Overview](#overview)
* [Core Philosophy](#core-philosophy)
* [Key Features](#key-features)
* [Tech Stack](#tech-stack)
* [System Architecture](#system-architecture)
* [Project Structure](#project-structure)
* [Rendering Pipeline](#rendering-pipeline)
* [Narrative Engine](#narrative-engine)
* [Audio System](#audio-system)
* [Visual Effects Pipeline](#visual-effects-pipeline)
* [Cinematic Scroll Engine](#cinematic-scroll-engine)
* [Emotional State System](#emotional-state-system)
* [Memory & Persistence](#memory--persistence)
* [Performance Optimization](#performance-optimization)
* [Accessibility](#accessibility)
* [Installation](#installation)
* [Development Workflow](#development-workflow)
* [Environment & Deployment](#environment--deployment)
* [Roadmap](#roadmap)
* [Design System](#design-system)
* [Inspirations](#inspirations)
* [License](#license)

---

# Overview

**Für Elise: The Cathedral of Regret** is an experimental cinematic web experience built with:

* Next.js 15
* React 18
* Three.js
* React Three Fiber
* GSAP
* Lenis
* Tone.js
* Framer Motion
* Zustand

The project transforms a traditional webpage into an emotionally reactive digital theater.

Instead of functioning like a conventional site, the experience behaves like:

* an interactive opera,
* a decaying Victorian memory palace,
* a musical hallucination,
* and a narrative-driven cinematic installation.

The user does not simply navigate pages.
The user *descends through emotional states*.

---

# Core Philosophy

The project is built around several central ideas:

## 1. Scroll as Cinema

Scrolling is treated as camera choreography rather than navigation.
Every motion changes:

* framing,
* emotional intensity,
* typography,
* lighting,
* soundtrack layering,
* and environmental decay.

## 2. Typography as Emotion

Text is not static.
Typography breathes, shakes, fades, bleeds, distorts, and dissolves based on emotional context.

## 3. The Browser as Physical Space

The experience attempts to make the browser feel architectural.
The cathedral environment behaves like a navigable emotional structure.

## 4. Memory as a System

The application remembers:

* reading speed,
* hesitation,
* interaction timing,
* atmospheric progression,
* and emotional transitions.

The world decays over time.
The user leaves traces behind.

---

# Key Features

## Cinematic Experience Engine

* Multi-scene theatrical structure
* Scroll-driven cinematic camera system
* Dynamic scene transitions
* Ambient environmental storytelling
* Real-time atmospheric effects

## Victorian Cathedral Environment

* Three.js cathedral rendering
* Candle-lit atmospheric lighting
* HDR-style cinematic composition
* Layered depth and fog systems
* Architectural parallax movement

## Emotional Typography System

* Handwriting reveal animations
* Ink bleed shaders
* Typography deformation engine
* Emotional state responsive text rendering
* Dynamic parchment effects

## Adaptive Audio Engine

* Tone.js procedural soundtrack system
* Layered musical progression
* Environmental ambience
* Dynamic emotional scoring
* Context-aware audio transitions

## Memory Archive System

* Persistent narrative memory
* Margin note archival system
* Ghost interaction traces
* Emotional state persistence
* User decay tracking

## Advanced Visual FX

* Real-time ink diffusion
* Burnt paper overlays
* Cinematic flashes
* Particle-driven ambience
* GPU-enhanced post-processing

## Accessibility Layer

* Reduced motion compatibility
* GPU fallback rendering
* Progressive enhancement strategy
* Adaptive interaction layers
* Graceful degradation for low-end devices

---

# Tech Stack

| Category         | Technology        |
| ---------------- | ----------------- |
| Framework        | Next.js 15        |
| Frontend         | React 18          |
| Language         | TypeScript        |
| Styling          | TailwindCSS       |
| 3D Rendering     | Three.js          |
| React 3D         | React Three Fiber |
| 3D Utilities     | @react-three/drei |
| Animation        | GSAP              |
| Motion UI        | Framer Motion     |
| Smooth Scrolling | Lenis             |
| Audio            | Tone.js           |
| State Management | Zustand           |
| Optimization     | Critters          |

---

# System Architecture

```txt
User Input
    ↓
Lenis Smooth Scroll Engine
    ↓
Cinematic Camera Controller
    ↓
Emotional State Engine
    ↓
Narrative + Typography Systems
    ↓
Visual FX + Audio Systems
    ↓
Scene Orchestrator
    ↓
Three.js Cathedral Environment
```

The architecture is intentionally modular.
Each subsystem operates independently while sharing global emotional state through Zustand.

---

# Project Structure

```txt
src/
├── app/
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── ai/
│   │   └── NarrativeSystem.tsx
│   │
│   ├── audio/
│   │   └── AudioControls.tsx
│   │
│   ├── cinematic/
│   │   ├── CinematicCamera.tsx
│   │   └── SceneFlash.tsx
│   │
│   ├── effects/
│   │   ├── BurntPaperOverlay.tsx
│   │   ├── CandleLight.tsx
│   │   ├── HandwritingReveal.tsx
│   │   └── InkBleedFilter.tsx
│   │
│   ├── environment/
│   │   ├── CathedralEnvironment.tsx
│   │   ├── CathedralScene.tsx
│   │   ├── CathedralSceneInner.tsx
│   │   └── DOMCandles.tsx
│   │
│   ├── fx/
│   │   ├── AdvancedFX.tsx
│   │   └── InkDiffusion.tsx
│   │
│   ├── ghost/
│   │   └── PhantomPresence.tsx
│   │
│   ├── layout/
│   │   └── ExperienceProvider.tsx
│   │
│   ├── memory/
│   │   └── MarginNotes.tsx
│   │
│   ├── phase10/
│   │   ├── AccessibilityLayer.tsx
│   │   ├── CustomCursor.tsx
│   │   ├── GPUFallback.tsx
│   │   ├── HDRRendering.tsx
│   │   └── index.tsx
│   │
│   ├── scenes/
│   │   ├── OvertureScene.tsx
│   │   ├── LetterScene.tsx
│   │   └── CodaScene.tsx
│   │
│   └── ui/
│       ├── OpeningCurtain.tsx
│       └── SceneProgress.tsx
│
├── hooks/
│   ├── useAudioEngine.ts
│   ├── useEmotionalVector.ts
│   ├── useIsClient.ts
│   └── useMemoryArchive.ts
│
├── lib/
│   ├── store.ts
│   │
│   ├── animation/
│   │   └── controller.ts
│   │
│   ├── audio/
│   │   └── engine.ts
│   │
│   ├── cinematic/
│   │   └── engine.ts
│   │
│   ├── emotional/
│   │   └── engine.ts
│   │
│   ├── ghost/
│   │   └── engine.ts
│   │
│   ├── memory/
│   │   └── archive.ts
│   │
│   ├── physics/
│   │   └── candlePhysics.ts
│   │
│   ├── scenes/
│   │   └── manager.ts
│   │
│   └── shaders/
│
├── styles/
│   └── globals.css
│
└── types/
    ├── index.ts
    └── shaders.d.ts
```

---

# Rendering Pipeline

## Core Rendering Stack

The rendering pipeline combines:

* React UI rendering
* Three.js real-time 3D rendering
* GSAP cinematic animation
* Shader-driven post-processing
* DOM-based atmospheric overlays

## Rendering Layers

### Layer 1 — Structural UI

Handles:

* layout,
* typography,
* overlays,
* interaction zones,
* navigation.

### Layer 2 — 3D Cathedral Scene

Handles:

* environmental geometry,
* volumetric depth,
* lighting,
* atmosphere,
* cinematic composition.

### Layer 3 — Post-Processing FX

Handles:

* ink diffusion,
* glow,
* blur,
* flashes,
* decay overlays,
* vignette.

### Layer 4 — Narrative Layer

Handles:

* adaptive prose,
* handwriting animation,
* emotional transitions,
* memory injection.

---

# Narrative Engine

## AI Narrative System

The narrative system is designed to generate emotionally adaptive prose.

It reacts to:

* user pacing,
* scroll velocity,
* reading hesitation,
* revisits,
* emotional state,
* scene progression.

## Narrative Goals

The system aims to create prose that feels:

* haunted,
* poetic,
* fragmented,
* reflective,
* musically synchronized.

## Scene Structure

### Overture Scene

Introduces:

* darkness,
* anticipation,
* spatial mystery,
* emotional uncertainty.

### Letter Scene

Primary emotional centerpiece.
Features:

* animated handwriting,
* parchment rendering,
* ink bleed,
* emotional typography.

### Coda Scene

Represents:

* silence,
* decay,
* memory dissolution,
* emotional aftermath.

---

# Audio System

## Tone.js Adaptive Soundtrack

The audio engine dynamically reacts to interaction and emotional intensity.

### Audio Layers

* Ambient cathedral reverb
* Piano motifs
* Atmospheric drones
* Whisper textures
* Harmonic transitions
* Dynamic emotional crescendos

## Audio Behaviors

The engine responds to:

* scroll speed,
* interaction pacing,
* inactivity,
* emotional transitions,
* scene progression.

## Goals

The soundtrack is intended to feel:

* alive,
* reactive,
* orchestral,
* haunted,
* cinematic.

---

# Visual Effects Pipeline

## Real-Time Effects

### Ink Diffusion

Simulates bleeding Victorian ink spreading across parchment surfaces.

### Burnt Paper Overlay

Creates aged parchment degradation and destruction effects.

### Candle Lighting

Implements dynamic warm atmospheric lighting with subtle flicker physics.

### Cinematic Flashes

Used during emotional transitions and scene changes.

### HDR Rendering Layer

Provides cinematic brightness balancing and atmospheric depth.

---

# Cinematic Scroll Engine

## Lenis + GSAP Integration

The project uses Lenis for smooth scrolling and GSAP for synchronized cinematic control.

## Scroll-Driven Systems

Scrolling influences:

* camera positioning,
* typography deformation,
* audio intensity,
* lighting,
* emotional progression,
* shader activation,
* environmental motion.

## Philosophy

The page behaves more like:

* a film timeline,
* a stage play,
* or an orchestral composition

than a traditional website.

---

# Emotional State System

## Emotional Vector Engine

The emotional engine continuously calculates an emotional vector based on user behavior.

### Inputs

* Scroll velocity
* Cursor movement
* Reading duration
* Interaction pauses
* Scene dwell time
* Revisits

### Outputs

* Typography deformation
* Audio modulation
* Environmental decay
* Narrative tone
* Visual distortion

## Emotional States

Potential emotional dimensions include:

* grief,
* nostalgia,
* tension,
* melancholy,
* silence,
* decay.

---

# Memory & Persistence

## Memory Archive

The application preserves fragments of user interaction.

### Stored Behaviors

* Scene progression
* Interaction timing
* Emotional patterns
* Margin notes
* Narrative traces

## Phantom Presence System

Designed to create the illusion of:

* previous visitors,
* lingering memories,
* ghostly interaction echoes.

---

# Performance Optimization

## Optimization Strategies

### GPU Fallback System

Automatically reduces rendering complexity for lower-end devices.

### Progressive Enhancement

Advanced effects are layered incrementally depending on device capability.

### Optimized Rendering

* selective post-processing,
* lazy effect initialization,
* conditional shader activation,
* reduced motion support.

### CSS Optimization

Critters is used for CSS optimization and critical style extraction.

---

# Accessibility

## Accessibility Features

* Reduced motion support
* Graceful visual degradation
* Adaptive rendering quality
* Keyboard-safe interaction layers
* Progressive fallback systems

## Design Philosophy

Accessibility is treated as:

not reducing immersion,

but adapting immersion.

---

# Installation

## Requirements

* Node.js 18+
* npm 9+

## Clone Repository

```bash
git clone <repository-url>
cd fur-elise-cathedral
```

## Install Dependencies

```bash
npm install
```

## Start Development Server

```bash
npm run dev
```

Open:

```txt
http://localhost:3000
```

---

# Development Workflow

## Available Scripts

### Development

```bash
npm run dev
```

Starts the Next.js development server.

### Production Build

```bash
npm run build
```

Creates an optimized production build.

### Production Start

```bash
npm run start
```

Runs the production server.

### Linting

```bash
npm run lint
```

Runs ESLint validation.

---

# Environment & Deployment

## Recommended Platforms

* Vercel
* Netlify
* Cloudflare Pages

## Production Considerations

### Recommended

* GPU acceleration enabled
* Hardware accelerated rendering
* HTTPS audio permissions
* CDN asset delivery

### Important

Real-time rendering and audio systems perform best on modern browsers.

Recommended browsers:

* Chrome
* Edge
* Firefox
* Safari (modern versions)

---

# Roadmap

| Phase | Status | Description                  |
| ----- | ------ | ---------------------------- |
| 1     | ✅ DONE | Foundation architecture      |
| 2     | ✅ DONE | Emotional typography system  |
| 3     | ✅ DONE | Cathedral environment        |
| 4     | ✅ DONE | Adaptive music engine        |
| 5     | ✅ DONE | Memory archive system        |
| 6     | ✅ DONE | Cinematic scroll engine      |
| 7     | ✅ DONE | Advanced visual FX           |
| 8     | ✅ DONE | AI narrative engine          |
| 9     | ✅ DONE | Multiplayer ghost mode       |
| 10    | ✅ DONE | Final polish & accessibility |

## Potential Future Expansion

* Multiplayer emotional synchronization
* Real-time collaborative haunting
* Full procedural narrative generation
* Volumetric fog simulation
* Spatial audio cathedral acoustics
* VR adaptation
* WebGPU rendering pipeline

---

# Design System

## Color Tokens

| Token              | Value                   | Usage                |
| ------------------ | ----------------------- | -------------------- |
| `--parchment-base` | `#f2d9b0`               | Main parchment color |
| `--ink-fresh`      | `#1a1209`               | Primary text ink     |
| `--gold-muted`     | `#c9a84c`               | Decorative accents   |
| `--candle-warm`    | `rgba(255,180,60,0.12)` | Atmospheric glow     |
| `--shadow-depth`   | `rgba(0,0,0,0.6)`       | Cinematic shadowing  |

## Typography

### Display Font

**IM Fell English**

Used for:

* headings,
* chapter titles,
* ornamental text.

### Body Font

**Cormorant Garamond**

Used for:

* prose,
* letters,
* narrative content.

### Monospace Font

**Courier Prime**

Used for:

* marginalia,
* annotations,
* archive notes.

## Motion Curves

| Name       | Curve                             | Purpose           |
| ---------- | --------------------------------- | ----------------- |
| theatrical | cubic-bezier(0.22, 1, 0.36, 1)    | Dramatic reveals  |
| slow-burn  | cubic-bezier(0.4, 0, 0.2, 1)      | Atmospheric fades |
| ink-spread | cubic-bezier(0.12, 0, 0.39, 0.44) | Ink animations    |

---

# Inspirations

The project draws inspiration from:

* Victorian gothic architecture
* Silent cinema
* Opera staging
* Expressionist lighting
* Haunted manuscript aesthetics
* Psychological horror interfaces
* Experimental web art
* Interactive installations
* Classical piano compositions
* Fragmented memory narratives

---

# License

This project is intended as:

* an experimental art piece,
* a cinematic web engineering study,
* and a narrative interaction prototype.


```txt
Custom License
```

---

# Final Notes

This project is not designed to behave like a traditional website.

It is designed to feel:

* atmospheric,
* emotionally reactive,
* theatrical,
* architectural,
* and alive.

The goal is not merely interaction.

The goal is emotional immersion.
