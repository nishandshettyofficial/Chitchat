'use client';

import { useEffect, useRef } from 'react';

interface PatternWavesProps {
  spacing?: number;
  speed?: number;
  cursorRadius?: number;
  cursorStrength?: number;
}

export function PatternWaves({
  spacing = 22,
  speed = 0.012,
  cursorRadius = 180,
  cursorStrength = 1.15,
}: PatternWavesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;

    const pointer = { x: -9999, y: -9999, active: false };

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function drawFrame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;
      const offsetX = (width - (cols - 1) * spacing) * 0.5;
      const offsetY = (height - (rows - 1) * spacing) * 0.5;

      for (let row = 0; row < rows; row++) {
        const baseY = offsetY + row * spacing;
        for (let col = 0; col < cols; col++) {
          const baseX = offsetX + col * spacing;

          // Silk-like layered wave field
          const w1 = Math.sin(baseX * 0.0085 + time * 1.1 + Math.cos(baseY * 0.007 - time * 0.6));
          const w2 = Math.cos(baseY * 0.009 - time * 0.8 + baseX * 0.004);
          const elevation = (w1 + w2) * 0.5; // -1 .. 1

          // Directional lighting (top-left light angle)
          const light = Math.max(0, Math.min(1, 0.5 + elevation * 0.5));

          // Cursor ripple
          let ripple = 0;
          let dx = 0;
          let dy = 0;
          if (pointer.active) {
            dx = baseX - pointer.x;
            dy = baseY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < cursorRadius) {
              const falloff = 1 - dist / cursorRadius;
              ripple = Math.sin(dist * 0.045 - time * 3.5) * falloff * cursorStrength;
            }
          }

          const shiftX = elevation * 3.2 + (ripple * dx) * 0.03;
          const shiftY = Math.sin(baseX * 0.01 + time) * 2.4 + (ripple * dy) * 0.03;
          const x = baseX + shiftX;
          const y = baseY + shiftY;

          // Mark radius scales smoothly with wave crest + cursor ripple
          const radius = Math.max(0.8, 1.1 + light * 1.65 + Math.max(0, ripple) * 1.2);

          // Warm charcoal ink on #faf9f6, shifting slightly toward #ff5600 on cursor crest
          const alpha = 0.07 + light * 0.14 + Math.max(0, ripple) * 0.16;
          if (ripple > 0.25) {
            ctx.fillStyle = `rgba(255, 86, 0, ${Math.min(0.38, alpha)})`;
          } else {
            ctx.fillStyle = `rgba(17, 17, 17, ${Math.min(0.24, alpha)})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function loop() {
      time += speed;
      drawFrame();
      rafId = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    if (reducedMotion) {
      drawFrame();
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [spacing, speed, cursorRadius, cursorStrength]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
