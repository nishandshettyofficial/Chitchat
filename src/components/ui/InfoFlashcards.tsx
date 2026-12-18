'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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

  function prevCard() {
    setActiveIndex((prev) => (prev - 1 + CARDS.length) % CARDS.length);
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
    <div className="w-full select-none">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          How it works
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevCard}
            aria-label="Previous card"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 text-xs text-[var(--text-muted)]">
            {activeIndex + 1} / {CARDS.length}
          </span>
          <button
            type="button"
            onClick={nextCard}
            aria-label="Next card"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Playing-Card Fan Slider */}
      <div className="relative flex h-[286px] w-full items-center justify-center overflow-visible">
        {CARDS.map((card, index) => {
          // Relative slot: -1 (left), 0 (center popped), +1 (right)
          let rel = index - activeIndex;
          if (rel > 1) rel -= CARDS.length;
          if (rel < -1) rel += CARDS.length;

          const isCenter = rel === 0;
          const baseTransform =
            rel === 0
              ? 'translateX(0px) translateY(-14px) rotate(0deg) scale(1.03)'
              : rel === -1
              ? 'translateX(-110px) translateY(14px) rotate(-7deg) scale(0.92)'
              : 'translateX(110px) translateY(14px) rotate(7deg) scale(0.92)';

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
              className={`reflective-card group absolute flex h-[240px] w-[260px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition-[transform,opacity,box-shadow] duration-300 ease-out sm:w-[290px] ${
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
    </div>
  );
}
