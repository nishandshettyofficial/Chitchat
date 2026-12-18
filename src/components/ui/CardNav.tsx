'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { RoomTtlMinutes } from '@/lib/types';

export interface CardNavAction {
  label: string;
  onClick: () => void;
}

export interface CardNavItem {
  title: string;
  description: string;
  links: CardNavAction[];
}

interface CardNavProps {
  onToggleTheme: () => void;
  onQuickCreate: (ttl: RoomTtlMinutes) => void;
  onSwitchToJoin: () => void;
  creating?: boolean;
}

export function CardNav({
  onToggleTheme,
  onQuickCreate,
  onSwitchToJoin,
  creating = false,
}: CardNavProps) {
  const [open, setOpen] = useState(false);

  const cards: CardNavItem[] = [
    {
      title: 'Create',
      description: 'Start an encrypted temporary room.',
      links: [
        {
          label: '15 min room',
          onClick: () => {
            setOpen(false);
            onQuickCreate(15);
          },
        },
        {
          label: '1 hour room',
          onClick: () => {
            setOpen(false);
            onQuickCreate(60);
          },
        },
        {
          label: '24 hour room',
          onClick: () => {
            setOpen(false);
            onQuickCreate(1440);
          },
        },
      ],
    },
    {
      title: 'Join',
      description: 'Enter a room with a 6-character code.',
      links: [
        {
          label: 'Enter room code',
          onClick: () => {
            setOpen(false);
            onSwitchToJoin();
          },
        },
      ],
    },
    {
      title: 'Inside a room',
      description: 'What every room includes out of the box.',
      links: [
        {
          label: 'Burn-after-read chat',
          onClick: () => setOpen(false),
        },
        {
          label: 'Anonymous Q&A & Polls',
          onClick: () => setOpen(false),
        },
        {
          label: 'Shared doodle board',
          onClick: () => setOpen(false),
        },
      ],
    },
  ];

  return (
    <header className="relative z-20 px-4 pt-5 sm:px-6">
      <div className="liquid-glass mx-auto max-w-4xl overflow-hidden rounded-2xl transition-[max-height] duration-300 ease-out">
        {/* Top compact bar */}
        <div className="flex h-13 items-center justify-between px-4 sm:px-5">
          {/* Animated 2-line hamburger toggle */}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            className="flex h-8 w-8 flex-col items-center justify-center gap-1.5 rounded-lg transition-colors duration-150 hover:bg-[var(--bg-elevated)]/60"
          >
            <span
              className={`block h-[1.5px] w-4 bg-[var(--text-primary)] transition-transform duration-200 ease-out ${
                open ? 'translate-y-[3.75px] rotate-45' : ''
              }`}
            />
            <span
              className={`block h-[1.5px] w-4 bg-[var(--text-primary)] transition-transform duration-200 ease-out ${
                open ? '-translate-y-[3.75px] -rotate-45' : ''
              }`}
            />
          </button>

          {/* Center wordmark — stealth Day/Dark theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="cursor-pointer bg-transparent p-0 text-[15px] font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
          >
            ChitChat
          </button>

          {/* Right CTA */}
          <button
            type="button"
            disabled={creating}
            onClick={() => onQuickCreate(60)}
            className="rounded-lg bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'New Room'}
          </button>
        </div>

        {/* Expanding Card Grid */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-3 border-t border-[var(--border-subtle)] p-3 sm:grid-cols-3">
              {cards.map((card, idx) => (
                <div
                  key={card.title}
                  style={{ transitionDelay: open ? `${idx * 45}ms` : '0ms' }}
                  className={`flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-4 transition-[transform,opacity] duration-300 ease-out ${
                    open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-1">
                    {card.links.map((link) => (
                      <button
                        key={link.label}
                        type="button"
                        onClick={link.onClick}
                        className="group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
