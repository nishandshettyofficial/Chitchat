'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BarChart3, Flame, Lock, PenTool, ShieldCheck } from 'lucide-react';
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
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [ttl, setTtl] = useState<RoomTtlMinutes>(60);
  const [e2ee, setE2ee] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateRoom() {
    setError(null);
    setCreating(true);
    try {
      const socket = getSocket();
      const key = e2ee ? await generateRoomKey() : null;

      socket.emit(
        'create_room',
        { ttlMinutes: ttl, e2ee },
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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--bg-ground)]">
      {theme === 'dark' && <SideRays />}

      {/* Top-left wordmark doubles as stealth Day/Dark toggle */}
      <header className="relative z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="cursor-pointer bg-transparent p-0 text-[15px] font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
          >
            ChitChat
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 pb-16">
        <section className="space-y-8">
          {/* Editorial Headline */}
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1 text-[11px] text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>RAM-only · Zero accounts</span>
            </div>
            <h1 className="text-4xl font-medium leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              Drop a code. Talk freely.
            </h1>
            <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Private rooms that live in memory only—encrypted in your browser, with burn-after-read messages, polls, Q&amp;A, and a shared canvas.
            </p>
          </div>

          {/* Spotlight Command Dock */}
          <div className="apple-glass-elevated overflow-hidden rounded-xl">
            {/* Segmented Mode Tabs */}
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
                    {e2ee ? 'E2EE On' : 'E2EE Off'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCreateRoom}
                  disabled={creating}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-3 text-sm font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                >
                  <span>{creating ? 'Creating room...' : 'Start Anonymous Room'}</span>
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
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)]/60 px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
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

          {/* Quiet Capability Strip */}
          <div className="grid grid-cols-2 gap-4 pt-2 text-xs text-[var(--text-muted)] sm:grid-cols-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
              <span>Browser E2EE</span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
              <span>Burn timers</span>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
              <span>Polls &amp; Q&amp;A</span>
            </div>
            <div className="flex items-center gap-2">
              <PenTool className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
              <span>Live doodle</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
