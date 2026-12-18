'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface FlashcardItem {
  step: string;
  title: string;
  description: string;
  detail: string;
}

const CARDS: FlashcardItem[] = [
  {
    step: '01',
    title: 'Create a room',
    description:
      'Choose how long the room stays open (15 min, 1 hour, or 24 hours) and generate a unique 6-character code.',
    detail: 'Everything lives in server memory only—no database, no accounts.',
  },
  {
    step: '02',
    title: 'Share the code or link',
    description:
      'Send the room code or QR link to anyone. They join right away with an auto-assigned nickname.',
    detail: 'When Encryption is on, the key stays inside the URL #fragment.',
  },
  {
    step: '03',
    title: 'Chat, poll, Q&A, or doodle',
    description:
      'Send self-destructing messages, run live polls, upvote anonymous Q&A, or sketch on the shared canvas.',
    detail: 'Hit Nuke at any time to erase the room for everyone immediately.',
  },
];

export function InfoFlashcards() {
  const [activeIndex, setActiveIndex] = useState(0);

  function nextCard() {
    setActiveIndex((prev) => (prev + 1) % CARDS.length);
  }

  function prevCard() {
    setActiveIndex((prev) => (prev - 1 + CARDS.length) % CARDS.length);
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

      {/* Stacked Floating Flashcards */}
      <div className="relative h-[248px] w-full">
        {CARDS.map((card, index) => {
          const offset = (index - activeIndex + CARDS.length) % CARDS.length;
          const isFront = offset === 0;

          const transformClass =
            offset === 0
              ? 'z-30 translate-y-0 scale-100 opacity-100'
              : offset === 1
              ? 'z-20 translate-y-3.5 scale-[0.96] opacity-75'
              : 'z-10 translate-y-7 scale-[0.92] opacity-45';

          return (
            <button
              key={card.step}
              type="button"
              onClick={nextCard}
              tabIndex={isFront ? 0 : -1}
              aria-hidden={!isFront}
              className={`apple-glass-elevated absolute inset-x-0 top-0 flex h-[216px] w-full flex-col justify-between rounded-xl p-6 text-left transition-[transform,opacity] duration-300 ease-out ${transformClass} ${
                isFront ? 'cursor-pointer' : 'pointer-events-none'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    Step {card.step}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Click to flip
                  </span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  {card.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {card.description}
                </p>
              </div>

              <p className="border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                {card.detail}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
