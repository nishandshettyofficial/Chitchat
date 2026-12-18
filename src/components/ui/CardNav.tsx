'use client';

import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import type { RoomTtlMinutes } from '@/lib/types';

export interface CardNavAction {
  label: string;
  onClick: () => void;
}

export interface CardNavItem {
  tag: string;
  title: string;
  description: string;
  links: CardNavAction[];
}

interface CardNavProps {
  onToggleTheme: () => void;
  onQuickCreate: (ttl: RoomTtlMinutes) => void;
  onSwitchToCreate: () => void;
  onSwitchToJoin: () => void;
  creating?: boolean;
}

export function CardNav({
  onToggleTheme,
  onQuickCreate,
  onSwitchToCreate,
  onSwitchToJoin,
  creating = false,
}: CardNavProps) {
  const [open, setOpen] = useState(false);

  const cards: CardNavItem[] = [
    {
      tag: '01 · CREATE',
      title: 'Instant Rooms',
      description: 'Start an encrypted temporary room in one click.',
      links: [
        {
          label: '15 min quick drop',
          onClick: () => {
            setOpen(false);
            onQuickCreate(15);
          },
        },
        {
          label: '1 hour hangout',
          onClick: () => {
            setOpen(false);
            onQuickCreate(60);
          },
        },
        {
          label: '24 hour Q&A',
          onClick: () => {
            setOpen(false);
            onQuickCreate(1440);
          },
        },
      ],
    },
    {
      tag: '02 · JOIN',
      title: 'Enter a Code',
      description: 'Jump into any active room with its 6-character code.',
      links: [
        {
          label: 'Join with code',
          onClick: () => {
            setOpen(false);
            onSwitchToJoin();
          },
        },
        {
          label: 'Custom room options',
          onClick: () => {
            setOpen(false);
            onSwitchToCreate();
          },
        },
      ],
    },
    {
      tag: '03 · INSIDE',
      title: 'Room Tools',
      description: 'Everything runs in RAM and disappears on exit.',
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
    <header className="relative z-30 px-4 pt-5 sm:px-6">
      <div className="liquid-glass mx-auto max-w-3xl overflow-hidden rounded-2xl transition-[border-radius] duration-300 ease-out">
        {/* Top Floating Island Bar */}
        <div className="flex h-13 items-center justify-between gap-3 px-3 sm:px-4">
          {/* Left: Menu trigger + stealth ChitChat theme toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              className="flex h-8 w-8 flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 transition-colors duration-150 hover:border-[var(--border-strong)]"
            >
              <span
                className={`block h-[1.5px] w-3.5 bg-[var(--text-primary)] transition-transform duration-200 ease-out ${
                  open ? 'translate-y-[3.75px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[1.5px] w-3.5 bg-[var(--text-primary)] transition-transform duration-200 ease-out ${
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

          {/* Center: Clean inline navigation pills */}
          <nav className="hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)]/40 p-1 sm:flex">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSwitchToCreate();
              }}
              className="rounded-lg px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSwitchToJoin();
              }}
              className="rounded-lg px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Join
            </button>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                open
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              Explore
            </button>
          </nav>

          {/* Right: Crisp E2EE badge + New Room CTA */}
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)]/35 px-2 py-1 text-[11px] text-[var(--text-muted)] md:inline-flex">
              <Lock className="h-3 w-3" />
              E2EE
            </span>
            <button
              type="button"
              disabled={creating}
              onClick={() => onQuickCreate(60)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
            >
              <span>{creating ? 'Creating...' : 'New Room'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Expanding Reflective Card Drawer */}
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
                  className={`reflective-card flex flex-col justify-between rounded-xl p-4 transition-[transform,opacity] duration-300 ease-out ${
                    open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                  }`}
                >
                  <div>
                    <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)]">
                      {card.tag}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-[var(--border-subtle)] pt-2.5">
                    {card.links.map((link) => (
                      <button
                        key={link.label}
                        type="button"
                        onClick={link.onClick}
                        className="group flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]"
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
