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
 * Real-time HiDPI canvas flame & ember simulation.
 * Renders a living multi-layer fire with a white-hot core, dancing orange/red
 * flame tongues, and rising micro-sparks.
 */
export function LiveFire({ size = 20, className = '' }: LiveFireProps) {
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

    function spawnParticle(isSpark = false): EmberParticle {
      const cx = px * 0.5;
      const baseSpread = isSpark ? px * 0.22 : px * 0.16;
      return {
        x: cx + (Math.random() - 0.5) * baseSpread,
        y: px * (0.78 + Math.random() * 0.08),
        vx: (Math.random() - 0.5) * px * (isSpark ? 0.018 : 0.01),
        vy: -px * (isSpark ? 0.022 + Math.random() * 0.02 : 0.014 + Math.random() * 0.014),
        radius: isSpark ? px * (0.025 + Math.random() * 0.025) : px * (0.11 + Math.random() * 0.1),
        life: 0,
        maxLife: isSpark ? 26 + Math.random() * 24 : 22 + Math.random() * 16,
        hue: isSpark ? 34 + Math.random() * 18 : 16 + Math.random() * 26,
        isSpark,
      };
    }

    for (let i = 0; i < 24; i++) {
      const p = spawnParticle(i % 5 === 0);
      p.life = Math.random() * p.maxLife;
      particles.push(p);
    }

    function drawFrame(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, px, px);
      ctx.globalCompositeOperation = 'lighter';

      // Ambient ember glow at the base
      const flicker = Math.sin(t * 0.012) * 0.08 + Math.cos(t * 0.019) * 0.05;
      const baseGlow = ctx.createRadialGradient(
        px * 0.5,
        px * 0.72,
        px * 0.04,
        px * 0.5,
        px * 0.65,
        px * (0.42 + flicker * 0.2)
      );
      baseGlow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
      baseGlow.addColorStop(0.45, 'rgba(255, 85, 20, 0.3)');
      baseGlow.addColorStop(1, 'rgba(255, 40, 0, 0)');
      ctx.fillStyle = baseGlow;
      ctx.fillRect(0, 0, px, px);

      // Update & render flame tongues + sparks
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          p.life += 1;
          const sway = Math.sin(t * 0.015 + i * 1.3) * px * 0.004;
          p.x += p.vx + sway;
          p.y += p.vy;
          if (p.life >= p.maxLife) {
            particles[i] = spawnParticle(p.isSpark);
            continue;
          }
        }

        const progress = p.life / p.maxLife;
        const alpha = p.isSpark
          ? (1 - progress) * 0.95
          : Math.sin(progress * Math.PI) * 0.72;
        const r = p.isSpark ? p.radius * (1 - progress * 0.4) : p.radius * (1 - progress * 0.65);

        if (r <= 0.2 || alpha <= 0.01) continue;

        if (p.isSpark) {
          ctx.fillStyle = `hsla(${p.hue + 14}, 100%, 72%, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Tapered flame puff
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
          const lightness = Math.round(78 - progress * 34);
          const hue = Math.round(44 - progress * 32);
          grad.addColorStop(0, `hsla(${hue + 10}, 100%, ${Math.min(94, lightness + 18)}%, ${alpha})`);
          grad.addColorStop(0.45, `hsla(${hue}, 100%, ${lightness}%, ${alpha * 0.85})`);
          grad.addColorStop(1, `hsla(${Math.max(0, hue - 8)}, 100%, 40%, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - r * 0.25, r * 1.15, r * 1.75, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // White-hot inner core
      const coreGrad = ctx.createRadialGradient(
        px * 0.5,
        px * 0.74,
        0,
        px * 0.5,
        px * 0.7,
        px * 0.24
      );
      coreGrad.addColorStop(0, 'rgba(255, 252, 235, 0.95)');
      coreGrad.addColorStop(0.55, 'rgba(255, 210, 95, 0.65)');
      coreGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.ellipse(px * 0.5, px * 0.7, px * 0.14, px * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';
    }

    if (reducedMotion) {
      drawFrame(0);
      return;
    }

    function loop(now: number) {
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafId);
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
