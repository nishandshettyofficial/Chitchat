'use client';

import { useEffect, useState } from 'react';
import { Flame, Lock, Pause, Play, Shield } from 'lucide-react';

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
      className="relative h-[380px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none"
      aria-label="Interactive preview of a ChitChat anonymous encrypted room"
    >
      {/* Cropped window: bleeds past right and bottom edges */}
      <div className="absolute top-5 left-5 right-[-28px] bottom-[-24px] flex flex-col rounded-tl-xl border-t border-l border-[var(--border-strong)] bg-[#14161a]">
        {/* Window top bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 pr-10">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-primary)]">
              X9K-42M
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-dim)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent)]">
              <Lock className="h-2.5 w-2.5" />
              E2EE
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span>42:18</span>
          </div>
        </div>

        {/* Mode tabs */}
        <div className="flex items-center gap-5 border-b border-[var(--border-subtle)] px-4 py-2 text-xs">
          <span className="border-b-2 border-[var(--accent)] pb-1.5 font-medium text-[var(--text-primary)]">
            Chat
          </span>
          <span className="pb-1.5 text-[var(--text-muted)]">Q&amp;A</span>
          <span className="pb-1.5 text-[var(--text-muted)]">Polls</span>
          <span className="pb-1.5 text-[var(--text-muted)]">Doodle</span>
        </div>

        {/* Messages stream */}
        <div className="flex flex-1 flex-col gap-3.5 p-4 pr-10">
          {/* Quiet filler row */}
          <div className="flex items-center gap-2.5 opacity-45">
            <div className="h-6 w-6 shrink-0 rounded-full bg-white/10" />
            <div className="space-y-1.5">
              <div className="h-2 w-16 rounded bg-white/15" />
              <div className="h-2.5 w-44 rounded bg-white/10" />
            </div>
          </div>

          {/* Focal message 1 */}
          <div
            className={`flex items-start gap-2.5 transition-[transform,opacity] duration-300 ease-out ${
              beat >= 0 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
            }`}
          >
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 font-mono text-[10px] font-semibold text-sky-400">
              V
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-sky-400">Velvet Owl</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">now</span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--text-primary)]">
                Meet at 8? Drop the pin here.
              </p>
            </div>
          </div>

          {/* Focal message 2: Burn-after-read */}
          <div
            className={`flex items-start gap-2.5 transition-[transform,opacity] duration-300 ease-out ${
              beat === 1 || beat === 2
                ? 'translate-y-0 opacity-100'
                : beat === 3
                ? 'scale-95 opacity-0'
                : 'translate-y-2 opacity-0'
            }`}
          >
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-[10px] font-semibold text-emerald-400">
              S
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-emerald-400">Shadow Lynx</span>
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-400">
                  <Flame className="h-2.5 w-2.5" />
                  0{countdown}s
                </span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--text-primary)]">
                Pier 4, booth 2. No names.
              </p>
              {beat >= 2 && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                  <Flame className="h-3 w-3 text-amber-400" />
                  <span className="font-mono">2</span>
                </div>
              )}
            </div>
          </div>

          {/* Beat 3: Dissolved notice */}
          {beat === 3 && (
            <div className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-[var(--text-muted)]">
              <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Message burned from memory.</span>
            </div>
          )}
        </div>

        {/* Composer bar */}
        <div className="border-t border-[var(--border-subtle)] px-4 py-3 pr-10">
          <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3 py-2">
            <span className="text-xs text-[var(--text-muted)]">
              {beat === 0 ? 'Shadow Lynx is typing...' : 'Message encrypted in browser...'}
            </span>
            <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-black">
              Send
            </span>
          </div>
        </div>
      </div>

      {/* Keyboard-accessible pause control */}
      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-label={paused ? 'Play preview' : 'Pause preview'}
        className="absolute right-3 bottom-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-ground)]/90 text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
      >
        {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
      </button>
    </div>
  );
}
