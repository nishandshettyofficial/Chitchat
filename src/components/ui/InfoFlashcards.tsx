'use client';

import { useState } from 'react';

interface FlashcardItem {
  step: string;
  badge: string;
  title: string;
  description: string;
  detail: string;
}

const CARDS: FlashcardItem[] = [
  {
    step: '01',
    badge: 'CREATE',
    title: 'Create a room',
    description:
      'Choose how long the room stays open (15 min, 1 hour, or 24 hours) and generate a unique 6-character code.',
    detail: 'Lives in server memory only—no database, no accounts.',
  },
  {
    step: '02',
    badge: 'SHARE',
    title: 'Share the code or link',
    description:
      'Send the room code or QR link to anyone. They join right away with an auto-assigned nickname.',
    detail: 'When Encryption is on, the key stays inside the URL #fragment.',
  },
  {
    step: '03',
    badge: 'DISAPPEAR',
    title: 'Chat, poll, Q&A, or doodle',
    description:
      'Send self-destructing messages, run live polls, upvote anonymous Q&A, or sketch on the shared canvas.',
    detail: 'Hit Nuke at any time to erase the room for everyone immediately.',
  },
];

interface TiltState {
  rx: number;
  ry: number;
  gx: number;
  gy: number;
  hovering: boolean;
}

const DEFAULT_TILT: TiltState = { rx: 0, ry: 0, gx: 50, gy: 30, hovering: false };

export function InfoFlashcards() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [tilt, setTilt] = useState<TiltState>(DEFAULT_TILT);

  function nextCard() {
    setActiveIndex((prev) => (prev + 1) % CARDS.length);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 12,
      ry: (px - 0.5) * 14,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  }

  return (
    <div className="relative flex h-[296px] w-full items-center justify-center overflow-visible select-none">
      {CARDS.map((card, index) => {
        let rel = index - activeIndex;
        if (rel > 1) rel -= CARDS.length;
        if (rel < -1) rel += CARDS.length;

        const isCenter = rel === 0;
        const baseTransform =
          rel === 0
            ? 'translateX(0px) translateY(-12px) rotate(0deg) scale(1.04)'
            : rel === -1
            ? 'translateX(-118px) translateY(14px) rotate(-7deg) scale(0.92)'
            : 'translateX(118px) translateY(14px) rotate(7deg) scale(0.92)';

        const activeTilt =
          isCenter && tilt.hovering
            ? ` perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
            : '';

        return (
          <button
            key={card.step}
            type="button"
            onClick={() => (isCenter ? nextCard() : setActiveIndex(index))}
            onPointerMove={isCenter ? handlePointerMove : undefined}
            onPointerLeave={isCenter ? () => setTilt(DEFAULT_TILT) : undefined}
            style={{
              transform: `${baseTransform}${activeTilt}`,
              zIndex: isCenter ? 30 : 20,
            }}
            className={`reflective-card group absolute flex h-[248px] w-[264px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-6 text-left transition-[transform,opacity,box-shadow] duration-300 ease-out sm:w-[300px] ${
              isCenter ? 'opacity-100 shadow-2xl' : 'opacity-80 hover:opacity-95'
            }`}
          >
            {/* Dynamic Reflective Glare Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-200"
              style={{
                opacity: isCenter && tilt.hovering ? 1 : 0.45,
                background: `radial-gradient(circle at ${isCenter ? tilt.gx : 30}% ${
                  isCenter ? tilt.gy : 20
                }%, rgba(255, 255, 255, 0.22), transparent 62%)`,
              }}
            />

            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="rounded border border-[var(--border-strong)] bg-[var(--bg-ground)]/45 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--text-primary)]">
                  {card.badge} · {card.step}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isCenter ? 'Active' : 'Select'}
                </span>
              </div>

              <h3 className="pt-1 text-base font-semibold tracking-tight text-[var(--text-primary)]">
                {card.title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {card.description}
              </p>
            </div>

            <p className="relative z-10 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
              {card.detail}
            </p>
          </button>
        );
      })}
    </div>
  );
}
