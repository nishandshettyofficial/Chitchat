'use client';

import { useEffect, useState } from 'react';
import { Bomb, Check, Copy, Eye, EyeOff, Lock, QrCode, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Participant } from '@/lib/types';

interface RoomHeaderProps {
  code: string;
  e2ee: boolean;
  expiresAt: number;
  me: Participant;
  participantsCount: number;
  privacyBlur: boolean;
  onToggleBlur: () => void;
  onNuke: () => void;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function RoomHeader({
  code,
  e2ee,
  expiresAt,
  me,
  participantsCount,
  privacyBlur,
  onToggleBlur,
  onNuke,
}: RoomHeaderProps) {
  const [remaining, setRemaining] = useState(() => formatRemaining(expiresAt - Date.now()));
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [confirmNuke, setConfirmNuke] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    setShareUrl(window.location.href);
    const timer = setInterval(() => {
      setRemaining(formatRemaining(expiresAt - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  }

  return (
    <header className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        {/* Left: Room code, E2EE, countdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-sm font-semibold tracking-wider text-[var(--text-primary)]">
            {code}
          </span>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            {copied ? <Check className="h-3 w-3 text-[var(--accent)]" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Invite'}
          </button>

          <button
            type="button"
            onClick={() => setShowQr((prev) => !prev)}
            aria-label="Toggle QR code"
            className="inline-flex items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <QrCode className="h-3.5 w-3.5" />
          </button>

          {e2ee && (
            <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-dim)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
              <Lock className="h-3 w-3" />
              E2EE
            </span>
          )}

          <span className="font-mono text-xs text-[var(--text-muted)]" title="Room expiration countdown">
            {remaining}
          </span>
        </div>

        {/* Right: Persona, online count, Privacy Blur, Host Nuke */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-2.5 py-1 text-xs">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: me.color }}
            />
            <span className="font-medium text-[var(--text-primary)]">{me.codename}</span>
            {me.isHost && (
              <span className="font-mono text-[10px] text-[var(--accent)]">(Host)</span>
            )}
          </span>

          <span className="inline-flex items-center gap-1 px-1.5 font-mono text-xs text-[var(--text-muted)]">
            <Users className="h-3.5 w-3.5" />
            {participantsCount}
          </span>

          <button
            type="button"
            onClick={onToggleBlur}
            title="Toggle privacy blur"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
              privacyBlur
                ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {privacyBlur ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            Blur
          </button>

          {me.isHost && (
            confirmNuke ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onNuke}
                  className="rounded-md bg-[var(--danger)] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                >
                  Confirm Nuke
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNuke(false)}
                  className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmNuke(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/20"
              >
                <Bomb className="h-3.5 w-3.5" />
                Nuke
              </button>
            )
          )}
        </div>
      </div>

      {/* QR Popover */}
      {showQr && shareUrl && (
        <div className="absolute top-full left-4 z-30 mt-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 shadow-xl sm:left-6">
          <div className="rounded-lg bg-white p-2.5">
            <QRCodeSVG value={shareUrl} size={148} />
          </div>
          <p className="mt-2 text-center font-mono text-[11px] text-[var(--text-muted)]">
            Scan to join {code}
          </p>
        </div>
      )}
    </header>
  );
}
