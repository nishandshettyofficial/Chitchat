'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Flame, HelpCircle, Lock, MessageSquare } from 'lucide-react';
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

const ROOM_PRESETS: {
  title: string;
  description: string;
  meta: string;
  ttl: RoomTtlMinutes;
  e2ee: boolean;
  icon: typeof Flame;
}[] = [
  {
    title: 'Quick Drop',
    description: 'Short-lived encrypted room for passing links, notes, or sensitive text.',
    meta: '15 min · Encrypted',
    ttl: 15,
    e2ee: true,
    icon: Flame,
  },
  {
    title: 'Group Hangout',
    description: 'Live chat with reactions, polls, icebreakers, and a shared doodle canvas.',
    meta: '1 hour · Encrypted',
    ttl: 60,
    e2ee: true,
    icon: MessageSquare,
  },
  {
    title: 'Anonymous Q&A',
    description: 'Collect honest questions or feedback with live upvoting and no names.',
    meta: '24 hours · Encrypted',
    ttl: 1440,
    e2ee: true,
    icon: HelpCircle,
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

          {/* Right column: 1-Click Room Presets */}
          <section className="lg:col-span-6 lg:pt-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-medium text-[var(--text-muted)]">
                Quick start presets
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Click to launch
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-sm">
              {ROOM_PRESETS.map((preset) => {
                const Icon = preset.icon;
                return (
                  <button
                    key={preset.title}
                    type="button"
                    disabled={creating}
                    onClick={() => createWithOptions(preset.ttl, preset.e2ee)}
                    className="group flex w-full items-start justify-between gap-4 p-4 text-left transition-colors duration-150 hover:bg-[var(--bg-elevated)]/70 disabled:opacity-50"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)]/60 text-[var(--text-secondary)]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[var(--text-primary)]">
                            {preset.title}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            · {preset.meta}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {preset.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
                  </button>
                );
              })}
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
