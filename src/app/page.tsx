'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Plus } from 'lucide-react';
import { ChitChatStage } from '@/components/stageshow/ChitChatStage';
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
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-12">
      <header className="mb-14 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
          ChitChat
        </span>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          No sign-up · RAM-only
        </span>
      </header>

      <div className="grid items-center gap-12 lg:grid-cols-12">
        {/* Left column: Intercom editorial + crisp 4px controls */}
        <section className="space-y-7 lg:col-span-5">
          <div className="space-y-3">
            <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              Anonymous rooms. Zero trace.
            </h1>
            <p className="text-base text-[var(--text-secondary)]">
              Create a code, share the link, and chat without names.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleCreateRoom}
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition-transform duration-150 hover:scale-[1.01] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Creating...' : 'Create Room'}
            </button>

            <div className="flex items-center justify-between px-0.5 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-1">
                {TTL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTtl(opt.value)}
                    className={`rounded px-2 py-1 font-mono transition-colors duration-150 ${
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
                className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono transition-colors duration-150 ${
                  e2ee
                    ? 'bg-[var(--accent-dim)] font-medium text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Lock className="h-3 w-3" />
                E2EE {e2ee ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              or join
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <form onSubmit={handleJoinRoom} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Room code (e.g. X9K-42M)"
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
          </form>

          {error && (
            <p className="text-xs text-[var(--danger)]" role="alert">
              {error}
            </p>
          )}
        </section>

        {/* Right column: Stageshow Intercom Messenger preview */}
        <section className="lg:col-span-7">
          <ChitChatStage />
        </section>
      </div>
    </main>
  );
}
