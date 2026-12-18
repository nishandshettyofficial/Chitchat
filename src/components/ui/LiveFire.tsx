'use client';

import { useEffect, useRef } from 'react';

interface LiveFireProps {
  size?: number;
  className?: string;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uHover;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Normalized coordinates centered horizontally, anchored near bottom
  vec2 p = vUv;
  float speed = mix(2.2, 3.4, uHover);
  float t = uTime * speed;

  // Domain-warped FBM for organic amoeba-like rising flame motion
  vec2 q = vec2(
    fbm(vec2(p.x * 3.2, p.y * 2.4 - t * 0.85)),
    fbm(vec2(p.x * 3.2 + 5.2, p.y * 2.6 - t * 1.15))
  );

  float turb = fbm(vec2(p.x * 3.8, p.y * 2.8 - t) + 1.35 * q);

  // Flame envelope: wider rounded base, tapering upward with hover height boost
  float heightScale = mix(0.82, 0.96, uHover);
  float yNorm = clamp((p.y - 0.08) / heightScale, 0.0, 1.2);
  float baseProfile = sin(clamp(yNorm, 0.0, 1.0) * 3.14159);
  float widthFactor = mix(0.36, 0.06, pow(yNorm, 1.25));

  // Horizontal sway + amoeba warp
  float sway = (q.x - 0.5) * 0.24 * yNorm;
  float dist = abs((p.x - 0.5) + sway) / max(widthFactor, 0.04);

  // Combine distance field with turbulent noise
  float flame = (1.0 - dist * 0.88) * baseProfile + (turb - 0.46) * (0.65 + 0.35 * yNorm);
  flame *= smoothstep(0.04, 0.16, p.y) * (1.0 - smoothstep(heightScale * 0.72, heightScale + 0.06, p.y));

  // Rich realistic orange fire ramp (crimson -> orange -> golden-amber)
  float intensity = clamp(flame * 1.45, 0.0, 1.0);
  if (intensity < 0.02) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 colCrimson = vec3(0.78, 0.10, 0.0);
  vec3 colOrange  = vec3(1.00, 0.38, 0.02);
  vec3 colAmber   = vec3(1.00, 0.76, 0.16);

  vec3 color = mix(colCrimson, colOrange, smoothstep(0.05, 0.48, intensity));
  color = mix(color, colAmber, smoothstep(0.50, 0.95, intensity));

  float alpha = smoothstep(0.03, 0.32, intensity);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Photorealistic 60fps WebGL FBM fluid fire shader.
 * Produces organic amoeba-like turbulent flames in rich orange/amber
 * that surge taller and faster when the parent control is hovered.
 */
export function LiveFire({ size = 20, className = '' }: LiveFireProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(size * dpr);
    canvas.width = px;
    canvas.height = px;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uHover = gl.getUniformLocation(program, 'uHover');

    gl.viewport(0, 0, px, px);
    gl.clearColor(0, 0, 0, 0);

    let hovered = false;
    let hoverVal = 0;
    let rafId = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const parent = canvas.parentElement;
    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    parent?.addEventListener('pointerenter', onEnter);
    parent?.addEventListener('pointerleave', onLeave);

    function render(now: number) {
      if (!gl) return;
      hoverVal += ((hovered ? 1 : 0) - hoverVal) * 0.1;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform1f(uHover, hoverVal);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (reducedMotion) {
      render(start + 1200);
    } else {
      const loop = (now: number) => {
        render(now);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      parent?.removeEventListener('pointerenter', onEnter);
      parent?.removeEventListener('pointerleave', onLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
