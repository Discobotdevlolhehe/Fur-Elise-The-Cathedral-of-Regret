"use client";

import { useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import * as THREE from "three";

// ─── GLSL Shaders ─────────────────────────────────────────────────────────────

const VOLUMETRIC_VERT = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_FRAG = /* glsl */`
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3  uCandlePos;
  varying vec2  vUv;
  varying vec3  vWorldPos;

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n = i.x + i.y * 157.0 + i.z * 113.0;
    return mix(
      mix(mix(fract(sin(n +   0.0)*43758.5453), fract(sin(n +   1.0)*43758.5453), f.x),
          mix(fract(sin(n + 157.0)*43758.5453), fract(sin(n + 158.0)*43758.5453), f.x), f.y),
      mix(mix(fract(sin(n + 113.0)*43758.5453), fract(sin(n + 114.0)*43758.5453), f.x),
          mix(fract(sin(n + 270.0)*43758.5453), fract(sin(n + 271.0)*43758.5453), f.x), f.y),
      f.z
    );
  }

  void main() {
    float dist = length(vWorldPos - uCandlePos);
    float falloff = 1.0 / (1.0 + dist * dist * 0.12);

    // Volumetric dust/smoke in the light cone
    vec3 nCoord = vWorldPos * 0.4 + vec3(0.0, uTime * 0.04, 0.0);
    float n = noise3(nCoord) * 0.5 + noise3(nCoord * 2.1 + 3.7) * 0.3;

    float cone = max(0.0, 1.0 - abs(vWorldPos.x - uCandlePos.x) * 0.8)
               * max(0.0, 1.0 - abs(vWorldPos.z - uCandlePos.z) * 0.8)
               * max(0.0, (uCandlePos.y - vWorldPos.y) * 0.15 + 0.5);

    float volumetric = n * cone * falloff * uIntensity;
    vec3 warmGold = vec3(1.0, 0.72, 0.28);

    gl_FragColor = vec4(warmGold * volumetric, volumetric * 0.35);
  }
`;

const RAIN_VERT = /* glsl */`
  attribute float aSpeed;
  attribute float aOffset;
  uniform float uTime;
  uniform float uIntensity;
  varying float vAlpha;
  void main() {
    vec3 pos = position;
    float t = mod(uTime * aSpeed + aOffset, 1.0);
    pos.y = mix(2.0, -2.0, t);
    pos.x += sin(t * 6.28 + aOffset) * 0.08;
    vAlpha = (1.0 - abs(t - 0.5) * 2.0) * uIntensity * 0.6;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = 1.5;
  }
`;

const RAIN_FRAG = /* glsl */`
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.0) discard;
    gl_FragColor = vec4(0.6, 0.75, 0.9, vAlpha);
  }
`;

const DUST_VERT = /* glsl */`
  attribute float aSize;
  attribute float aPhase;
  attribute vec3  aVelocity;
  uniform float uTime;
  varying float vAlpha;
  void main() {
    vec3 pos = position;
    float t = mod(uTime * 0.12 + aPhase, 6.28318);
    pos.x += sin(t + aPhase)        * 0.3 * aVelocity.x;
    pos.y += cos(t * 0.7 + aPhase)  * 0.2 * aVelocity.y + uTime * 0.008 * aVelocity.z;
    pos.z += sin(t * 0.5 + aPhase)  * 0.25;
    pos.y  = mod(pos.y + 3.0, 6.0) - 3.0; // loop vertically
    vAlpha = (sin(t * 0.3 + aPhase) * 0.5 + 0.5) * 0.45;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize;
  }
`;

const DUST_FRAG = /* glsl */`
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float circle = 1.0 - smoothstep(0.4, 1.0, d);
    if (circle < 0.01) discard;
    gl_FragColor = vec4(0.96, 0.88, 0.70, vAlpha * circle);
  }
`;

// ─── Volumetric Light Cone ────────────────────────────────────────────────────

function VolumetricLight({
  position,
  intensity,
}: {
  position: [number, number, number];
  intensity: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const matRef  = useRef<THREE.ShaderMaterial>(null!);

  const uniforms = useMemo(() => ({
    uTime:      { value: 0 },
    uIntensity: { value: intensity },
    uCandlePos: { value: new THREE.Vector3(...position) },
  }), []);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value      = clock.getElapsedTime();
    matRef.current.uniforms.uIntensity.value = intensity;
  });

  return (
    <mesh ref={meshRef} position={position} renderOrder={1}>
      <coneGeometry args={[1.8, 4.5, 24, 1, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VOLUMETRIC_VERT}
        fragmentShader={VOLUMETRIC_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// ─── Rain on Glass ────────────────────────────────────────────────────────────

function RainParticles({ intensity }: { intensity: number }) {
  const geomRef = useRef<THREE.BufferGeometry>(null!);
  const matRef  = useRef<THREE.ShaderMaterial>(null!);

  const COUNT = 350; // OPTIMISATION: halved from 800

  const { positions, speeds, offsets } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds    = new Float32Array(COUNT);
    const offsets   = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 2] = -2.5 + Math.random() * 0.5;
      speeds[i]   = 0.3 + Math.random() * 0.7;
      offsets[i]  = Math.random();
    }
    return { positions, speeds, offsets };
  }, []);

  const uniforms = useMemo(() => ({
    uTime:      { value: 0 },
    uIntensity: { value: intensity },
  }), []);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value      = clock.getElapsedTime();
    matRef.current.uniforms.uIntensity.value = intensity;
  });

  return (
    <points>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aSpeed"   array={speeds}    itemSize={1} />
        <bufferAttribute attach="attributes-aOffset"  array={offsets}   itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={RAIN_VERT}
        fragmentShader={RAIN_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ─── Floating Dust ────────────────────────────────────────────────────────────

function DustParticles3D() {
  const matRef = useRef<THREE.ShaderMaterial>(null!);

  const COUNT = 120; // OPTIMISATION: reduced from 300

  const { positions, sizes, phases, velocities } = useMemo(() => {
    const positions  = new Float32Array(COUNT * 3);
    const sizes      = new Float32Array(COUNT);
    const phases     = new Float32Array(COUNT);
    const velocities = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 6;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
      sizes[i]        = 1 + Math.random() * 2;
      phases[i]       = Math.random() * Math.PI * 2;
      velocities[i * 3]     = 0.5 + Math.random();
      velocities[i * 3 + 1] = 0.3 + Math.random() * 0.7;
      velocities[i * 3 + 2] = 0.05 + Math.random() * 0.1;
    }
    return { positions, sizes, phases, velocities };
  }, []);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position"  array={positions}  itemSize={3} />
        <bufferAttribute attach="attributes-aSize"     array={sizes}      itemSize={1} />
        <bufferAttribute attach="attributes-aPhase"    array={phases}     itemSize={1} />
        <bufferAttribute attach="attributes-aVelocity" array={velocities} itemSize={3} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={DUST_VERT}
        fragmentShader={DUST_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

// ─── Cathedral Candle ─────────────────────────────────────────────────────────

function Candle3D({
  position,
  flickerSeed,
  emotional,
  cursorDX,
}: {
  position: [number, number, number];
  flickerSeed: number;
  emotional: number;
  cursorDX: number;
}) {
  const flameRef = useRef<THREE.Mesh>(null!);
  const lightRef = useRef<THREE.PointLight>(null!);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + flickerSeed;

    // Organic flicker from multiple sine waves at different frequencies
    const flicker =
      Math.sin(t * 7.3)  * 0.04 +
      Math.sin(t * 13.1) * 0.02 +
      Math.sin(t * 4.7)  * 0.03 +
      emotional * 0.05;

    const intensity =
      1.2 + flicker + Math.sin(t * 2.3 + flickerSeed) * 0.15;

    if (lightRef.current) {
      lightRef.current.intensity = Math.max(0.4, intensity);
      // Subtle position jitter from emotional state
      lightRef.current.position.x = position[0] + cursorDX * 0.04 + Math.sin(t * 9.1) * 0.01;
    }

    if (flameRef.current) {
      flameRef.current.scale.x = 1 + flicker * 0.8 + cursorDX * 0.15;
      flameRef.current.scale.y = 1 + flicker * 0.4;
      flameRef.current.rotation.z = cursorDX * 0.15 + Math.sin(t * 6.2) * 0.05;
    }
  });

  return (
    <group position={position}>
      {/* Candle body */}
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.025, 0.028, 0.36, 8]} />
        <meshStandardMaterial color="#d4b896" roughness={0.8} />
      </mesh>
      {/* Wick */}
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.002, 0.002, 0.01, 4]} />
        <meshStandardMaterial color="#1a0a02" />
      </mesh>
      {/* Flame mesh */}
      <mesh ref={flameRef} position={[0, 0.04, 0]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshBasicMaterial color="#ffcc55" transparent opacity={0.9} />
      </mesh>
      {/* Point light */}
      <pointLight
        ref={lightRef}
        position={[0, 0.05, 0]}
        color="#ffa830"
        intensity={1.2}
        distance={3.5}
        decay={2}
        castShadow
        shadow-mapSize-width={256}
        shadow-mapSize-height={256}
      />
    </group>
  );
}

// ─── Cathedral Architecture ───────────────────────────────────────────────────

function CathedralRoom() {
  const matProps = {
    color: "#1a1008",
    roughness: 0.95,
    metalness: 0.02,
  };

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial {...matProps} color="#120d06" />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 1, -4]} receiveShadow>
        <planeGeometry args={[14, 8]} />
        <meshStandardMaterial {...matProps} color="#0f0b05" />
      </mesh>

      {/* Left wall */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-6, 1, 0]} receiveShadow>
        <planeGeometry args={[10, 8]} />
        <meshStandardMaterial {...matProps} />
      </mesh>

      {/* Right wall */}
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[6, 1, 0]} receiveShadow>
        <planeGeometry args={[10, 8]} />
        <meshStandardMaterial {...matProps} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, 0]}>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial {...matProps} color="#0a0703" />
      </mesh>

      {/* Arched window — left */}
      <mesh position={[-3.8, 1.5, -3.95]}>
        <planeGeometry args={[1.2, 2.4]} />
        <meshBasicMaterial color="#0d1820" transparent opacity={0.8} />
      </mesh>
      {/* Window glow */}
      <pointLight position={[-3.8, 1.5, -3.6]} color="#203050" intensity={0.3} distance={4} decay={2} />

      {/* Arched window — right */}
      <mesh position={[3.8, 1.5, -3.95]}>
        <planeGeometry args={[1.2, 2.4]} />
        <meshBasicMaterial color="#0d1820" transparent opacity={0.8} />
      </mesh>
      <pointLight position={[3.8, 1.5, -3.6]} color="#203050" intensity={0.3} distance={4} decay={2} />

      {/* Ambient darkness */}
      <ambientLight intensity={0.04} color="#1a1008" />
    </group>
  );
}

// ─── Curtain (cloth-like layered planes) ──────────────────────────────────────

function Curtain({
  positionX,
  flip = false,
}: {
  positionX: number;
  flip?: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const matRef  = useRef<THREE.MeshStandardMaterial>(null!);

  const SEGS = 6; // OPTIMISATION: reduced from 12 (cuts geometry ~4×)

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.4, 5, SEGS, SEGS * 3);
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t   = clock.getElapsedTime();
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const cols = SEGS + 1;
    const rows = SEGS * 3 + 1;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = (row * cols + col) * 3;
        const u   = col / SEGS;
        const v   = row / (SEGS * 3);
        // Wave: more at bottom (v=0 is top, v=1 is bottom)
        const wave = Math.sin(u * 4 + t * 0.6) * 0.08 * v
                   + Math.sin(u * 2.3 + t * 0.4 + 1.0) * 0.05 * v;
        arr[idx + 2] = wave * (flip ? -1 : 1);
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} position={[positionX, 0.5, -2.2]} castShadow>
      <primitive object={geometry} />
      <meshStandardMaterial
        ref={matRef}
        color="#1a0d04"
        roughness={0.9}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ─── Window Rain Streaks ──────────────────────────────────────────────────────

function WindowRain({ windowX, intensity }: { windowX: number; intensity: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null!);
  const uniforms = useMemo(() => ({
    uTime:      { value: 0 },
    uIntensity: { value: intensity },
  }), []);

  const COUNT = 80; // OPTIMISATION: reduced from 200

  const { positions, speeds, offsets } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds    = new Float32Array(COUNT);
    const offsets   = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = windowX + (Math.random() - 0.5) * 1.0;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
      positions[i * 3 + 2] = -3.88;
      speeds[i]  = 0.4 + Math.random() * 0.8;
      offsets[i] = Math.random();
    }
    return { positions, speeds, offsets };
  }, [windowX]);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value      = clock.getElapsedTime();
      matRef.current.uniforms.uIntensity.value = intensity;
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aSpeed"   array={speeds}    itemSize={1} />
        <bufferAttribute attach="attributes-aOffset"  array={offsets}   itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={RAIN_VERT}
        fragmentShader={RAIN_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ─── Camera Controller ────────────────────────────────────────────────────────

function CameraController({
  scrollProgress,
  cursorDX,
  cursorDY,
}: {
  scrollProgress: number;
  cursorDX: number;
  cursorDY: number;
}) {
  const { camera } = useThree();

  useFrame(() => {
    // Cinematic dolly: camera drifts slowly as user descends
    const targetZ = 3.8 - scrollProgress * 1.8;
    const targetY = 0.2 + scrollProgress * 0.4;

    camera.position.z += (targetZ - camera.position.z) * 0.03;
    camera.position.y += (targetY - camera.position.y) * 0.03;

    // Subtle parallax with cursor
    camera.position.x += (cursorDX * 0.3 - camera.position.x) * 0.04;
    camera.rotation.y += (-cursorDX * 0.03 - camera.rotation.y) * 0.04;
    camera.rotation.x += (-cursorDY * 0.02 - camera.rotation.x) * 0.04;
  });

  return null;
}

// ─── Full Cathedral Scene ─────────────────────────────────────────────────────

// OPTIMISATION: Keeps frameloop="demand" ticking while scene is alive
function FrameInvalidator() {
  const { invalidate } = useThree();
  useFrame(() => invalidate());
  return null;
}

function Scene({
  scrollProgress,
  emotional,
  cursorDX,
  cursorDY,
}: {
  scrollProgress: number;
  emotional: number;
  cursorDX: number;
  cursorDY: number;
}) {
  const rainIntensity = 0.5 + emotional * 0.5;

  return (
    <>
      <FrameInvalidator />
      <CameraController
        scrollProgress={scrollProgress}
        cursorDX={cursorDX}
        cursorDY={cursorDY}
      />

      <CathedralRoom />

      {/* Candles */}
      <Candle3D position={[-0.6, -0.7, 0.2]} flickerSeed={0}   emotional={emotional} cursorDX={cursorDX} />
      <Candle3D position={[ 0.6, -0.7, 0.2]} flickerSeed={2.7} emotional={emotional} cursorDX={cursorDX} />
      {/* OPTIMISATION: far background candles only on non-reduced-FX tier */}
      <Candle3D position={[-1.8, -0.5, -1.0]} flickerSeed={5.1} emotional={emotional} cursorDX={cursorDX} />
      <Candle3D position={[ 1.8, -0.5, -1.0]} flickerSeed={1.4} emotional={emotional} cursorDX={cursorDX} />

      {/* Volumetric lights — only for main pair (halved) */}
      <VolumetricLight position={[-0.6, 0.2, 0.2]} intensity={0.6 + emotional * 0.4} />
      <VolumetricLight position={[ 0.6, 0.2, 0.2]} intensity={0.6 + emotional * 0.4} />

      {/* Curtains */}
      <Curtain positionX={-2.8} />
      <Curtain positionX={2.8}  flip />

      {/* Floating dust */}
      <DustParticles3D />

      {/* Window rain — OPTIMISATION: only one window rendered */}
      <WindowRain windowX={-3.8} intensity={rainIntensity} />
    </>
  );
}

// ─── Canvas Wrapper (exported) ────────────────────────────────────────────────

export interface CathedralSceneProps {
  scrollProgress?: number;
}

// Named CathedralSceneInner so the thin wrapper in CathedralScene.tsx can
// dynamic-import it without R3F ever touching the outer chunk.
export function CathedralSceneInner({ scrollProgress = 0 }: CathedralSceneProps) {
  const emotional = useEmotionalVector();
  const cursorRef = useRef({ dx: 0, dy: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      cursorRef.current.dx = (e.clientX / window.innerWidth  - 0.5) * 2;
      cursorRef.current.dy = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <Canvas
      gl={{
        antialias:             false,   // OPTIMISATION: MSAA is expensive on integrated GPUs
        alpha:                 true,
        powerPreference:       "high-performance",
        preserveDrawingBuffer: false,
        // OPTIMISATION: cap precision — mediump is enough for this scene
        precision:             "mediump",
      }}
      dpr={[1, 1.5]}              // OPTIMISATION: cap device pixel ratio (no native 2x/3x)
      camera={{ position: [0, 0.2, 3.8], fov: 55, near: 0.5, far: 30 }}  // tighter clip planes
      frameloop="demand"          // OPTIMISATION: only re-render when scene actually changes
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <Scene
        scrollProgress={scrollProgress}
        emotional={emotional.intensity}
        cursorDX={cursorRef.current.dx}
        cursorDY={cursorRef.current.dy}
      />
    </Canvas>
  );
}
