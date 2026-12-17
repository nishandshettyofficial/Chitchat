'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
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

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Create a room',
    description:
      'Choose how long the room stays open (15 min, 1 hour, or 24 hours) and get a unique 6-character code.',
  },
  {
    step: '2',
    title: 'Share the code or link',
    description:
      'Send the code or QR link to anyone. They join right away with a random nickname—no sign-up or real names.',
  },
  {
    step: '3',
    title: 'Chat, poll, Q&A, or doodle',
    description:
      'Use self-destructing messages, anonymous Q&A, live polls, or the shared canvas. When it expires or you click Nuke, everything is wiped.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [ttl, setTtl] = useState<RoomTtlMinutes>(60);
  const [e2ee, setE2ee] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createWithOptions(selectedTtl: RoomTtlMinutes, selectedE2ee: boolean) {
    setError(null);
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
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) {
      setError('Enter a room code to join');
      return;
    }
    setError(null);
    router.push(`/room/${cleaned}`);
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[var(--bg-ground)]">
      {theme === 'dark' && <SideRays />}

      {/* Top-left wordmark doubles as stealth Day/Dark toggle */}
      <header className="relative z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="cursor-pointer bg-transparent p-0 text-[15px] font-semibold text-[var(--text-primary)] focus:outline-none"
          >
            ChitChat
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-10">
        <div className="grid w-full items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left column: Headline + Command Dock */}
          <section className="space-y-7 lg:col-span-6">
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.08]">
                Private rooms with a code.
              </h1>
              <p className="max-w-lg text-[15px] leading-relaxed text-[var(--text-secondary)]">
                Create a temporary room, share the code or link, and talk freely without signing up or leaving any history behind.
              </p>
            </div>

            <div className="apple-glass-elevated overflow-hidden rounded-xl">
              <div className="grid grid-cols-2 border-b border-[var(--border-subtle)] bg-[var(--bg-ground)]/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-medium transition-colors duration-150 ${
                    mode === 'create'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  New Room
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    setError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-medium transition-colors duration-150 ${
                    mode === 'join'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  Join with Code
                </button>
              </div>

              {mode === 'create' ? (
                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)]/50 p-1">
                      {TTL_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTtl(opt.value)}
                          className={`rounded-md px-2.5 py-1 text-xs transition-colors duration-150 ${
                            ttl === opt.value
                              ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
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
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors duration-150 ${
                        e2ee
                          ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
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
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-3 text-sm font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                  >
                    <span>{creating ? 'Creating room...' : 'Create Room'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleJoinRoom} className="p-5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Enter code (e.g. X9K-42M)"
                      maxLength={10}
                      autoFocus
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)]/60 px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Join room"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90"
                    >
                      Enter
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {error && (
                <p className="px-5 pb-4 text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}
            </div>
          </section>

          {/* Right column: Simple 3-step How It Works */}
          <section className="lg:col-span-6 lg:pt-2">
            <h2 className="mb-3 text-xs font-medium text-[var(--text-muted)]">
              How it works
            </h2>

            <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-sm">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="flex items-start gap-4 p-4">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-ground)]/60 text-xs font-medium text-[var(--text-primary)]">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* Clean Bottom Strip */}
      <footer className="relative z-10 border-t border-[var(--border-subtle)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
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
