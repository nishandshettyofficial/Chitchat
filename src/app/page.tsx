'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, Lock } from 'lucide-react';
import { AvatarId, IdentityPicker } from '@/components/ui/AvatarBadge';
import { CardNav } from '@/components/ui/CardNav';
import { InfoFlashcards } from '@/components/ui/InfoFlashcards';
import { SideRays } from '@/components/ui/SideRays';
import { useTheme } from '@/components/ui/ThemeToggle';
import { generateRoomKey } from '@/lib/crypto';
import { getSocket } from '@/lib/socket';
import type { RoomTtlMinutes } from '@/lib/types';

const TTL_OPTIONS: { label: string; value: RoomTtlMinutes }[] = [
  { label: '15 min', value: 15 },
  { label: '1 hour', value: 60 },
  { label: '24 hours', value: 1440 },
];

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [ttl, setTtl] = useState<RoomTtlMinutes>(60);
  const [e2ee, setE2ee] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [activeCard, setActiveCard] = useState(0);
  const [avatar, setAvatar] = useState<AvatarId>('ghost');
  const [alias, setAlias] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function saveProfile() {
    try {
      sessionStorage.setItem(
        'chitchat-profile',
        JSON.stringify({ codename: alias.trim(), avatar })
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function handleJoinCodeChange(raw: string) {
    setError(null);
    const alnum = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
    setJoinCode(alnum.length > 3 ? `${alnum.slice(0, 3)}-${alnum.slice(3)}` : alnum);
  }

  async function createWithOptions(selectedTtl: RoomTtlMinutes, selectedE2ee: boolean) {
    setError(null);
    saveProfile();
    setCreating(true);
    try {
      const socket = getSocket();
      const key = selectedE2ee ? await generateRoomKey() : null;

      socket.emit(
        'create_room',
        { ttlMinutes: selectedTtl, e2ee: selectedE2ee },
        (res: { ok: boolean; code?: string; error?: string }) => {
          setCreating(false);
          if (!res?.ok || !res.code) {
            setError(res?.error ?? 'Could not create room');
            return;
          }
          const target = key ? `/room/${res.code}#k=${key}` : `/room/${res.code}`;
          router.push(target);
        }
      );
    } catch {
      setCreating(false);
      setError('Failed to initialize encryption key');
    }
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode) {
      setError('Enter all 6 characters of the room code');
      return;
    }
    setError(null);
    saveProfile();
    router.push(`/room/${joinCode}`);
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden">
      {theme === 'dark' && <SideRays />}

      <CardNav
        onToggleTheme={toggleTheme}
        onSelectCard={(idx) => setActiveCard(idx)}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-8">
        <div className="grid w-full items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left column: Headline + Command Dock */}
          <section className="space-y-7 lg:col-span-6">
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.08]">
                Private rooms with a code.
              </h1>
              <p className="max-w-lg text-[15px] leading-relaxed text-[var(--text-secondary)]">
                Create a temporary room, share the code, and chat without signing up.
              </p>
            </div>

            {/* Identity picker (shared for Create and Join) */}
            <IdentityPicker
              avatar={avatar}
              name={alias}
              onChangeAvatar={setAvatar}
              onChangeName={setAlias}
            />

            {/* Create Room — signature cobalt accent + clean pill controls */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-1">
                  {TTL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTtl(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs transition-colors duration-150 ${
                        ttl === opt.value
                          ? 'bg-[var(--accent-dim)] font-medium text-[var(--accent)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setE2ee((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors duration-150 ${
                    e2ee
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-dim)] font-medium text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {e2ee ? 'Encrypted' : 'Standard'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => createWithOptions(ttl, e2ee)}
                disabled={creating}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] px-5 py-3 text-sm font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
              >
                <span>{creating ? 'Creating room...' : 'Create Room'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Clean separating line */}
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span className="text-xs text-[var(--text-muted)]">or join with a code</span>
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            {/* Join Now — clean auto-formatting Liquid Glass pill */}
            <form onSubmit={handleJoinRoom} className="space-y-2.5">
              <div className="liquid-glass flex items-center gap-2 rounded-full p-1.5 pl-4">
                <KeyRound className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <input
                  id="join-code-input"
                  type="text"
                  value={joinCode}
                  onChange={(e) => handleJoinCodeChange(e.target.value)}
                  placeholder="Enter room code (e.g. X9K-42M)"
                  maxLength={7}
                  aria-label="Room code"
                  className="font-mono min-w-0 flex-1 bg-transparent py-1.5 text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:outline-none"
                />

                <button
                  type="submit"
                  aria-label="Join room"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--text-primary)] hover:text-[var(--bg-ground)]"
                >
                  Join Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {error && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}
            </form>
          </section>

          {/* Right column: Floating Reflective Card Fan */}
          <section className="lg:col-span-6">
            <InfoFlashcards activeIndex={activeCard} onChangeIndex={setActiveCard} />
          </section>
        </div>
      </main>

      {/* Liquid Glass Bottom Strip */}
      <footer className="relative z-10 px-6 pb-6">
        <div className="liquid-glass mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[var(--border-subtle)] rounded-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-[var(--text-primary)]">No accounts or names</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Everyone gets an anonymous codename on join.
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-[var(--text-primary)]">Encrypted in your browser</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Keys stay in the URL fragment and never reach the server.
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-[var(--text-primary)]">Wiped from memory</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Burn-after-read timers, auto-expiry, and instant host nuke.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
