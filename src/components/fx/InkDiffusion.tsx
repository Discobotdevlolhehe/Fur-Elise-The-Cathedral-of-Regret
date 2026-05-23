"use client";

/**
 * Phase 7 — Real-Time Ink Diffusion Simulation
 *
 * Implements actual reaction-diffusion (Gray–Scott model) on the GPU using
 * two ping-pong WebGL framebuffers. The diffusion is not a CSS trick —
 * it runs the partial-differential equation for ink spreading in paper fibers.
 *
 * F (feed rate) and K (kill rate) are tuned to produce the "coral" pattern
 * family which closely resembles ink bleeding through wet parchment.
 *
 * Architecture:
 *   - Two FBO textures alternating as read/write each frame (ping-pong)
 *   - Reaction-diffusion fragment shader runs 8 iterations per frame
 *     to advance the simulation faster than real-time
 *   - Display shader maps concentration to sepia/ink color with paper texture
 *   - User cursor and scroll inject "ink drops" as initial concentration seeds
 */

import { useEffect, useRef, useCallback } from "react";
import { useEmotionalVector } from "@/hooks/useEmotionalVector";
import { usePerformance }     from "@/components/phase10/GPUFallback";

// ─── Reaction-Diffusion Shader ────────────────────────────────────────────────

const RD_VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

// Gray–Scott reaction-diffusion model
// du/dt = Du·∇²u  -  u·v²  +  F·(1 - u)
// dv/dt = Dv·∇²v  +  u·v²  -  (F + K)·v
const RD_FRAG = `
  precision highp float;
  uniform sampler2D uState;
  uniform vec2      uResolution;
  uniform vec2      uSeed;       // cursor position [0,1]
  uniform float     uDrop;       // 1.0 when dropping ink
  uniform float     uF;          // feed rate  (~0.055)
  uniform float     uK;          // kill rate  (~0.062)
  uniform float     uDu;         // diffusion U (~1.0)
  uniform float     uDv;         // diffusion V (~0.5)
  varying vec2      vUv;

  vec2 rd(vec2 uv) {
    return texture2D(uState, uv).rg;
  }

  void main() {
    vec2 texel = 1.0 / uResolution;

    // 9-point Laplacian stencil
    vec2 L = vec2(0.0);
    L += rd(vUv + vec2( texel.x,         0.0)) * 0.20;
    L += rd(vUv + vec2(-texel.x,         0.0)) * 0.20;
    L += rd(vUv + vec2(        0.0,  texel.y)) * 0.20;
    L += rd(vUv + vec2(        0.0, -texel.y)) * 0.20;
    L += rd(vUv + vec2( texel.x,  texel.y))   * 0.05;
    L += rd(vUv + vec2(-texel.x,  texel.y))   * 0.05;
    L += rd(vUv + vec2( texel.x, -texel.y))   * 0.05;
    L += rd(vUv + vec2(-texel.x, -texel.y))   * 0.05;
    L -= rd(vUv)                               * 1.00;

    vec2 cur  = rd(vUv);
    float u   = cur.r;
    float v   = cur.g;
    float uvv = u * v * v;

    float du = uDu * L.r  -  uvv  +  uF * (1.0 - u);
    float dv = uDv * L.g  +  uvv  -  (uF + uK) * v;

    float nu = clamp(u + du, 0.0, 1.0);
    float nv = clamp(v + dv, 0.0, 1.0);

    // Inject ink drop at cursor position
    if (uDrop > 0.5) {
      float dist = length(vUv - uSeed);
      if (dist < 0.04) {
        nv = min(1.0, nv + (1.0 - dist / 0.04) * 0.9);
      }
    }

    gl_FragColor = vec4(nu, nv, 0.0, 1.0);
  }
`;

// Display shader — maps RD state to sepia ink on aged parchment
const DISPLAY_FRAG = `
  precision highp float;
  uniform sampler2D uState;
  uniform float     uTime;
  varying vec2      vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i),           hash(i + vec2(1,0)), f.x),
      mix(hash(i+vec2(0,1)), hash(i + vec2(1,1)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv   = vUv;
    float v   = texture2D(uState, uv).g;

    // Paper grain
    float grain = noise(uv * 180.0 + vec2(uTime * 0.1));
    float paper = 0.92 + grain * 0.08;

    // Ink: deep sepia-black, slightly warm
    vec3 inkColor    = vec3(0.08, 0.04, 0.01);
    vec3 paperColor  = vec3(paper * 0.92, paper * 0.86, paper * 0.72);

    float inkAlpha = smoothstep(0.15, 0.7, v);

    // Feathered edges for organic look
    float feather = noise(uv * 60.0 + v * 3.0) * 0.12;
    inkAlpha = clamp(inkAlpha + feather * v, 0.0, 1.0);

    vec3 col = mix(paperColor, inkColor, inkAlpha);
    gl_FragColor = vec4(col, inkAlpha * 0.85);
  }
`;

// ─── WebGL helpers ────────────────────────────────────────────────────────────

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    console.error("Shader error:", gl.getShaderInfoLog(s));
  return s;
}

function makeProgram(gl: WebGLRenderingContext, vert: string, frag: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER,   vert));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  return p;
}

function makeFBO(gl: WebGLRenderingContext, w: number, h: number) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fbo };
}

// ─── Component ────────────────────────────────────────────────────────────────

export interface InkDiffusionProps {
  /** Width of simulation texture in pixels (power-of-two recommended) */
  width?:  number;
  height?: number;
  /** Gray-Scott feed rate — controls pattern family */
  feedRate?: number;
  /** Gray-Scott kill rate */
  killRate?: number;
  style?: React.CSSProperties;
}

export function InkDiffusion({
  width    = 128,   // OPTIMISATION: halved from 256 (4× fewer texels)
  height   = 128,
  feedRate = 0.055,
  killRate = 0.062,
  style,
}: InkDiffusionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef  = useRef({
    cursor: { x: 0.5, y: 0.5, dropping: false },
    frame:  0,
  });
  const emotional = useEmotionalVector();
  const { webglEnabled, reducedFX } = usePerformance();

  // On low-end, render a simple CSS ink-bleed substitute
  if (reducedFX || !webglEnabled) {
    return (
      <div
        style={{
          width, height,
          background: "radial-gradient(ellipse at 40% 55%, rgba(30,15,5,0.18) 0%, transparent 65%)",
          borderRadius: "40% 60% 55% 45% / 50% 45% 55% 50%",
          filter: "blur(8px)",
          mixBlendMode: "multiply",
          ...style,
        }}
      />
    );
  }

  const onMouseMove = useCallback((e: MouseEvent) => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    stateRef.current.cursor = {
      x:        (e.clientX - r.left) / r.width,
      y:  1.0 - (e.clientY - r.top)  / r.height,
      dropping: true,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    // Quad geometry
    const quad = new Float32Array([-1,-1, 1,-1, -1,1, 1,1]);
    const buf  = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const rdProg   = makeProgram(gl, RD_VERT, RD_FRAG);
    const dispProg = makeProgram(gl, RD_VERT, DISPLAY_FRAG);

    // Ping-pong FBOs
    let [readFBO, writeFBO] = [makeFBO(gl, width, height), makeFBO(gl, width, height)];

    // Seed initial state — all U=1, V=0, with a small square of V=1
    const seed = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      seed[i * 4]     = 255; // U = 1
      seed[i * 4 + 1] = 0;   // V = 0
    }
    // Central seed square
    for (let y = height/2 - 8; y < height/2 + 8; y++) {
      for (let x = width/2 - 8; x < width/2 + 8; x++) {
        const i = (y * width + x) * 4;
        seed[i]     = 128;
        seed[i + 1] = 200;
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, seed);

    let rafId: number;
    let t = 0;

    function bindQuad(prog: WebGLProgram) {
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
      const loc = gl!.getAttribLocation(prog, "aPos");
      gl!.enableVertexAttribArray(loc);
      gl!.vertexAttribPointer(loc, 2, gl!.FLOAT, false, 0, 0);
    }

    function tick() {
      rafId = requestAnimationFrame(tick);
      t += 0.016;
      const { cursor } = stateRef.current;

      // OPTIMISATION: fewer RD passes per frame (3 vs 6)
      const rdIter = webglEnabled ? 3 : 2;
      gl!.useProgram(rdProg);
      bindQuad(rdProg);
      gl!.uniform2f(gl!.getUniformLocation(rdProg, "uResolution"), width, height);
      gl!.uniform2f(gl!.getUniformLocation(rdProg, "uSeed"), cursor.x, cursor.y);
      gl!.uniform1f(gl!.getUniformLocation(rdProg, "uDrop"), cursor.dropping ? 1.0 : 0.0);
      gl!.uniform1f(gl!.getUniformLocation(rdProg, "uF"), feedRate);
      gl!.uniform1f(gl!.getUniformLocation(rdProg, "uK"), killRate);
      gl!.uniform1f(gl!.getUniformLocation(rdProg, "uDu"), 1.0);
      gl!.uniform1f(gl!.getUniformLocation(rdProg, "uDv"), 0.5);

      for (let i = 0; i < rdIter; i++) {
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, writeFBO.fbo);
        gl!.viewport(0, 0, width, height);
        gl!.activeTexture(gl!.TEXTURE0);
        gl!.bindTexture(gl!.TEXTURE_2D, readFBO.tex);
        gl!.uniform1i(gl!.getUniformLocation(rdProg, "uState"), 0);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        // swap
        [readFBO, writeFBO] = [writeFBO, readFBO];
      }

      // Display pass — render to canvas
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      gl!.viewport(0, 0, canvas!.width, canvas!.height);
      gl!.useProgram(dispProg);
      bindQuad(dispProg);
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, readFBO.tex);
      gl!.uniform1i(gl!.getUniformLocation(dispProg, "uState"), 0);
      gl!.uniform1f(gl!.getUniformLocation(dispProg, "uTime"), t);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);

      // Reset dropping flag
      stateRef.current.cursor.dropping = false;
    }

    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    canvas.addEventListener("mousemove", onMouseMove as EventListener);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("mousemove", onMouseMove as EventListener);
    };
  }, [width, height, feedRate, killRate, onMouseMove]);

  // Auto-seed on high emotional intensity
  useEffect(() => {
    if (emotional.intensity > 0.7) {
      stateRef.current.cursor.dropping = true;
      stateRef.current.cursor.x = Math.random();
      stateRef.current.cursor.y = Math.random();
    }
  }, [emotional.intensity]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        display:    "block",
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}
