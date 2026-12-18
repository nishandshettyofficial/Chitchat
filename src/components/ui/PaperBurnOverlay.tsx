'use client';

import { useEffect, useRef } from 'react';

interface PaperBurnOverlayProps {
  onComplete: () => void;
  durationMs?: number;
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
uniform float uProgress;
uniform float uTime;
uniform vec2 uResolution;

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
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Aspect-corrected coordinates for natural paper burn grain
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = vec2(vUv.x * aspect, vUv.y);

  // Diagonal sweep from bottom-left (0,0) to top-right (1,1)
  float diag = (vUv.x + vUv.y) * 0.5;

  // Organic jagged paper-burn edge + fine paper fiber noise
  float paperWarp = fbm(uv * 4.5) * 0.24 + fbm(uv * 14.0) * 0.07;
  float front = mix(-0.32, 1.32, uProgress);
  float dist = diag + paperWarp - front;

  // dist < 0.0: already burned into ash
  // dist around 0.0: active glowing ember/fire front
  // dist > 0.08: unburned page (transparent)

  // Scorch darkening just ahead of the flame
  float scorch = 1.0 - smoothstep(0.0, 0.09, dist);
  // Active glowing fire band along the jagged paper edge
  float fireMask = smoothstep(-0.045, 0.0, dist) * (1.0 - smoothstep(0.0, 0.045, dist));
  float flicker = fbm(uv * 10.0 - vec2(uTime * 1.4, uTime * 2.8));
  float fireIntensity = clamp(fireMask * (0.75 + 0.9 * flicker), 0.0, 1.0);

  // Burned ash area behind the front
  float ashMask = 1.0 - smoothstep(-0.035, 0.0, dist);
  // Cooling ember specks lingering inside the freshly burned ash
  float emberNoise = noise(uv * 42.0 + vec2(0.0, -uTime * 0.6));
  float emberFade = smoothstep(-0.42, -0.02, dist) * ashMask;
  float embers = smoothstep(0.84, 0.96, emberNoise) * emberFade * (0.5 + 0.5 * sin(uTime * 6.0 + emberNoise * 20.0));

  vec3 colChar   = vec3(0.04, 0.025, 0.02);
  vec3 colAsh    = vec3(0.015, 0.012, 0.012);
  vec3 colRed    = vec3(0.85, 0.14, 0.01);
  vec3 colOrange = vec3(1.00, 0.44, 0.03);
  vec3 colGold   = vec3(1.00, 0.82, 0.25);

  vec3 fireColor = mix(colRed, colOrange, smoothstep(0.15, 0.55, fireIntensity));
  fireColor = mix(fireColor, colGold, smoothstep(0.55, 0.95, fireIntensity));

  vec3 finalColor = mix(colChar, colAsh, ashMask);
  finalColor += fireColor * fireIntensity * 1.35;
  finalColor += colOrange * embers * 1.1;

  float alpha = clamp(max(scorch * 0.82, max(ashMask * 0.98, fireIntensity)), 0.0, 1.0);
  gl_FragColor = vec4(finalColor * alpha, alpha);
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
 * Full-screen WebGL paper-burn shader transition sweeping from bottom-left
 * to top-right with a jagged scorched edge, glowing embers, and dark ash.
 */
export function PaperBurnOverlay({ onComplete, durationMs = 2200 }: PaperBurnOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const timer = setTimeout(() => onCompleteRef.current(), 600);
      return () => clearTimeout(timer);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const updateSize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    updateSize();

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!gl) {
      const timer = setTimeout(() => onCompleteRef.current(), 900);
      return () => clearTimeout(timer);
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      const timer = setTimeout(() => onCompleteRef.current(), 900);
      return () => clearTimeout(timer);
    }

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

    const uProgress = gl.getUniformLocation(program, 'uProgress');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uResolution = gl.getUniformLocation(program, 'uResolution');

    let rafId = 0;
    let done = false;
    const start = performance.now();

    const onResize = () => {
      updateSize();
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    window.addEventListener('resize', onResize);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);

    const loop = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(elapsed / durationMs, 1);
      // Smooth ease-in-out sweep
      const progress = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uProgress, progress);
      gl.uniform1f(uTime, elapsed * 0.001);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (raw < 1) {
        rafId = requestAnimationFrame(loop);
      } else if (!done) {
        done = true;
        setTimeout(() => onCompleteRef.current(), 220);
      }
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [durationMs]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      aria-hidden="true"
    />
  );
}
