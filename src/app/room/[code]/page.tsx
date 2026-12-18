'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MessageSquare,
  PenTool,
  Users,
} from 'lucide-react';
import { ChatTab } from '@/components/room/ChatTab';
import { DoodleTab } from '@/components/room/DoodleTab';
import { PollsTab } from '@/components/room/PollsTab';
import { AvatarBadge, AvatarId, IdentityPicker } from '@/components/ui/AvatarBadge';
import { LiveFire } from '@/components/ui/LiveFire';
import { PaperBurnOverlay } from '@/components/ui/PaperBurnOverlay';
import { SideRays } from '@/components/ui/SideRays';
import { SpecularButton } from '@/components/ui/SpecularButton';
import { useTheme } from '@/components/ui/ThemeToggle';
import { deriveRoomKeyFromCode } from '@/lib/crypto';
import type { DoodleStroke, Participant, RoomSnapshot } from '@/lib/types';

type TabKey = 'chat' | 'polls' | 'doodle';

const CHANNELS: { id: TabKey; label: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'polls', label: 'Polls', icon: BarChart3 },
  { id: 'doodle', label: 'Doodle', icon: PenTool },
];

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const roomCode = useMemo(() => String(params?.code ?? '').toUpperCase(), [params?.code]);

  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [me, setMe] = useState<Participant | null>(null);
  const [e2eeKey, setE2eeKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [typingPeers, setTypingPeers] = useState<Set<string>>(new Set());
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [remaining, setRemaining] = useState('--:--');
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPeers, setShowPeers] = useState(false);
  const [confirmNuke, setConfirmNuke] = useState(false);
  const [isBurning, setIsBurning] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [readyToJoin, setReadyToJoin] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState<AvatarId>('fox');
  const [draftName, setDraftName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const match = window.location.hash.match(/k=([^&]+)/);
    let initialKey = match ? match[1] : null;

    if (!initialKey && roomCode) {
      try {
        initialKey = sessionStorage.getItem(`chitzi-key-${roomCode}`);
      } catch {}
    }

    if (initialKey) {
      setE2eeKey(initialKey);
      if (!match && roomCode) {
        window.history.replaceState(null, '', `${window.location.pathname}#k=${initialKey}`);
      }
      setShareUrl(window.location.href);
    } else if (roomCode) {
      deriveRoomKeyFromCode(roomCode)
        .then((derived) => {
          if (!active) return;
          setE2eeKey(derived);
          window.history.replaceState(null, '', `${window.location.pathname}#k=${derived}`);
          setShareUrl(window.location.href);
        })
        .catch(() => {
          if (active) setShareUrl(window.location.href);
        });
    } else {
      setShareUrl(window.location.href);
    }

    let hasLocalMeta = false;
    if (roomCode) {
      try {
        hasLocalMeta = Boolean(sessionStorage.getItem(`chitzi-meta-${roomCode}`));
        const raw = sessionStorage.getItem(`chitzi-profile-${roomCode}`);
        if (raw) {
          const parsed = JSON.parse(raw) as { codename?: string; avatar?: AvatarId };
          if (parsed.avatar) setDraftAvatar(parsed.avatar);
          if (parsed.codename?.trim()) {
            setDraftName(parsed.codename.trim());
            setReadyToJoin(true);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    if (roomCode && !hasLocalMeta) {
      fetch(`/api/rooms/${encodeURIComponent(roomCode)}`)
        .then((r) => r.json())
        .then((res: { ok?: boolean; error?: string }) => {
          if (!active) return;
          if (!res.ok) {
            setClosedReason(res.error ?? 'Room not found or expired');
          }
          setProfileLoaded(true);
        })
        .catch(() => {
          if (active) setProfileLoaded(true);
        });
    } else {
      setProfileLoaded(true);
    }

    return () => {
      active = false;
    };
  }, [roomCode]);

  const roomExpiresAt = room?.expiresAt;
  const roomRef = useRef<RoomSnapshot | null>(null);
  roomRef.current = room;
  const mutationSeqRef = useRef(0);

  useEffect(() => {
    if (!roomExpiresAt) return;
    const tick = () => {
      const left = roomExpiresAt - Date.now();
      setRemainingMs(left);
      setRemaining(formatRemaining(left));
      if (left <= 0) {
        setConfirmNuke(false);
        setIsBurning(true);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [roomExpiresAt]);

  const [clientId, setClientId] = useState<string>('');

  useEffect(() => {
    try {
      let id = sessionStorage.getItem('chitzi-client-id');
      if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem('chitzi-client-id', id);
      }
      setClientId(id);
    } catch {
      setClientId(crypto.randomUUID());
    }
  }, []);

  useEffect(() => {
    if (!roomCode || !readyToJoin || !clientId) return;
    let cancelled = false;

    let hostToken: string | undefined;
    let roomMeta: { expiresAt?: number; hostToken?: string } | undefined;
    try {
      hostToken = sessionStorage.getItem(`chitzi-host-${roomCode}`) ?? undefined;
      const rawMeta = sessionStorage.getItem(`chitzi-meta-${roomCode}`);
      if (rawMeta) roomMeta = JSON.parse(rawMeta);
    } catch {}

    const triggerBurn = () => {
      setConfirmNuke(false);
      setIsBurning(true);
      try {
        sessionStorage.removeItem(`chitzi-profile-${roomCode}`);
        sessionStorage.removeItem(`chitzi-key-${roomCode}`);
        sessionStorage.removeItem(`chitzi-host-${roomCode}`);
        sessionStorage.removeItem(`chitzi-meta-${roomCode}`);
      } catch {}
    };

    async function joinAndSync() {
      try {
        const resp = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'join',
            clientId,
            codename: draftName.trim(),
            avatar: draftAvatar,
            hostToken,
            roomMeta,
          }),
        });
        const res = (await resp.json()) as
          | { ok: true; room: RoomSnapshot & { typingIds?: string[] }; participant: Participant }
          | { ok: false; error: string; burned?: boolean };

        if (cancelled) return;
        if (!res.ok) {
          if (res.burned) {
            triggerBurn();
            return;
          }
          // If already in an active, non-expired room, ignore transient cold-container misses
          if (roomRef.current && roomRef.current.expiresAt > Date.now()) {
            return;
          }
          setClosedReason(res.error);
          return;
        }
        setRoom(res.room);
        setMe(res.participant);
        setTypingPeers(
          new Set((res.room.typingIds ?? []).filter((id) => id !== res.participant.id))
        );
      } catch {
        if (!cancelled) setClosedReason('Could not connect to room');
      }
    }

    joinAndSync();

    const pollTimer = setInterval(async () => {
      if (cancelled) return;
      const seqAtStart = mutationSeqRef.current;
      try {
        const resp = await fetch(
          `/api/rooms/${encodeURIComponent(roomCode)}?clientId=${encodeURIComponent(clientId)}`
        );
        const res = (await resp.json()) as
          | { ok: true; room: RoomSnapshot & { typingIds?: string[] } }
          | { ok: false; error: string; burned?: boolean };
        if (cancelled) return;
        // Discard stale poll if a local send/mutation happened while GET was in-flight
        if (seqAtStart !== mutationSeqRef.current) return;
        if (!res.ok) {
          if (res.burned) {
            triggerBurn();
            return;
          }
          // If already in an active, non-expired room, ignore transient cold-container misses
          if (roomRef.current && roomRef.current.expiresAt > Date.now()) {
            return;
          }
          setClosedReason(res.error);
          return;
        }
        // If this serverless container didn't have our participant yet, re-register cleanly
        if (!res.room.participants.some((p) => p.id === clientId)) {
          await joinAndSync();
          return;
        }
        setRoom(res.room);
        setTypingPeers(new Set((res.room.typingIds ?? []).filter((id) => id !== clientId)));
      } catch {
        // Ignore transient poll errors
      }
    }, 450);

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
    };
  }, [roomCode, readyToJoin, clientId, draftName, draftAvatar]);

  async function sendRoomAction(payload: Record<string, unknown>) {
    if (!roomCode || !clientId) return;
    const isTypingOnly = payload.action === 'typing';
    if (!isTypingOnly) {
      mutationSeqRef.current += 1;
    }
    const seqAtSend = mutationSeqRef.current;
    try {
      const resp = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, ...payload }),
      });
      const res = (await resp.json()) as {
        ok?: boolean;
        burned?: boolean;
        room?: RoomSnapshot & { typingIds?: string[] };
      };
      if (res.burned) {
        setConfirmNuke(false);
        setIsBurning(true);
        try {
          sessionStorage.removeItem(`chitzi-profile-${roomCode}`);
          sessionStorage.removeItem(`chitzi-key-${roomCode}`);
          sessionStorage.removeItem(`chitzi-host-${roomCode}`);
          sessionStorage.removeItem(`chitzi-meta-${roomCode}`);
        } catch {}
        return;
      }
      if (res.ok && res.room && seqAtSend === mutationSeqRef.current) {
        setRoom(res.room);
      }
    } catch {}
  }

  function handleEnterRoom(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) {
      setNameError('Enter a name or emoji to continue');
      return;
    }
    setNameError(null);
    try {
      sessionStorage.setItem(
        `chitzi-profile-${roomCode}`,
        JSON.stringify({ codename: trimmed, avatar: draftAvatar })
      );
    } catch {
      // Ignore storage errors
    }
    setReadyToJoin(true);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  if (closedReason) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center px-6">
        {theme === 'dark' && <SideRays />}
        <div className="reflective-card relative z-10 max-w-md space-y-4 rounded-2xl p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[var(--danger)]" />
          <h1 className="text-lg font-semibold">Room Unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{closedReason}</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-full bg-[var(--text-primary)] px-5 py-2 text-sm font-medium text-[var(--bg-ground)] hover:opacity-90"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  if (!profileLoaded) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center px-6">
        {theme === 'dark' && <SideRays />}
      </main>
    );
  }

  if (!readyToJoin) {
    return (
      <div className="relative flex min-h-dvh flex-col justify-between overflow-x-hidden">
        {theme === 'dark' && <SideRays />}

        <header className="relative z-30 px-4 pt-4 sm:px-6">
          <div className="liquid-glass mx-auto flex max-w-4xl items-center justify-between rounded-full px-4 py-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="bg-transparent px-1 text-sm font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
              >
                Chitzi
              </button>
              <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
              <button
                type="button"
                onClick={() => router.push('/')}
                className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              <span>{roomCode}</span>
              {e2eeKey && <Lock className="h-3 w-3 text-[var(--text-muted)]" />}
            </div>
          </div>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center px-6 py-10">
          <form
            onSubmit={handleEnterRoom}
            className="reflective-card w-full space-y-6 rounded-2xl p-6 sm:p-7"
          >
            <div className="flex items-center gap-3.5">
              <AvatarBadge avatar={draftAvatar} size="lg" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Room {roomCode}
                </p>
                <h1 className="truncate text-lg font-semibold text-[var(--text-primary)]">
                  {draftName.trim() || 'Enter your name'}
                </h1>
              </div>
            </div>

            <div className="space-y-2">
              <IdentityPicker
                avatar={draftAvatar}
                name={draftName}
                onChangeAvatar={setDraftAvatar}
                onChangeName={(val) => {
                  setDraftName(val);
                  if (nameError && val.trim()) setNameError(null);
                }}
              />
              {nameError && (
                <p className="text-xs text-[var(--danger)]" role="alert">
                  {nameError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!draftName.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] py-3 text-sm font-medium text-[var(--bg-ground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Enter Room</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </main>

        <div className="h-6" />
      </div>
    );
  }

  if (!room || !me) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center px-6">
        {theme === 'dark' && <SideRays />}
        <p className="relative z-10 text-sm text-[var(--text-muted)]">Connecting to {roomCode}...</p>
      </main>
    );
  }

  const counts: Record<TabKey, number> = {
    chat: room.messages.length,
    polls: room.polls.length,
    doodle: 0,
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden">
      {theme === 'dark' && <SideRays opacity={0.6} />}

      {/* Top Floating Liquid Glass Capsule Navbar */}
      <header className={`relative z-30 px-4 pt-4 sm:px-6 ${isBurning ? 'pointer-events-none' : ''}`}>
        <div className="liquid-glass mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl px-3.5 py-2 sm:rounded-full sm:px-5">
          {/* Left: Stealth Chitzi toggle + Room Code + Timer */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="bg-transparent text-sm font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
            >
              Chitzi
            </button>

            <span className="h-3.5 w-px bg-[var(--border-subtle)]" />

            <div className="flex items-center gap-1.5 rounded-full bg-[var(--bg-ground)]/50 px-2.5 py-1">
              <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                {room.code}
              </span>
              {room.e2ee && (
                <Lock className="h-3 w-3 text-[var(--text-secondary)]" aria-label="Encrypted" />
              )}
            </div>

            <span className="text-xs tabular-nums text-[var(--text-muted)]">
              {remaining}
            </span>
          </div>

          {/* Center: Clean Mode Switcher */}
          <nav className="order-3 flex w-full items-center justify-center gap-1 sm:order-2 sm:w-auto">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const active = activeTab === ch.id;
              const count = counts[ch.id];
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveTab(ch.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[var(--text-primary)] text-[var(--bg-ground)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{ch.label}</span>
                  {count > 0 && (
                    <span className={`text-[10px] ${active ? 'opacity-75' : 'opacity-65'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Invite, Mobile Online toggle, Blur, Live Burn */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy invite link"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Invite'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPeers((prev) => !prev)}
              aria-label="Online participants"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 text-xs text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] lg:hidden"
            >
              <Users className="h-3.5 w-3.5" />
              {room.participants.length}
            </button>

            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              title="Toggle Privacy Blur"
              aria-label="Toggle Privacy Blur"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-150 ${
                privacyBlur
                  ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {privacyBlur ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>

            {me.isHost ? (
              <SpecularButton
                onClick={() => setConfirmNuke(true)}
                className="h-8 text-[var(--text-primary)]"
              >
                <LiveFire size={18} />
                <span>Burn</span>
              </SpecularButton>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await sendRoomAction({ action: 'leave' });
                  try {
                    sessionStorage.removeItem(`chitzi-profile-${roomCode}`);
                    sessionStorage.removeItem(`chitzi-key-${roomCode}`);
                  } catch {}
                  router.push('/');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Online Participants Popover */}
        {showPeers && (
          <div className="reflective-card absolute top-full right-4 z-40 mt-2 w-[min(15rem,calc(100vw-2rem))] rounded-2xl p-3 lg:hidden">
            <p className="mb-2 px-1 text-xs font-medium text-[var(--text-muted)]">
              Online ({room.participants.length})
            </p>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {room.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="sm" />
                    <span className="truncate text-[var(--text-primary)]">
                      {p.codename}
                      {p.id === me.id ? ' (you)' : ''}
                    </span>
                  </span>
                  {p.isHost && (
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">Host</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Centered Floating Glass Room Workspace + Right People Rail */}
      <main
        className={`relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 gap-4 px-4 py-4 sm:px-6 ${
          isBurning ? 'pointer-events-none' : ''
        }`}
      >
        <div className="apple-glass-elevated relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
          {remainingMs !== null && remainingMs > 0 && remainingMs <= 10_000 && !isBurning && (
            <div
              className="flex items-center justify-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
              role="status"
            >
              <LiveFire size={16} />
              <span className="tabular-nums">
                Room ending — burning in {Math.ceil(remainingMs / 1000)}s
              </span>
            </div>
          )}

          <div
            className={`flex min-h-0 flex-1 flex-col transition-[filter] duration-200 ${
              privacyBlur ? 'pointer-events-none select-none blur-md' : ''
            }`}
          >
            {activeTab === 'chat' && (
              <ChatTab
                roomCode={room.code}
                shareUrl={shareUrl}
                messages={room.messages}
                myId={me.id}
                e2ee={room.e2ee}
                e2eeKey={e2eeKey}
                typingNames={room.participants
                  .filter((p) => p.id !== me.id && typingPeers.has(p.id))
                  .map((p) => p.codename)}
                onSendMessage={(payload) => {
                  const nowTs = Date.now();
                  setRoom((prev) =>
                    prev
                      ? {
                          ...prev,
                          messages: [
                            ...prev.messages,
                            {
                              id: payload.id,
                              senderId: me.id,
                              senderCodename: me.codename,
                              senderAvatar: me.avatar,
                              senderColor: me.color,
                              ciphertext: payload.ciphertext,
                              iv: payload.iv,
                              createdAt: nowTs,
                              burnSeconds: payload.burnSeconds,
                              expiresAt: payload.burnSeconds
                                ? nowTs + payload.burnSeconds * 1000
                                : undefined,
                              reactions: {},
                            },
                          ],
                        }
                      : prev
                  );
                  sendRoomAction({ action: 'message', ...payload });
                }}
                onReact={(messageId, emoji) => sendRoomAction({ action: 'react', messageId, emoji })}
                onTyping={(isTyping) => sendRoomAction({ action: 'typing', isTyping })}
              />
            )}

            {activeTab === 'polls' && (
              <PollsTab
                polls={room.polls}
                myId={me.id}
                e2ee={room.e2ee}
                e2eeKey={e2eeKey}
                onCreatePoll={(payload) => sendRoomAction({ action: 'poll_create', ...payload })}
                onVote={(pollId, optionIndex) =>
                  sendRoomAction({ action: 'poll_vote', pollId, optionIndex })
                }
              />
            )}

            {activeTab === 'doodle' && (
              <DoodleTab
                strokes={room.doodles}
                onStroke={(stroke) => {
                  setRoom((prev) => (prev ? { ...prev, doodles: [...prev.doodles, stroke] } : prev));
                  sendRoomAction({ action: 'doodle_stroke', stroke });
                }}
                onUndo={() => {
                  setRoom((prev) =>
                    prev ? { ...prev, doodles: prev.doodles.slice(0, -1) } : prev
                  );
                  sendRoomAction({ action: 'doodle_undo' });
                }}
                onClear={() => {
                  setRoom((prev) => (prev ? { ...prev, doodles: [] } : prev));
                  sendRoomAction({ action: 'doodle_clear' });
                }}
              />
            )}
          </div>

          {privacyBlur && (
            <div className="apple-glass absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">Privacy Blur Active</p>
              <button
                type="button"
                onClick={() => setPrivacyBlur(false)}
                className="rounded-full bg-[var(--text-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-ground)]"
              >
                Reveal Room
              </button>
            </div>
          )}
        </div>

        {/* Right Liquid Glass People Rail */}
        <aside className="liquid-glass hidden w-60 shrink-0 flex-col justify-between rounded-2xl p-4 lg:flex">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                In this room
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {room.participants.length}
              </span>
            </div>

            <div className="space-y-1">
              {room.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AvatarBadge avatar={p.avatar} color={p.color} size="sm" />
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {p.codename}
                      {p.id === me.id ? ' (you)' : ''}
                    </span>
                  </span>
                  {p.isHost && (
                    <span className="text-[11px] text-[var(--text-muted)]">Host</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
            <p className="text-[11px] text-[var(--text-muted)]">Your alias</p>
            <div className="mt-1.5 flex items-center gap-2">
              <AvatarBadge avatar={me.avatar} color={me.color} size="sm" />
              <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                {me.codename}
              </span>
            </div>
          </div>
        </aside>
      </main>

      {/* Burn Confirmation Modal */}
      {confirmNuke && !isBurning && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="burn-dialog-title"
        >
          <div className="liquid-glass w-full max-w-sm space-y-5 rounded-2xl p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <LiveFire size={30} />
            </div>

            <div className="space-y-1.5">
              <h2 id="burn-dialog-title" className="text-base font-semibold text-[var(--text-primary)]">
                Burn this room?
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                This will wipe all messages, polls, and doodles for everyone immediately.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmNuke(false)}
                className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  let hostToken = '';
                  try {
                    hostToken = sessionStorage.getItem(`chitzi-host-${roomCode}`) ?? '';
                  } catch {}
                  setConfirmNuke(false);
                  setIsBurning(true);
                  try {
                    sessionStorage.removeItem(`chitzi-profile-${roomCode}`);
                    sessionStorage.removeItem(`chitzi-key-${roomCode}`);
                    sessionStorage.removeItem(`chitzi-host-${roomCode}`);
                    sessionStorage.removeItem(`chitzi-meta-${roomCode}`);
                  } catch {}
                  sendRoomAction({ action: 'burn', hostToken });
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--text-primary)] py-2.5 text-xs font-medium text-[var(--bg-ground)] transition-opacity hover:opacity-90"
              >
                <LiveFire size={16} />
                Burn Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paper-Burn Diagonal WebGL Transition Overlay (bottom-left to top-right) */}
      {isBurning && <PaperBurnOverlay onComplete={() => router.push('/')} />}
    </div>
  );
}
