'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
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
  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slotRefs = useRef<(HTMLInputElement | null)[]>([]);

  const joinCode = codeChars.every((c) => c.length === 1)
    ? `${codeChars.slice(0, 3).join('')}-${codeChars.slice(3).join('')}`
    : '';

  function focusJoinInput() {
    slotRefs.current[0]?.focus();
  }

  function handleSlotChange(index: number, value: string) {
    setError(null);
    const cleaned = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!cleaned) {
      setCodeChars((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, i) => {
        next[i] = ch;
      });
      setCodeChars(next);
      slotRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    setCodeChars((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) {
      slotRefs.current[index + 1]?.focus();
    }
  }

  function handleSlotKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !codeChars[index] && index > 0) {
      slotRefs.current[index - 1]?.focus();
    }
    if (e.key === 'Enter' && joinCode) {
      router.push(`/room/${joinCode}`);
    }
  }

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
    if (!joinCode) {
      setError('Enter all 6 characters of the room code');
      return;
    }
    setError(null);
    router.push(`/room/${joinCode}`);
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden">
      {theme === 'dark' && <SideRays />}

      <CardNav
        onToggleTheme={toggleTheme}
        onQuickCreate={(selectedTtl) => createWithOptions(selectedTtl, e2ee)}
        onSwitchToCreate={() => createWithOptions(ttl, e2ee)}
        onSwitchToJoin={focusJoinInput}
        creating={creating}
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
                Create a temporary room, share the code or link, and talk freely without signing up or leaving any history behind.
              </p>
            </div>

            {/* Create Room — clean open layout */}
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
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors duration-150 ${
                    e2ee
                      ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-3.5 text-sm font-medium text-[var(--bg-ground)] transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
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

            {/* Join Now — unique 6-slot code bar */}
            <form onSubmit={handleJoinRoom} className="space-y-2.5">
              <div className="liquid-glass flex flex-wrap items-center justify-between gap-2 rounded-2xl p-2.5">
                <div className="flex items-center gap-1.5">
                  {codeChars.map((char, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        id={idx === 0 ? 'join-code-input' : undefined}
                        ref={(el) => {
                          slotRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="text"
                        aria-label={`Room code character ${idx + 1}`}
                        value={char}
                        onChange={(e) => handleSlotChange(idx, e.target.value)}
                        onKeyDown={(e) => handleSlotKeyDown(idx, e)}
                        maxLength={6}
                        placeholder="·"
                        className="font-mono h-10 w-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-center text-sm font-semibold uppercase text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:w-9"
                      />
                      {idx === 2 && (
                        <span className="text-xs text-[var(--text-muted)] select-none">-</span>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  aria-label="Join room"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--text-primary)] hover:text-[var(--bg-ground)] sm:flex-initial"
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
            <InfoFlashcards />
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
