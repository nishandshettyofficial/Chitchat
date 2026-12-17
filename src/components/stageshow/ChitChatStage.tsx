'use client';

import { useEffect, useState } from 'react';
import { Flame, Hash, Lock, Pause, Play, Shield } from 'lucide-react';

type Beat = 0 | 1 | 2 | 3;

export function ChitChatStage() {
  const [beat, setBeat] = useState<Beat>(2);
  const [countdown, setCountdown] = useState(9);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      setBeat(2);
      setPaused(true);
      return;
    }
    if (paused) return;

    let step = 0;
    const sequence: Beat[] = [0, 1, 2, 3];
    setBeat(sequence[0]);

    const interval = setInterval(() => {
      step = (step + 1) % sequence.length;
      setBeat(sequence[step]);
      if (sequence[step] === 2) setCountdown(9);
    }, 2400);

    return () => clearInterval(interval);
  }, [paused]);

  useEffect(() => {
    if (beat !== 2 || paused) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 6 ? prev - 1 : prev));
    }, 700);
    return () => clearInterval(timer);
  }, [beat, paused]);

  return (
    <div
      className="relative h-[390px] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none"
      aria-label="Interactive preview of a ChitChat Discord-style glass room"
    >
      {/* Cropped Discord + Apple Glass window */}
      <div className="apple-glass-elevated absolute top-5 left-5 right-[-28px] bottom-[-24px] flex overflow-hidden rounded-tl-2xl">
        {/* Left Discord-style channel rail */}
        <aside className="hidden w-40 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-black/25 p-3 sm:flex">
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-primary)]">
                X9K-42M
              </span>
              <Lock className="h-3 w-3 text-[var(--accent)]" />
            </div>

            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1.5 font-medium text-[var(--text-primary)]">
                <Hash className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span>general</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[var(--text-muted)]">
                <Hash className="h-3.5 w-3.5" />
                <span>anon-qa</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[var(--text-muted)]">
                <Hash className="h-3.5 w-3.5" />
                <span>polls</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[var(--text-muted)]">
                <Hash className="h-3.5 w-3.5" />
                <span>doodle</span>
              </div>
            </div>
          </div>

          {/* Discord-style bottom user dock */}
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-black/30 px-2 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            <span className="truncate text-[11px] font-medium text-[var(--text-primary)]">
              Shadow Lynx
            </span>
          </div>
        </aside>

        {/* Main channel pane */}
        <div className="flex flex-1 flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 pr-10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Hash className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>general</span>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">42:18</span>
          </div>

          {/* Messages */}
          <div className="flex flex-1 flex-col gap-3.5 p-4 pr-10">
            {/* Quiet filler row */}
            <div className="flex items-center gap-2.5 opacity-40">
              <div className="h-6 w-6 shrink-0 rounded-full bg-white/15" />
              <div className="space-y-1.5">
                <div className="h-2 w-16 rounded bg-white/15" />
                <div className="h-2.5 w-40 rounded bg-white/10" />
              </div>
            </div>

            {/* Focal message 1 */}
            <div
              className={`flex items-start gap-2.5 transition-[transform,opacity] duration-300 ease-out ${
                beat >= 0 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
              }`}
            >
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
                V
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Velvet Owl</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">now</span>
                </div>
                <p className="mt-0.5 text-sm text-[var(--text-primary)]">
                  Meet at 8? Drop the pin here.
                </p>
              </div>
            </div>

            {/* Focal message 2 */}
            <div
              className={`flex items-start gap-2.5 transition-[transform,opacity] duration-300 ease-out ${
                beat === 1 || beat === 2
                  ? 'translate-y-0 opacity-100'
                  : beat === 3
                  ? 'scale-95 opacity-0'
                  : 'translate-y-2 opacity-0'
              }`}
            >
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-dim)] font-mono text-[10px] font-semibold text-[var(--accent)]">
                S
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--accent)]">Shadow Lynx</span>
                  <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    <Flame className="h-2.5 w-2.5 text-[var(--accent)]" />
                    0{countdown}s
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-[var(--text-primary)]">
                  Pier 4, booth 2. No names.
                </p>
                {beat >= 2 && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-white/5 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                    <Flame className="h-3 w-3 text-[var(--accent)]" />
                    <span className="font-mono">2</span>
                  </div>
                )}
              </div>
            </div>

            {beat === 3 && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-2 font-mono text-[11px] text-[var(--text-muted)]">
                <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Message burned from memory.</span>
              </div>
            )}
          </div>

          {/* Composer bar */}
          <div className="border-t border-[var(--border-subtle)] px-4 py-3 pr-10">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-black/30 px-3 py-2">
              <span className="text-xs text-[var(--text-muted)]">
                {beat === 0 ? 'Shadow Lynx is typing...' : 'Message #general...'}
              </span>
              <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-black">
                Send
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pause/Play control */}
      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-label={paused ? 'Play preview' : 'Pause preview'}
        className="apple-glass absolute right-3 bottom-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
      >
        {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
      </button>
    </div>
  );
}
