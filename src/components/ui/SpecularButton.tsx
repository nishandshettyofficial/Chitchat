'use client';

import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface SpecularButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  accentColor?: string;
}

/**
 * Tactile glass button with a pointer-tracking specular rim highlight
 * inspired by ReactBits SpecularButton. Updates CSS variables directly
 * on pointer move so the rim glide stays 60fps with zero React re-renders.
 */
export function SpecularButton({
  children,
  className = '',
  accentColor = '255, 255, 255',
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...props
}: SpecularButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);

  function updateCoords(e: React.PointerEvent<HTMLButtonElement>) {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--spec-x', `${x.toFixed(1)}%`);
    el.style.setProperty('--spec-y', `${y.toFixed(1)}%`);
  }

  return (
    <button
      ref={btnRef}
      type="button"
      onPointerEnter={(e) => {
        btnRef.current?.style.setProperty('--spec-active', '1');
        updateCoords(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        updateCoords(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        const el = btnRef.current;
        if (el) {
          el.style.setProperty('--spec-active', '0.35');
          el.style.setProperty('--spec-x', '22%');
          el.style.setProperty('--spec-y', '18%');
        }
        onPointerLeave?.(e);
      }}
      style={
        {
          '--spec-x': '22%',
          '--spec-y': '18%',
          '--spec-active': '0.35',
          '--spec-rgb': accentColor,
        } as React.CSSProperties
      }
      className={`specular-btn relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-full px-3.5 text-xs font-medium transition-transform duration-150 active:scale-[0.97] ${className}`}
      {...props}
    >
      <span className="specular-btn-rim pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
      <span className="specular-btn-glow pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}
