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
    badge: 'IDENTITY',
    title: 'Anonymous codenames',
    description:
      'Everyone who joins receives a random codename and color—no sign-up, no email, and no phone number.',
    detail: 'Only your room code or invite link connects you.',
  },
  {
    step: '02',
    badge: 'SELF-DESTRUCT',
    title: 'Burn timers & Nuke',
    description:
      'Set individual messages to auto-burn in 10s or 30s, or hit Nuke as host to erase the room for everyone.',
    detail: 'Everything lives in server RAM only—nothing touches disk.',
  },
  {
    step: '03',
    badge: 'INSIDE A ROOM',
    title: 'Chat, Q&A, polls & doodle',
    description:
      'Switch cleanly between live encrypted chat, upvoted anonymous Q&A, instant polls, and a shared canvas.',
    detail: 'Built-in Privacy Blur hides the screen when you switch tabs.',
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

interface InfoFlashcardsProps {
  activeIndex: number;
  onChangeIndex: (index: number) => void;
}

export function InfoFlashcards({ activeIndex, onChangeIndex }: InfoFlashcardsProps) {
  const [tilt, setTilt] = useState<TiltState>(DEFAULT_TILT);

  function nextCard() {
    onChangeIndex((activeIndex + 1) % CARDS.length);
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
            onClick={() => (isCenter ? nextCard() : onChangeIndex(index))}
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
                  {card.badge}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {card.step}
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
