'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';

interface CardNavProps {
  onToggleTheme: () => void;
  onSelectCard: (index: number) => void;
}

const MENU_CARDS = [
  {
    tag: '01 · PRIVACY',
    title: 'Browser-Only Keys',
    description:
      'AES-GCM encryption keys stay inside your URL #fragment and never reach the server.',
  },
  {
    tag: '02 · EPHEMERAL',
    title: 'Zero Database',
    description:
      'Messages, Q&A, polls, and doodles live strictly in server RAM until expiry or Nuke.',
  },
  {
    tag: '03 · TOOLS',
    title: 'Built for Groups',
    description:
      'Switch between live chat, upvoted Q&A, instant polls, and a shared doodle canvas.',
  },
];

export function CardNav({ onToggleTheme, onSelectCard }: CardNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-30 px-4 pt-5 sm:px-6">
      <div className="relative mx-auto max-w-3xl">
        {/* Liquid Glass Capsule Bar — clean, zero duplicate Create/Join buttons */}
        <div className="liquid-glass flex h-12 items-center justify-between gap-3 rounded-full px-2.5 sm:px-3.5">
          {/* Left: Menu trigger + stealth ChitChat theme toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-label={open ? 'Close overview' : 'Open overview'}
              className="flex h-7 w-7 flex-col items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 transition-colors duration-150 hover:border-[var(--border-strong)]"
            >
              <span
                className={`block h-[1.5px] w-3.5 bg-[var(--text-primary)] transition-transform duration-150 ease-out ${
                  open ? 'translate-y-[3.75px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[1.5px] w-3.5 bg-[var(--text-primary)] transition-transform duration-150 ease-out ${
                  open ? '-translate-y-[3.75px] -rotate-45' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="cursor-pointer bg-transparent px-1 text-[15px] font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
            >
              ChitChat
            </button>
          </div>

          {/* Center: Meaningful section jumps to the Reflective Cards */}
          <nav className="hidden items-center gap-1 sm:flex">
            {[
              { label: 'Identity', idx: 0 },
              { label: 'Self-Destruct', idx: 1 },
              { label: 'Room Tools', idx: 2 },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSelectCard(item.idx);
                }}
                className="rounded-full px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Quiet E2EE signal */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <Lock className="h-3 w-3 text-[var(--accent)]" />
            <span>Zero-Trace</span>
          </div>
        </div>

        {/* GPU-only transform + opacity dropdown drawer */}
        <div
          aria-hidden={!open}
          className={`apple-glass-elevated absolute top-full right-0 left-0 mt-2 origin-top rounded-2xl p-3 transition-[transform,opacity] duration-180 ease-out ${
            open
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none -translate-y-2 scale-[0.98] opacity-0'
          }`}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {MENU_CARDS.map((card, idx) => (
              <button
                key={card.title}
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  setOpen(false);
                  onSelectCard(idx);
                }}
                className="reflective-card flex flex-col justify-between rounded-xl p-4 text-left transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {card.tag}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {card.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
