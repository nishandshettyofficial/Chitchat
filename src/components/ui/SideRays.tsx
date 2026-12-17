'use client';

import { useRef, useEffect, useState } from 'react';
import { Renderer, Program, Triangle, Mesh } from 'ogl';

export type Origin = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface SideRaysProps {
  speed?: number;
  rayColor1?: string;
  rayColor2?: string;
  intensity?: number;
  spread?: number;
  origin?: Origin;
  mouseInfluence?: number;
  opacity?: number;
  className?: string;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m
    ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255]
    : [1, 1, 1];
};

const originToFlip = (origin: Origin): [number, number] => {
  switch (origin) {
    case 'top-left':
      return [1, 0];
    case 'bottom-right':
      return [0, 1];
    case 'bottom-left':
      return [1, 1];
    default:
      return [0, 0];
  }
};

export function SideRays({
  speed = 0.9,
  rayColor1 = '#e8ecf4',
  rayColor2 = '#8eb8ff',
  intensity = 0.52,
  spread = 1.4,
  origin = 'top-right',
  mouseInfluence = 0.1,
  opacity = 1.0,
  className = '',
}: SideRaysProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const uniformsRef = useRef<Record<string, { value: number | number[] }> | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const animationIdRef = useRef<number | null>(null);
  const meshRef = useRef<Mesh | null>(null);
  const cleanupFunctionRef = useRef<(() => void) | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    observerRef.current = new IntersectionObserver(
      (entries) => setIsVisible(entries[0].isIntersecting),
      { threshold: 0.05 }
    );
    observerRef.current.observe(containerRef.current);
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isVisible || !containerRef.current) return;

    if (cleanupFunctionRef.current) {
      cleanupFunctionRef.current();
      cleanupFunctionRef.current = null;
    }

    const initializeWebGL = async () => {
      if (!containerRef.current) return;
      await new Promise<void>((resolve) => setTimeout(resolve, 10));
      if (!containerRef.current) return;

      const renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio, 2),
        alpha: true,
      });
      rendererRef.current = renderer;

      const gl = renderer.gl;
      gl.canvas.style.width = '100%';
      gl.canvas.style.height = '100%';

      while (containerRef.current.firstChild) {
        containerRef.current.removeChild(containerRef.current.firstChild);
      }
      containerRef.current.appendChild(gl.canvas);

      const vert = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

      const frag = `precision highp float;

uniform float iTime;
uniform vec2 iResolution;
uniform vec2 iMouse;
uniform float iSpeed;
uniform vec3 iRayColor1;
uniform vec3 iRayColor2;
uniform float iIntensity;
uniform float iSpread;
uniform float iFlipX;
uniform float iFlipY;
uniform float iMouseInfluence;
uniform float iOpacity;

float shaft(vec2 origin, vec2 dir, vec2 coord, float width, float freq, float phase, float spd) {
  vec2 toCoord = coord - origin;
  float dist = length(toCoord);
  vec2 nDir = toCoord / max(dist, 0.0001);

  float angle = atan(nDir.y, nDir.x) - atan(dir.y, dir.x);
  // Wrap angle cleanly
  angle = mod(angle + 3.14159265, 6.2831853) - 3.14159265;

  float cone = exp(-pow(angle * width, 2.0));
  float shimmer = 0.65 + 0.35 * sin(angle * freq + iTime * spd + phase);
  float shimmer2 = 0.7 + 0.3 * cos(angle * (freq * 1.6) - iTime * (spd * 0.7) + phase);

  float normDist = dist / max(iResolution.x, iResolution.y);
  float falloff = exp(-normDist * 1.35);

  return cone * falloff * shimmer * shimmer2;
}

void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  if (iFlipX > 0.5) fragCoord.x = iResolution.x - fragCoord.x;
  if (iFlipY > 0.5) fragCoord.y = iResolution.y - fragCoord.y;

  // Top-right corner origin in GL coordinates (y = iResolution.y is top)
  vec2 rayPos = vec2(iResolution.x * 1.02, iResolution.y * 1.04);

  vec2 baseDir = normalize(vec2(-0.76, -0.65));
  vec2 mouseCoord = vec2(iMouse.x * iResolution.x, iMouse.y * iResolution.y);
  if (iFlipX > 0.5) mouseCoord.x = iResolution.x - mouseCoord.x;
  if (iFlipY > 0.5) mouseCoord.y = iResolution.y - mouseCoord.y;

  vec2 toMouse = mouseCoord - rayPos;
  vec2 mouseDir = length(toMouse) > 1.0 ? normalize(toMouse) : baseDir;
  vec2 dir = normalize(mix(baseDir, mouseDir, iMouseInfluence));

  float r1 = shaft(rayPos, dir, fragCoord, 2.4 / iSpread, 9.0, 0.4, iSpeed * 0.65);
  float r2 = shaft(rayPos, normalize(dir + vec2(0.16, -0.09)), fragCoord, 3.6 / iSpread, 14.0, 2.1, iSpeed * 0.45);
  float r3 = shaft(rayPos, normalize(dir + vec2(-0.14, 0.11)), fragCoord, 2.0 / iSpread, 6.0, 4.0, iSpeed * 0.8);

  // Soft corner glow at the top-right source (never blown-out white)
  float cornerDist = length(fragCoord - rayPos) / max(iResolution.y, 1.0);
  float cornerGlow = exp(-cornerDist * 3.8) * 0.24;

  vec3 col = iRayColor1 * (r1 * 0.62 + cornerGlow) + iRayColor2 * (r2 * 0.42 + r3 * 0.28);
  col *= iIntensity;

  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0) * iOpacity;
  gl_FragColor = vec4(col, alpha);
}`;

      const [flipX, flipY] = originToFlip(origin);
      const uniforms = {
        iTime: { value: 0 },
        iResolution: { value: [1, 1] as number[] },
        iMouse: { value: [0.45, 0.45] as number[] },
        iSpeed: { value: speed },
        iRayColor1: { value: hexToRgb(rayColor1) as number[] },
        iRayColor2: { value: hexToRgb(rayColor2) as number[] },
        iIntensity: { value: intensity },
        iSpread: { value: spread },
        iFlipX: { value: flipX },
        iFlipY: { value: flipY },
        iMouseInfluence: { value: mouseInfluence },
        iOpacity: { value: opacity },
      };
      uniformsRef.current = uniforms;

      const geometry = new Triangle(gl);
      const program = new Program(gl, { vertex: vert, fragment: frag, uniforms });
      const mesh = new Mesh(gl, { geometry, program });
      meshRef.current = mesh;

      const mouse = { x: 0.45, y: 0.45, tx: 0.45, ty: 0.45 };

      const onPointerMove = (e: PointerEvent) => {
        mouse.tx = e.clientX / Math.max(window.innerWidth, 1);
        mouse.ty = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      };

      const updateSize = () => {
        if (!containerRef.current || !renderer) return;
        renderer.dpr = Math.min(window.devicePixelRatio, 2);
        const { clientWidth: w, clientHeight: h } = containerRef.current;
        renderer.setSize(w, h);
        uniforms.iResolution.value = [w * renderer.dpr, h * renderer.dpr];
      };

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const loop = (t: number) => {
        if (!rendererRef.current || !uniformsRef.current || !meshRef.current) return;
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;
        uniforms.iMouse.value = [mouse.x, mouse.y];
        uniforms.iTime.value = t * 0.001;
        try {
          renderer.render({ scene: mesh });
          if (!reducedMotion) {
            animationIdRef.current = requestAnimationFrame(loop);
          }
        } catch {
          return;
        }
      };

      window.addEventListener('resize', updateSize);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      updateSize();
      animationIdRef.current = requestAnimationFrame(loop);

      cleanupFunctionRef.current = () => {
        if (animationIdRef.current) {
          cancelAnimationFrame(animationIdRef.current);
          animationIdRef.current = null;
        }
        window.removeEventListener('resize', updateSize);
        window.removeEventListener('pointermove', onPointerMove);
        if (renderer) {
          try {
            const loseCtx = renderer.gl.getExtension('WEBGL_lose_context');
            if (loseCtx) loseCtx.loseContext();
            const canvas = renderer.gl.canvas;
            if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
          } catch {}
        }
        rendererRef.current = null;
        uniformsRef.current = null;
        meshRef.current = null;
      };
    };

    initializeWebGL();

    return () => {
      if (cleanupFunctionRef.current) {
        cleanupFunctionRef.current();
        cleanupFunctionRef.current = null;
      }
    };
  }, [isVisible, speed, rayColor1, rayColor2, intensity, spread, origin, mouseInfluence, opacity]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden ${className}`.trim()}
    />
  );
}

export default SideRays;
