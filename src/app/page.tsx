'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Plus, ShieldCheck } from 'lucide-react';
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
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-14">
      <header className="mb-12 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-xs font-bold text-black">
            CC
          </div>
          <span className="text-base font-semibold tracking-tight">ChitChat</span>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          RAM-only · Zero accounts
        </span>
      </header>

      <div className="grid items-center gap-12 lg:grid-cols-12">
        {/* Left column: Clear actions */}
        <section className="space-y-8 lg:col-span-5">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Anonymous rooms that leave no trace.
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Spin up a temporary room with a unique code. No sign-up, no real names,
              end-to-end encrypted in your browser, with burn-after-read messages, live Q&amp;A,
              polls, and a shared doodle pad.
            </p>
          </div>

          {/* Create room controls */}
          <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Room lifespan
              </span>
              <div className="flex gap-1 rounded-lg bg-[var(--bg-ground)] p-1">
                {TTL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTtl(opt.value)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                      ttl === opt.value
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Client-side E2EE (key in URL #hash)</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={e2ee}
                onClick={() => setE2ee((prev) => !prev)}
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  e2ee ? 'bg-[var(--accent)]' : 'bg-[var(--bg-elevated)]'
                }`}
              >
                <span
                  className={`block h-3.5 w-3.5 translate-y-0.5 rounded-full bg-black transition-transform ${
                    e2ee ? 'translate-x-5' : 'translate-x-0.5 bg-white/70'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleCreateRoom}
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Creating room...' : 'Create Anonymous Room'}
            </button>
          </div>

          {/* Join existing room */}
          <form onSubmit={handleJoinRoom} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter room code (e.g. X9K-42M)"
              maxLength={10}
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-white/25"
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

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              No database
            </span>
            <span>·</span>
            <span>Burn-after-read</span>
            <span>·</span>
            <span>Host Nuke button</span>
          </div>
        </section>

        {/* Right column: Stageshow product preview */}
        <section className="lg:col-span-7">
          <ChitChatStage />
        </section>
      </div>
    </main>
  );
}
