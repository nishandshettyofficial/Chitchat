'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, Lock } from 'lucide-react';
import { CardNav } from '@/components/ui/CardNav';
import { InfoFlashcards } from '@/components/ui/InfoFlashcards';
import { LandingSeoSections } from '@/components/ui/LandingSeoSections';
import { SideRays } from '@/components/ui/SideRays';
import { useTheme } from '@/components/ui/ThemeToggle';
import { deriveRoomKeyFromCode } from '@/lib/crypto';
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
  const [joinCode, setJoinCode] = useState('');
  const [activeCard, setActiveCard] = useState(0);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleJoinCodeChange(raw: string) {
    setError(null);
    const digits = raw.replace(/\D/g, '').slice(0, 6);
    setJoinCode(digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits);
  }

  async function createWithOptions(selectedTtl: RoomTtlMinutes) {
    setError(null);
    setCreating(true);
    try {
      const resp = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttlMinutes: selectedTtl }),
      });
      const res = (await resp.json()) as {
        ok: boolean;
        code?: string;
        hostToken?: string;
        expiresAt?: number;
        error?: string;
      };
      setCreating(false);
      if (!res?.ok || !res.code) {
        setError(res?.error ?? 'Could not create room');
        return;
      }
      if (res.hostToken) {
        try {
          sessionStorage.setItem(`chitzi-host-${res.code}`, res.hostToken);
          if (res.expiresAt) {
            sessionStorage.setItem(
              `chitzi-meta-${res.code}`,
              JSON.stringify({ expiresAt: res.expiresAt, hostToken: res.hostToken })
            );
          }
        } catch {}
      }
      const key = await deriveRoomKeyFromCode(res.code);
      try {
        sessionStorage.setItem(`chitzi-key-${res.code}`, key);
      } catch {}
      router.push(`/room/${res.code}#k=${key}`);
    } catch {
      setCreating(false);
      setError('Failed to create room');
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (joinCode.replace(/\D/g, '').length !== 6) {
      setError('Enter all 6 digits of the room code');
      return;
    }
    setError(null);
    setJoining(true);
    try {
      const resp = await fetch(`/api/rooms/${encodeURIComponent(joinCode)}`);
      const res = (await resp.json()) as { ok: boolean; error?: string };
      setJoining(false);
      if (!res.ok) {
        setError(res.error ?? 'Room not found or expired');
        return;
      }
      router.push(`/room/${joinCode}`);
    } catch {
      setJoining(false);
      setError('Could not check room availability');
    }
  }

  return (
    <div className="relative overflow-x-hidden">
      {theme === 'dark' && <SideRays />}

      {/* Above-the-fold Hero */}
      <div className="relative flex min-h-dvh flex-col justify-between">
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

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Lock className="h-3.5 w-3.5" />
                  End-to-end encrypted
                </span>
              </div>

              <button
                type="button"
                onClick={() => createWithOptions(ttl)}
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
                  inputMode="numeric"
                  value={joinCode}
                  onChange={(e) => handleJoinCodeChange(e.target.value)}
                  placeholder="Enter 6-digit code (e.g. 482-917)"
                  maxLength={7}
                  aria-label="Room code"
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-base font-medium tabular-nums text-[var(--text-primary)] placeholder:font-normal placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
                />

                <button
                  type="submit"
                  disabled={joining}
                  aria-label="Join room"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--text-primary)] hover:text-[var(--bg-ground)] disabled:opacity-50"
                >
                  {joining ? 'Checking...' : 'Join Now'}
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
            <p className="text-xs font-medium text-[var(--text-primary)]">No accounts or sign up</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Choose your display name and avatar before entering.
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
              Burn-after-read timers, auto-expiry, and instant host burn.
            </p>
          </div>
        </div>
      </footer>
      </div>

      {/* Below-the-fold SEO Content */}
      <LandingSeoSections />
    </div>
  );
}
