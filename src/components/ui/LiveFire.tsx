'use client';

import { useEffect, useRef } from 'react';

interface LiveFireProps {
  size?: number;
  className?: string;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  hue: number;
  isSpark: boolean;
}

/**
 * Builds an organic, amoeba-like morphing flame silhouette using
 * multi-frequency sine waves on the Bezier control points.
 */
function traceMorphingFlame(
  ctx: CanvasRenderingContext2D,
  px: number,
  t: number,
  intensity: number,
  scaleFactor = 1,
  offsetY = 0
) {
  const cx = px * 0.5;
  const s = scaleFactor;

  // Multi-frequency organic wobble for amoeba-like continuous shape shifting
  const tipX = cx + (Math.sin(t * 0.0055) * 1.9 + Math.cos(t * 0.009) * 1.1) * (px / 24) * intensity * s;
  const tipY = px * (0.09 - 0.025 * Math.sin(t * 0.007) * intensity) + offsetY;

  const leftBulge = (Math.sin(t * 0.0048 + 1.1) * 1.4 + Math.cos(t * 0.0082) * 0.7) * (px / 24) * intensity * s;
  const rightBulge = (Math.cos(t * 0.0052 + 2.3) * 1.4 + Math.sin(t * 0.0087) * 0.7) * (px / 24) * intensity * s;
  const midLick = Math.sin(t * 0.0064 + 0.5) * 1.2 * (px / 24) * intensity * s;
  const baseY = px * (0.88 - (1 - s) * 0.08) + offsetY;
  const halfW = px * 0.24 * s;

  ctx.beginPath();
  // Start at top morphing tip
  ctx.moveTo(tipX, tipY);

  // Right side sweeping down with organic amoeba curve
  ctx.bezierCurveTo(
    cx + px * 0.14 * s + rightBulge * 0.8,
    px * 0.30 + offsetY + midLick,
    cx + halfW + rightBulge,
    px * 0.55 + offsetY,
    cx + halfW * 0.75 + rightBulge * 0.4,
    baseY - px * 0.05 * s
  );

  // Rounded glowing base
  ctx.bezierCurveTo(
    cx + halfW * 0.4,
    baseY + px * 0.05 * s,
    cx - halfW * 0.4,
    baseY + px * 0.05 * s,
    cx - halfW * 0.75 + leftBulge * 0.4,
    baseY - px * 0.05 * s
  );

  // Left side sweeping up with secondary flame-tongue undulation
  ctx.bezierCurveTo(
    cx - halfW + leftBulge,
    px * 0.56 + offsetY,
    cx - px * 0.17 * s + leftBulge * 0.8,
    px * 0.34 + offsetY - midLick,
    tipX,
    tipY
  );

  ctx.closePath();
}

/**
 * Living 60fps HiDPI canvas fire whose outer silhouette continuously morphs
 * like an amoeba and surges in height & speed when its parent control is hovered.
 */
export function LiveFire({ size = 18, className = '' }: LiveFireProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = size * dpr;
    canvas.width = px;
    canvas.height = px;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles: EmberParticle[] = [];
    let rafId = 0;
    let hovered = false;
    let hoverBoost = 0;

    const parent = canvas.parentElement;
    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    parent?.addEventListener('pointerenter', onEnter);
    parent?.addEventListener('pointerleave', onLeave);

    function spawnParticle(isSpark = false): EmberParticle {
      const cx = px * 0.5;
      const spread = isSpark ? px * 0.22 : px * 0.24;
      return {
        x: cx + (Math.random() - 0.5) * spread,
        y: isSpark ? px * (0.24 + Math.random() * 0.2) : px * (0.78 + Math.random() * 0.1),
        vx: (Math.random() - 0.5) * px * (isSpark ? 0.016 : 0.01),
        vy: -px * (isSpark ? 0.02 + Math.random() * 0.018 : 0.016 + Math.random() * 0.016),
        radius: isSpark ? px * (0.024 + Math.random() * 0.022) : px * (0.12 + Math.random() * 0.1),
        life: 0,
        maxLife: isSpark ? 24 + Math.random() * 20 : 20 + Math.random() * 14,
        hue: isSpark ? 24 + Math.random() * 14 : 10 + Math.random() * 22,
        isSpark,
      };
    }

    for (let i = 0; i < 28; i++) {
      const p = spawnParticle(i % 5 === 0);
      p.life = Math.random() * p.maxLife;
      particles.push(p);
    }

    function drawFrame(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, px, px);

      // Smoothly interpolate hover intensity (1.0 idle -> 1.55 hovered)
      const targetBoost = hovered ? 1 : 0;
      hoverBoost += (targetBoost - hoverBoost) * 0.12;
      const intensity = 1 + hoverBoost * 0.55;
      const simTime = t * (1 + hoverBoost * 0.45);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          p.life += 1 + hoverBoost * 0.35;
          const sway = Math.sin(simTime * 0.018 + i * 1.4) * px * 0.005 * intensity;
          p.x += p.vx + sway;
          p.y += p.vy * (1 + hoverBoost * 0.25);
          if (p.life >= p.maxLife) {
            particles[i] = spawnParticle(p.isSpark);
          }
        }
      }

      // 1. Clipped volumetric fire inside the continuously morphing amoeba-flame
      ctx.save();
      traceMorphingFlame(ctx, px, simTime, intensity, 1 + hoverBoost * 0.08, 0);
      ctx.clip();

      const baseGrad = ctx.createLinearGradient(0, px * 0.92, 0, px * 0.08);
      baseGrad.addColorStop(0, '#c81e00');
      baseGrad.addColorStop(0.5, '#ff4d00');
      baseGrad.addColorStop(1, '#ff981a');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, px, px);

      // Rising fiery orange/amber blobs inside the morphing contour
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.isSpark) continue;
        const progress = p.life / p.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.65;
        const r = p.radius * (1 - progress * 0.48);
        if (r <= 0.2 || alpha <= 0.01) continue;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
        const hue = Math.round(34 - progress * 26);
        const lightness = Math.round(56 - progress * 14);
        grad.addColorStop(0, `hsla(${hue + 6}, 100%, ${lightness + 6}%, ${alpha})`);
        grad.addColorStop(0.5, `hsla(${hue}, 100%, ${lightness}%, ${alpha * 0.8})`);
        grad.addColorStop(1, `hsla(${Math.max(2, hue - 6)}, 100%, 38%, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - r * 0.2, r * 1.15, r * 1.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner morphing golden-amber core flame
      traceMorphingFlame(ctx, px, simTime * 1.25 + 400, intensity * 0.85, 0.56, px * 0.08);
      const innerGrad = ctx.createLinearGradient(0, px * 0.88, 0, px * 0.35);
      innerGrad.addColorStop(0, 'rgba(255, 198, 56, 0.92)');
      innerGrad.addColorStop(0.65, 'rgba(255, 145, 24, 0.72)');
      innerGrad.addColorStop(1, 'rgba(255, 90, 0, 0.25)');
      ctx.fillStyle = innerGrad;
      ctx.fill();

      ctx.restore();

      // 2. Soft fiery rim tracing the morphing amoeba-flame outline
      ctx.save();
      traceMorphingFlame(ctx, px, simTime, intensity, 1 + hoverBoost * 0.08, 0);
      ctx.strokeStyle = `rgba(255, 145, 45, ${0.65 + hoverBoost * 0.25})`;
      ctx.lineWidth = Math.max(0.85, px * 0.036);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      // 3. Orange-gold micro-sparks lifting off the morphing tip
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.isSpark) continue;
        const progress = p.life / p.maxLife;
        const alpha = (1 - progress) * (0.85 + hoverBoost * 0.15);
        const r = p.radius * (1 - progress * 0.4);
        if (r <= 0.15 || alpha <= 0.01) continue;

        ctx.fillStyle = `hsla(${p.hue + 6}, 100%, 58%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (reducedMotion) {
      drawFrame(0);
      return () => {
        parent?.removeEventListener('pointerenter', onEnter);
        parent?.removeEventListener('pointerleave', onLeave);
      };
    }

    function loop(now: number) {
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      parent?.removeEventListener('pointerenter', onEnter);
      parent?.removeEventListener('pointerleave', onLeave);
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
