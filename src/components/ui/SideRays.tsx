'use client';

import { useEffect, useRef } from 'react';

interface SideRaysProps {
  raysColor1?: [number, number, number];
  raysColor2?: [number, number, number];
  speed?: number;
  intensity?: number;
  mouseInfluence?: number;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 vUv;
  void main() {
    vUv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec3 u_color1;
  uniform vec3 u_color2;
  uniform float u_intensity;
  uniform float u_mouseInfluence;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float rayShaft(vec2 origin, vec2 dir, vec2 uv, float seed, float speed, float spread) {
    vec2 toUv = uv - origin;
    float dist = length(toUv);
    vec2 normToUv = toUv / max(dist, 0.0001);

    float angle = atan(normToUv.y, normToUv.x) - atan(dir.y, dir.x);
    float angularBand = exp(-abs(angle) * spread);

    float shimmer = 0.5 + 0.5 * sin(angle * 16.0 + u_time * speed + seed * 6.2831);
    float fineRays = 0.5 + 0.5 * sin(angle * 38.0 - u_time * speed * 0.7 + seed * 12.0);
    float n = noise(vec2(angle * 8.0 + seed * 10.0, u_time * 0.25));

    float falloff = exp(-dist * 1.15);
    return angularBand * falloff * (0.45 * shimmer + 0.35 * fineRays + 0.35 * n);
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 uv = vUv * aspect;

    // Top-right light origin cascading diagonally across the viewport
    vec2 origin = vec2(1.06 * aspect.x, 1.08);
    vec2 baseDir = normalize(vec2(-0.78, -0.62));
    vec2 mouseDir = normalize((u_mouse * aspect) - origin);
    vec2 dir = normalize(mix(baseDir, mouseDir, u_mouseInfluence));

    float r1 = rayShaft(origin, dir, uv, 0.13, 0.75, 2.2);
    float r2 = rayShaft(origin, normalize(dir + vec2(0.08, -0.05)), uv, 0.47, 0.55, 3.1);
    float r3 = rayShaft(origin, normalize(dir + vec2(-0.07, 0.06)), uv, 0.81, 0.95, 1.85);

    // Subtle atmospheric corner glow
    float cornerDist = length(uv - origin);
    float glow = exp(-cornerDist * 1.8) * 0.45;

    // Subtle floating dust motes inside the shafts
    vec2 dustUv = uv * 18.0 + vec2(-u_time * 0.18, -u_time * 0.12);
    float dust = smoothstep(0.82, 0.98, noise(dustUv)) * (r1 + r2) * 0.35;

    vec3 col = u_color1 * (r1 * 0.55 + r3 * 0.35 + glow) + u_color2 * (r2 * 0.5 + dust);
    col *= u_intensity;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function SideRays({
  raysColor1 = [0.95, 0.96, 1.0],
  raysColor2 = [0.62, 0.65, 0.72],
  speed = 1.0,
  intensity = 0.55,
  mouseInfluence = 0.14,
}: SideRaysProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uColor1 = gl.getUniformLocation(program, 'u_color1');
    const uColor2 = gl.getUniformLocation(program, 'u_color2');
    const uIntensity = gl.getUniformLocation(program, 'u_intensity');
    const uMouseInf = gl.getUniformLocation(program, 'u_mouseInfluence');

    const mouse = { x: 0.45, y: 0.45, tx: 0.45, ty: 0.45 };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const start = performance.now();

    function resize() {
      if (!canvas || !gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function onPointerMove(e: PointerEvent) {
      mouse.tx = e.clientX / Math.max(window.innerWidth, 1);
      mouse.ty = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    }

    function render(now: number) {
      if (!gl || !canvas) return;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      const elapsed = ((now - start) / 1000) * speed;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform3f(uColor1, raysColor1[0], raysColor1[1], raysColor1[2]);
      gl.uniform3f(uColor2, raysColor2[0], raysColor2[1], raysColor2[2]);
      gl.uniform1f(uIntensity, intensity);
      gl.uniform1f(uMouseInf, mouseInfluence);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [raysColor1, raysColor2, speed, intensity, mouseInfluence]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
    />
  );
}
