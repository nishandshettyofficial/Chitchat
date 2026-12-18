'use client';

import { Dices } from 'lucide-react';

export const AVATAR_IDS = [
  'fox',
  'cat',
  'owl',
  'frog',
  'panda',
  'octo',
  'astro',
  'robo',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

const AVATAR_LABELS: Record<AvatarId, string> = {
  fox: 'Cool Fox',
  cat: 'Beat Cat',
  owl: 'Cosmic Owl',
  frog: 'Chill Frog',
  panda: 'Shades Panda',
  octo: 'Funky Octo',
  astro: 'Space Explorer',
  robo: 'Retro Bot',
};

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

function getAvatarSrc(id: string): string {
  const safeId = (AVATAR_IDS as readonly string[]).includes(id) ? id : 'fox';
  return `/avatars/${safeId}.jpg`;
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
      ? 'h-11 w-11'
      : 'h-7 w-7';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] ${dims}`}
      style={color ? { borderColor: color } : undefined}
    >
      <img
        src={getAvatarSrc(avatar)}
        alt=""
        className="h-full w-full object-cover"
        draggable={false}
      />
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
    <div className="space-y-3.5">
      {/* Funky illustrated DP logo grid + randomizer */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          {AVATAR_IDS.map((id) => {
            const active = avatar === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeAvatar(id)}
                title={AVATAR_LABELS[id]}
                aria-label={`Select ${AVATAR_LABELS[id]} avatar`}
                className={`relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 transition-transform duration-150 ${
                  active
                    ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--text-primary)]/25'
                    : 'border-[var(--border-subtle)] opacity-80 hover:scale-105 hover:border-[var(--border-strong)] hover:opacity-100'
                }`}
              >
                <img
                  src={getAvatarSrc(id)}
                  alt={AVATAR_LABELS[id]}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={randomize}
          title="Randomize DP and name"
          aria-label="Randomize DP and name"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <Dices className="h-4 w-4" />
        </button>
      </div>

      {/* Custom unique name or emoji input */}
      <div className="liquid-glass flex items-center gap-2.5 rounded-full px-3 py-1.5">
        <AvatarBadge avatar={avatar} size="sm" />
        <input
          type="text"
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="Enter your name or emoji"
          maxLength={24}
          required
          aria-label="Your display name or emoji"
          className="min-w-0 flex-1 bg-transparent py-1 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
        />
      </div>
    </div>
  );
}
