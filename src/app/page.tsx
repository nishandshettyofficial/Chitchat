'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Plus } from 'lucide-react';
import { ChitChatStage } from '@/components/stageshow/ChitChatStage';
import { SideRays } from '@/components/ui/SideRays';
import { ThemeToggle, useTheme } from '@/components/ui/ThemeToggle';
import { generateRoomKey } from '@/lib/crypto';
import { getSocket } from '@/lib/socket';
import type { RoomTtlMinutes } from '@/lib/types';

const TTL_OPTIONS: { label: string; value: RoomTtlMinutes }[] = [
  { label: '15m', value: 15 },
  { label: '1h', value: 60 },
  { label: '24h', value: 1440 },
];

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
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

      <header className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-ground)]/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            ChitChat
          </span>
          <div className="flex items-center gap-4">
            <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
              In-memory · No sign-up
            </span>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-12">
        <div className="grid w-full items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left column: Refined typography and clean action placement */}
          <section className="space-y-8 lg:col-span-5">
            <div className="space-y-3">
              <h1 className="text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[44px]">
                Anonymous rooms, zero trace.
              </h1>
              <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                Spin up a private room code, share the link, and talk freely without names or history.
              </p>
            </div>

            <div className="space-y-6">
              {/* Primary Create action + inline options */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  disabled={creating}
                  className="flex w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-4 py-3 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {creating ? 'Creating room...' : 'Create a room'}
                </button>

                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <div className="flex items-center gap-1">
                    <span className="mr-1 text-[var(--text-muted)]">Expires:</span>
                    {TTL_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTtl(opt.value)}
                        className={`rounded px-2 py-0.5 font-mono transition-colors duration-150 ${
                          ttl === opt.value
                            ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                            : 'hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setE2ee((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors duration-150 ${
                      e2ee
                        ? 'bg-[var(--accent-dim)] font-medium text-[var(--accent)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    {e2ee ? 'Encrypted' : 'Standard'}
                  </button>
                </div>
              </div>

              {/* Join existing room */}
              <form onSubmit={handleJoinRoom} className="space-y-2 border-t border-[var(--border-subtle)] pt-5">
                <label
                  htmlFor="join-code-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Have a room code?
                </label>
                <div className="flex gap-2">
                  <input
                    id="join-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="X9K-42M"
                    maxLength={10}
                    className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Join room"
                    className="inline-flex items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)]"
                  >
                    Join
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {error && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}
            </div>
          </section>

          {/* Right column: Cleanly framed product preview */}
          <section className="lg:col-span-7">
            <ChitChatStage />
          </section>
        </div>
      </main>
    </div>
  );
}
