'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Plus } from 'lucide-react';
import { generateRoomKey } from '@/lib/crypto';
import { getSocket } from '@/lib/socket';
import type { RoomTtlMinutes } from '@/lib/types';

const TTL_OPTIONS: { label: string; value: RoomTtlMinutes }[] = [
  { label: '15M', value: 15 },
  { label: '1H', value: 60 },
  { label: '24H', value: 1440 },
];

export default function HomePage() {
  const router = useRouter();
  const [ttl, setTtl] = useState<RoomTtlMinutes>(60);
  const [e2ee, setE2ee] = useState(true);
  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [creating, setCreating] = useState(false);
  const [lockedCode, setLockedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const fullCode =
    codeChars.every((c) => c.length === 1)
      ? `${codeChars.slice(0, 3).join('')}-${codeChars.slice(3).join('')}`
      : null;

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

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
          if (!res?.ok || !res.code) {
            setCreating(false);
            setError(res?.error ?? 'Could not create room');
            return;
          }
          const raw = res.code.replace('-', '').split('');
          setCodeChars(raw);
          setLockedCode(res.code);

          const target = key ? `/room/${res.code}#k=${key}` : `/room/${res.code}`;
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          setTimeout(() => {
            router.push(target);
          }, reduced ? 0 : 360);
        }
      );
    } catch {
      setCreating(false);
      setError('Failed to initialize encryption key');
    }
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
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setCodeChars((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleSlotKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !codeChars[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'Enter' && fullCode) {
      router.push(`/room/${fullCode}`);
    }
  }

  function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullCode) {
      setError('Enter all 6 characters of the room code.');
      return;
    }
    router.push(`/room/${fullCode}`);
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-ground)] text-[var(--text-primary)]">
      {/* Top 1px Architectural Bar */}
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4 sm:px-10">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span className="font-mono text-xs font-semibold tracking-[0.16em] uppercase">
            ChitChat // 01
          </span>
        </div>
        <span className="font-mono text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
          RAM-Only · Zero Accounts
        </span>
      </header>

      {/* Centerpiece: The Dispatch Instrument */}
      <main className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 py-16 text-center">
        <p className="mb-4 font-mono text-[11px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
          Ephemeral Anonymous Dispatch
        </p>

        <h1 className="max-w-xl text-3xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-5xl">
          Enter a code or mint a room.
        </h1>

        {/* 6-Slot Tactile Code Matrix */}
        <form onSubmit={handleJoinSubmit} className="mt-10 w-full max-w-lg">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {codeChars.map((char, idx) => (
              <div key={idx} className="flex items-center gap-2 sm:gap-3">
                <input
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="text"
                  aria-label={`Room code character ${idx + 1}`}
                  value={char}
                  onChange={(e) => handleSlotChange(idx, e.target.value)}
                  onKeyDown={(e) => handleSlotKeyDown(idx, e)}
                  maxLength={6}
                  placeholder="·"
                  className={`h-14 w-11 rounded border text-center font-mono text-xl font-semibold uppercase transition-colors duration-150 focus:outline-none sm:h-16 sm:w-14 sm:text-2xl ${
                    lockedCode
                      ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)]'
                      : char
                      ? 'border-[var(--text-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--border-strong)] focus:border-[var(--text-primary)]'
                  }`}
                />
                {idx === 2 && (
                  <span className="font-mono text-lg text-[var(--border-strong)] select-none">—</span>
                )}
              </div>
            ))}
          </div>

          {/* Contextual Action Row */}
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {fullCode && !lockedCode ? (
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#111111] px-6 py-3 text-sm font-medium text-white transition-transform duration-150 hover:scale-[1.01] sm:w-auto"
              >
                Enter Room {fullCode}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateRoom}
                disabled={creating}
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition-transform duration-150 hover:scale-[1.01] disabled:opacity-50 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                {lockedCode ? `Opening ${lockedCode}...` : creating ? 'Minting...' : 'Generate New Room'}
              </button>
            )}

            {/* Compact Hardware Toggles */}
            <div className="flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              {TTL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTtl(opt.value)}
                  className={`rounded px-2.5 py-1.5 font-mono text-[11px] transition-colors duration-150 ${
                    ttl === opt.value
                      ? 'bg-[#111111] font-medium text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
              <button
                type="button"
                onClick={() => setE2ee((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 font-mono text-[11px] transition-colors duration-150 ${
                  e2ee
                    ? 'bg-[var(--accent-dim)] font-medium text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Lock className="h-3 w-3" />
                E2EE
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 font-mono text-xs text-[var(--danger)]" role="alert">
              {error}
            </p>
          )}
        </form>
      </main>

      {/* Bottom 3-Column Swiss Index Strip */}
      <footer className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-6 py-4 sm:px-10">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-primary)]">
            01 / NO IDENTITY
          </span>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Auto-assigned codenames. Zero sign-up or history.
          </p>
        </div>
        <div className="px-6 py-4 sm:px-10">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-primary)]">
            02 / BROWSER E2EE
          </span>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            AES-GCM key stays in your URL #fragment.
          </p>
        </div>
        <div className="px-6 py-4 sm:px-10">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-primary)]">
            03 / BURN &amp; NUKE
          </span>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Self-destructing messages, Q&amp;A, polls, and doodle pad.
          </p>
        </div>
      </footer>
    </div>
  );
}
