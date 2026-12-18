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

const FLAME_PATH_D =
  'M12.4 2.2c.6 2.8 4.6 5.2 4.6 9.8a5.5 5.5 0 1 1-11 0c0-2.3 1.1-4.5 2.6-6.2.4 1.6 1.6 2.5 2.8 2.7-.5-2.1 0-4.3 1-6.3Z';

/**
 * Crisp flame logo silhouette filled with a 60fps HiDPI particle fire
 * simulation in rich fiery orange, crimson, and warm amber tones.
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

    const scale = px / 24;
    const flamePath = new Path2D(FLAME_PATH_D);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles: EmberParticle[] = [];
    let rafId = 0;

    function spawnParticle(isSpark = false): EmberParticle {
      const cx = px * 0.48;
      const spread = isSpark ? px * 0.2 : px * 0.22;
      return {
        x: cx + (Math.random() - 0.5) * spread,
        y: isSpark ? px * (0.26 + Math.random() * 0.2) : px * (0.78 + Math.random() * 0.1),
        vx: (Math.random() - 0.5) * px * (isSpark ? 0.014 : 0.009),
        vy: -px * (isSpark ? 0.018 + Math.random() * 0.016 : 0.016 + Math.random() * 0.016),
        radius: isSpark ? px * (0.024 + Math.random() * 0.022) : px * (0.12 + Math.random() * 0.1),
        life: 0,
        maxLife: isSpark ? 24 + Math.random() * 20 : 20 + Math.random() * 14,
        hue: isSpark ? 24 + Math.random() * 14 : 10 + Math.random() * 22,
        isSpark,
      };
    }

    for (let i = 0; i < 26; i++) {
      const p = spawnParticle(i % 6 === 0);
      p.life = Math.random() * p.maxLife;
      particles.push(p);
    }

    function drawFrame(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, px, px);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          p.life += 1;
          const sway = Math.sin(t * 0.018 + i * 1.4) * px * 0.005;
          p.x += p.vx + sway;
          p.y += p.vy;
          if (p.life >= p.maxLife) {
            particles[i] = spawnParticle(p.isSpark);
          }
        }
      }

      // 1. Clipped volumetric live fire inside the exact flame logo silhouette
      ctx.save();
      ctx.scale(scale, scale);
      ctx.clip(flamePath);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Rich deep-red to fiery-orange base gradient
      const baseGrad = ctx.createLinearGradient(0, px * 0.92, 0, px * 0.1);
      baseGrad.addColorStop(0, '#c81e00');
      baseGrad.addColorStop(0.5, '#ff4d00');
      baseGrad.addColorStop(1, '#ff981a');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, px, px);

      // Dancing orange/amber flame tongues (source-over prevents white saturation)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.isSpark) continue;
        const progress = p.life / p.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.62;
        const r = p.radius * (1 - progress * 0.5);
        if (r <= 0.2 || alpha <= 0.01) continue;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
        const hue = Math.round(34 - progress * 26); // amber (34) -> deep red-orange (8)
        const lightness = Math.round(56 - progress * 14);
        grad.addColorStop(0, `hsla(${hue + 6}, 100%, ${lightness + 6}%, ${alpha})`);
        grad.addColorStop(0.5, `hsla(${hue}, 100%, ${lightness}%, ${alpha * 0.8})`);
        grad.addColorStop(1, `hsla(${Math.max(2, hue - 6)}, 100%, 38%, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - r * 0.2, r * 1.15, r * 1.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm golden-amber inner core (no whiteout)
      const pulse = 1 + Math.sin(t * 0.02) * 0.08;
      const coreGrad = ctx.createRadialGradient(
        px * 0.48,
        px * 0.68,
        0,
        px * 0.48,
        px * 0.66,
        px * 0.24 * pulse
      );
      coreGrad.addColorStop(0, 'rgba(255, 208, 72, 0.92)');
      coreGrad.addColorStop(0.55, 'rgba(255, 118, 16, 0.7)');
      coreGrad.addColorStop(1, 'rgba(220, 45, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.ellipse(px * 0.48, px * 0.66, px * 0.14 * pulse, px * 0.24 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 2. Crisp fiery rim around the flame silhouette
      ctx.save();
      ctx.scale(scale, scale);
      ctx.strokeStyle = 'rgba(255, 130, 35, 0.75)';
      ctx.lineWidth = 0.85;
      ctx.lineJoin = 'round';
      ctx.stroke(flamePath);
      ctx.restore();

      // 3. Orange-gold micro-sparks rising off the flame tip
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.isSpark) continue;
        const progress = p.life / p.maxLife;
        const alpha = (1 - progress) * 0.95;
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
