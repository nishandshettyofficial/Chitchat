'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Eraser, PenTool, Trash2, Undo2 } from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeToggle';
import type { DoodleStroke } from '@/lib/types';

const PALETTE = ['#f8fafc', '#0f172a', '#ef4444', '#f59e0b', '#38bdf8', '#a855f7'];

const SIZES: { label: string; value: number }[] = [
  { label: 'Thin', value: 2 },
  { label: 'Med', value: 5 },
  { label: 'Bold', value: 9 },
];

interface DoodleTabProps {
  strokes: DoodleStroke[];
  onStroke: (stroke: DoodleStroke) => void;
  onUndo: () => void;
  onClear: () => void;
}

export function DoodleTab({ strokes, onStroke, onUndo, onClear }: DoodleTabProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(() => (theme === 'light' ? PALETTE[1] : PALETTE[0]));
  const [width, setWidth] = useState(SIZES[1].value);
  const [isEraser, setIsEraser] = useState(false);
  const drawingRef = useRef(false);
  const currentPointsRef = useRef<number[]>([]);

  useEffect(() => {
    setColor((prev) => {
      if (theme === 'light' && prev === PALETTE[0]) return PALETTE[1];
      if (theme === 'dark' && prev === PALETTE[1]) return PALETTE[0];
      return prev;
    });
  }, [theme]);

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
      ctx.save();
      ctx.globalCompositeOperation = stroke.isEraser ? 'destination-out' : 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0], stroke.points[1]);
      for (let i = 2; i < stroke.points.length; i += 2) {
        ctx.lineTo(stroke.points[i], stroke.points[i + 1]);
      }
      ctx.stroke();
      ctx.restore();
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
    e.currentTarget.setPointerCapture?.(e.pointerId);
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

    ctx.save();
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = isEraser ? width * 2.5 : width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();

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
        width: isEraser ? width * 2.5 : width,
        isEraser,
      });
    }
    currentPointsRef.current = [];
  }

  function handleSavePng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    if (!exportCtx) return;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    exportCtx.fillStyle = isLight ? '#ffffff' : '#0d0f13';
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportCtx.drawImage(canvas, 0, 0);

    const url = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `chitzi-doodle-${Date.now()}.png`;
    link.click();
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3 px-4 py-4 sm:px-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Pen / Eraser toggle */}
          <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setIsEraser(false)}
              aria-label="Pen tool"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                !isEraser
                  ? 'bg-[var(--text-primary)] text-[var(--bg-ground)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <PenTool className="h-3 w-3" />
              Pen
            </button>
            <button
              type="button"
              onClick={() => setIsEraser(true)}
              aria-label="Eraser tool"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                isEraser
                  ? 'bg-[var(--text-primary)] text-[var(--bg-ground)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Eraser className="h-3 w-3" />
              Eraser
            </button>
          </div>

          {/* Color swatches */}
          <div className="flex items-center gap-1.5 px-1">
            {PALETTE.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => {
                  setColor(swatch);
                  setIsEraser(false);
                }}
                aria-label={`Color ${swatch}`}
                className={`h-6 w-6 rounded-full border transition-transform ${
                  !isEraser && color === swatch
                    ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--border-strong)]'
                    : 'border-[var(--border-subtle)]'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>

          {/* Stroke width */}
          <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setWidth(s.value)}
                className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                  width === s.value
                    ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={strokes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleSavePng}
            disabled={strokes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={strokes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80">
        <canvas
          ref={canvasRef}
          width={1200}
          height={720}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-full w-full touch-none cursor-crosshair"
        />
      </div>
    </div>
  );
}
