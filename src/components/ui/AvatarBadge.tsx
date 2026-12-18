'use client';

import { Dices } from 'lucide-react';

export const AVATAR_IDS = [
  'ghost',
  'cat',
  'fox',
  'alien',
  'bolt',
  'flame',
  'crown',
  'skull',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

const RANDOM_NAMES = [
  'Shadow Lynx',
  'Velvet Owl',
  'Neon Fox',
  'Cipher Cat',
  'Lunar Viper',
  'Drift Raven',
  'Cobalt Wolf',
  'Static Otter',
];

function AvatarSvg({ id, className }: { id: string; className?: string }) {
  switch (id) {
    case 'cat':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M5 9V4l4 3h6l4-3v5a7 7 0 0 1-14 0Z" />
          <circle cx="9.5" cy="12" r="0.8" fill="currentColor" />
          <circle cx="14.5" cy="12" r="0.8" fill="currentColor" />
          <path d="M10.5 15h3" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M4 5l4 4h8l4-4-1 8-7 7-7-7-1-8Z" />
          <circle cx="9.5" cy="12" r="0.8" fill="currentColor" />
          <circle cx="14.5" cy="12" r="0.8" fill="currentColor" />
        </svg>
      );
    case 'alien':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M12 3a7 7 0 0 1 7 7c0 4.5-3.5 9-7 11-3.5-2-7-6.5-7-11a7 7 0 0 1 7-7Z" />
          <path d="M8.5 11.5l2 1" />
          <path d="M15.5 11.5l-2 1" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7Z" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M12 3c2 3 5 5.5 5 9.5a5 5 0 1 1-10 0c0-2.2 1.2-4.2 2.5-5.8.5 1.4 1.5 2.1 2.5 2.3-0.5-2 0-4.2 0-6Z" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M4 17l-1-9 5 4 4-6 4 6 5-4-1 9H4Z" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'skull':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.3 4.5 3 5.5V19h8v-3.5c1.7-1 3-3 3-5.5a7 7 0 0 0-7-7Z" />
          <circle cx="9.5" cy="11" r="1" fill="currentColor" />
          <circle cx="14.5" cy="11" r="1" fill="currentColor" />
        </svg>
      );
    case 'ghost':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M5 19V10a7 7 0 0 1 14 0v9l-2.5-2-2.5 2-2-2-2 2-2.5-2L5 19Z" />
          <circle cx="9.5" cy="10.5" r="0.8" fill="currentColor" />
          <circle cx="14.5" cy="10.5" r="0.8" fill="currentColor" />
        </svg>
      );
  }
}

interface AvatarBadgeProps {
  avatar: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarBadge({ avatar, color, size = 'md' }: AvatarBadgeProps) {
  const dims =
    size === 'sm'
      ? 'h-6 w-6'
      : size === 'lg'
      ? 'h-9 w-9'
      : 'h-7 w-7';
  const iconDims =
    size === 'sm'
      ? 'h-3.5 w-3.5'
      : size === 'lg'
      ? 'h-5 w-5'
      : 'h-4 w-4';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] ${dims}`}
      style={color ? { borderColor: color } : undefined}
    >
      <AvatarSvg id={avatar} className={iconDims} />
    </span>
  );
}

interface IdentityPickerProps {
  avatar: AvatarId;
  name: string;
  onChangeAvatar: (avatar: AvatarId) => void;
  onChangeName: (name: string) => void;
}

export function IdentityPicker({
  avatar,
  name,
  onChangeAvatar,
  onChangeName,
}: IdentityPickerProps) {
  function randomize() {
    const nextAvatar = AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)];
    const nextName = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    onChangeAvatar(nextAvatar);
    onChangeName(nextName);
  }

  return (
    <div className="space-y-2.5">
      {/* Compact funky DP logo row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {AVATAR_IDS.map((id) => {
            const active = avatar === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeAvatar(id)}
                aria-label={`Select ${id} avatar`}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-[transform,border-color,background-color] duration-150 ${
                  active
                    ? 'scale-105 border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-ground)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <AvatarSvg id={id} className="h-4 w-4" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={randomize}
          title="Randomize DP and name"
          aria-label="Randomize DP and name"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <Dices className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Custom unique name or emoji input */}
      <div className="liquid-glass flex items-center gap-2.5 rounded-full px-3 py-1.5">
        <AvatarBadge avatar={avatar} size="sm" />
        <input
          type="text"
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="Your name or emoji (optional)"
          maxLength={24}
          aria-label="Your display name or emoji"
          className="min-w-0 flex-1 bg-transparent py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
      </div>
    </div>
  );
}
