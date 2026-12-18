'use client';

import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { DoodleStroke } from '@/lib/types';

const PALETTE = ['#71717a', '#f4f4f5', '#111111', '#10b981', '#ef4444'];

interface DoodleTabProps {
  strokes: DoodleStroke[];
  onStroke: (stroke: DoodleStroke) => void;
  onClear: () => void;
}

export function DoodleTab({ strokes, onStroke, onClear }: DoodleTabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PALETTE[0]);
  const [width, setWidth] = useState(3);
  const drawingRef = useRef(false);
  const currentPointsRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of strokes) {
      if (stroke.points.length < 4) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0], stroke.points[1]);
      for (let i = 2; i < stroke.points.length; i += 2) {
        ctx.lineTo(stroke.points[i], stroke.points[i + 1]);
      }
      ctx.stroke();
    }
  }, [strokes]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return [(e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY];
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = getPoint(e);
    if (!pt) return;
    drawingRef.current = true;
    currentPointsRef.current = [pt[0], pt[1]];
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getPoint(e);
    if (!ctx || !pt) return;

    const [x, y] = pt;
    const pts = currentPointsRef.current;
    const prevX = pts[pts.length - 2];
    const prevY = pts[pts.length - 1];

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(x, y);
    ctx.stroke();

    pts.push(x, y);
  }

  function handlePointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pts = currentPointsRef.current;
    if (pts.length >= 4) {
      onStroke({
        id: crypto.randomUUID(),
        points: pts,
        color,
        width,
      });
    }
    currentPointsRef.current = [];
  }

  return (
    <div className="space-y-3 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {PALETTE.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              aria-label={`Color ${swatch}`}
              className={`h-6 w-6 rounded-full border-2 transition-transform ${
                color === swatch ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--border-strong)]' : 'border-transparent'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
          <div className="ml-2 flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {[2, 4, 7].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWidth(w)}
                className={`rounded px-2 py-0.5 text-[11px] ${
                  width === w ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {w}px
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Canvas
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <canvas
          ref={canvasRef}
          width={960}
          height={520}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-[420px] w-full touch-none cursor-crosshair"
        />
      </div>
    </div>
  );
}
